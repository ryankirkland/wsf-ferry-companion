"""Project only the six direct Fast Ferry services from Kitsap's regional GTFS."""

import csv
import io
from collections import defaultdict
from datetime import date, datetime, time, timedelta
from decimal import Decimal
from zipfile import ZipFile
from zoneinfo import ZoneInfo

PACIFIC = ZoneInfo("America/Los_Angeles")
URL = "https://pride.kitsaptransit.com/gtfs/google_transit.zip"
SEATTLE = "261"
WEST = {"400": "230", "401": "246", "402": "969"}
STOPS = {route: (stop, SEATTLE) for route, stop in WEST.items()} | {
    str(int(route) + 3): (SEATTLE, stop) for route, stop in WEST.items()
}
WEEK = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"]


def rows(feed, name):
    info = feed.getinfo(name + ".txt")
    if info.file_size > 100_000_000:
        raise ValueError(f"Oversized {name}")
    with io.TextIOWrapper(feed.open(info), encoding="utf-8-sig", newline="") as stream:
        yield from csv.DictReader(stream)


def active_services(feed, dates, schedule):
    calendar = list(rows(feed, "calendar"))
    exceptions = list(rows(feed, "calendar_dates"))
    known = {r["service_id"] for r in calendar + exceptions}
    if any(service not in known for _, service, *_ in schedule):
        raise ValueError("Unknown Fast Ferry service")
    for day in dates:
        key = day.strftime("%Y%m%d")
        active = {
            row["service_id"]
            for row in calendar
            if row["start_date"] <= key <= row["end_date"] and row[WEEK[day.weekday()]] == "1"
        }
        for row in exceptions:
            if row["date"] == key:
                {"1": active.add, "2": active.discard}[row["exception_type"]](row["service_id"])
        yield day, active


def fares(feed):
    prices = {
        r["fare_id"]: Decimal(r["price"])
        for r in rows(feed, "fare_attributes")
        if r["currency_type"] == "USD"
    }
    result = {}
    for rule in rows(feed, "fare_rules"):
        route = rule["route_id"]
        if route not in STOPS:
            continue
        price = prices[rule["fare_id"]]
        if (
            route in result
            or not 0 < price < 100
            or any(rule[field] for field in ("origin_id", "destination_id", "contains_id"))
        ):
            raise ValueError("Ambiguous Fast Ferry fare")
        result[route] = str(price)
    if result.keys() != STOPS.keys():
        raise ValueError("Incomplete fares")
    return result


def trips(feed):
    ferries = {r["route_id"] for r in rows(feed, "routes") if r["route_type"] == "4"}
    stops = {r["stop_id"] for r in rows(feed, "stops")}
    selected = {r["trip_id"]: r for r in rows(feed, "trips") if r["route_id"] in STOPS}
    if {r["route_id"] for r in selected.values()} != STOPS.keys() or not ferries >= STOPS.keys():
        raise ValueError("Incomplete Fast Ferry network")
    times = defaultdict(list)
    for row in rows(feed, "stop_times"):
        if row["trip_id"] in selected:
            times[row["trip_id"]].append(row)
    for key, trip in selected.items():
        route = trip["route_id"]
        first, last = sorted(times[key], key=lambda r: int(r["stop_sequence"]))
        pair = first["stop_id"], last["stop_id"]
        if pair != STOPS[route] or not stops.issuperset(pair):
            raise ValueError(f"Unexpected boarding locations for {route}")
        yield (
            route,
            trip["service_id"],
            key,
            trip.get("block_id", ""),
            first["departure_time"],
            last["arrival_time"],
        )


def instant(day, clock):
    hours, minutes, seconds = map(int, clock.split(":"))
    if not 0 <= hours < 48:
        raise ValueError("Invalid GTFS hour")
    local = datetime.combine(day, time(hours % 24, minutes, seconds), PACIFIC)
    return int((local + timedelta(days=hours // 24)).timestamp()) * 1000


def project(data: bytes, today: date) -> dict:
    with ZipFile(io.BytesIO(data)) as feed:
        (info,) = rows(feed, "feed_info")
        start = date.fromisoformat(info["feed_start_date"])
        end = date.fromisoformat(info["feed_end_date"])
        if not start <= today <= end:
            raise ValueError("No current timetable")
        prices = fares(feed)
        schedule = list(trips(feed))
        # Include the prior service day's late tail. Publish by Pacific civil day.
        dates = [
            today + timedelta(days=i)
            for i in range(-1, 14)
            if start <= today + timedelta(days=i) <= end
        ]
        days = {d.isoformat(): {r: [] for r in STOPS} for d in dates if d >= today}
        seen = set()
        for day, active in active_services(feed, dates, schedule):
            for route, service, key, block, departure, arrival in schedule:
                if service not in active:
                    continue
                depart = instant(day, departure)
                arrive = instant(day, arrival)
                if not depart < arrive <= depart + 7200000 or (route, depart) in seen:
                    raise ValueError(f"Invalid or duplicate trip {key}")
                seen.add((route, depart))
                civil = datetime.fromtimestamp(depart / 1000, PACIFIC).date().isoformat()
                if civil in days:
                    days[civil][route].append(
                        {
                            "trip": key,
                            "depart": depart,
                            "arrive": arrive,
                            "service": day.strftime("%Y%m%d"),
                            "block": block,
                        }
                    )
        for routes in days.values():
            for rows_for_route in routes.values():
                rows_for_route.sort(key=lambda row: row["depart"])
        return {"v": 1, "expires": end.isoformat(), "fares": prices, "days": days}
