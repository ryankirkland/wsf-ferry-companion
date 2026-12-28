"""Keep Fast Ferry disruptions separate from WSF bulletins and email state."""

import json
import re
import time

from google.transit import gtfs_realtime_pb2 as gt

from wsf_ingest.metrics import emit

from .assignments import read_windows
from .positions import positions
from .publish import download, publish
from .schedule import STOPS

ALERTS = "https://cdn.simplifytransit.com/kitsap-transit/alerts/service-alerts.pb"
TRACKER = "https://kttracker.com/gtfsrt/"


def read(url):
    feed = gt.FeedMessage.FromString(download(url, 5_000_000))
    if not feed.IsInitialized() or feed.header.incrementality != gt.FeedHeader.FULL_DATASET:
        raise ValueError("Incomplete realtime feed")
    if not -60 <= time.time() - feed.header.timestamp <= 600:
        raise ValueError("Stale realtime feed")
    return feed


def english(field):
    return next(
        (t.text.strip() for t in field.translation if t.language.lower().split("-")[0] == "en"),
        next((t.text.strip() for t in field.translation if not t.language), ""),
    )


def whole_route(title, route):
    port = ("Bremerton", "Kingston", "Southworth")[int(route) % 3 - 1]
    return re.fullmatch(
        rf"all {port} (?:fast ferry )?sailings (?:are |have been )?cancelled"
        r"(?: until the dock ramp is repaired| until further notice)?"
        r"[.]?(?: [-\u2013\u2014] \d{1,2}/\d{1,2})?",
        title.lower().replace("canceled", "cancelled"),
        re.I,
    )


def notices(feed):
    items = []
    for entity in feed.entity:
        if not entity.HasField("alert"):
            raise ValueError("Missing alert")
        alert = entity.alert
        title = english(alert.header_text)
        body = english(alert.description_text)
        periods = [[p.start * 1000, p.end * 1000 or None] for p in alert.active_period]
        for target in alert.informed_entity:
            route = target.route_id or target.trip.route_id
            if route and route not in STOPS:
                continue
            if not route and (
                (target.HasField("route_type") and target.route_type != 4)
                or (target.stop_id and not any(target.stop_id in pair for pair in STOPS.values()))
            ):
                continue
            routes = (
                [route]
                if route
                else [
                    r for r, pair in STOPS.items() if not target.stop_id or target.stop_id in pair
                ]
            )
            # NO_SERVICE also appears on single-trip notices. Never convert
            # a generic disruption into an all-day cancellation by effect alone.
            suspended = bool(
                route
                and alert.effect == gt.Alert.NO_SERVICE
                and not target.stop_id
                and not target.HasField("trip")
                and not target.HasField("direction_id")
                and whole_route(title, route)
            )
            items.append(
                {
                    "routes": routes,
                    "title": title or body or "Check Kitsap Transit for details",
                    "body": body if title and title != body else "",
                    "periods": periods or [[0, None]],
                    "suspended": suspended,
                }
            )
    return {"v": 1, "asOf": feed.header.timestamp * 1000, "items": items}


def sample(feed, source):
    # Retain trip evidence in logs, including unrecognized vehicle codes.
    matches = []
    for entity in feed.entity:
        item = entity.vehicle if source == "vehicles" else entity.trip_update
        if item.trip.route_id in STOPS:
            matches.append(
                [
                    item.trip.route_id,
                    item.trip.trip_id,
                    item.vehicle.id,
                    item.timestamp,
                    round(item.position.speed, 1)
                    if source == "vehicles" and item.position.HasField("speed")
                    else None,
                    item.vehicle.label,
                    item.trip.start_date,
                    item.trip.schedule_relationship,
                ]
            )
    print("KitsapSample", source, json.dumps(matches))


def lambda_handler(event, context):
    # Neither feed can block the other. Preserve Lambda error reporting after
    # both publications and the diagnostic trip sample have been attempted.
    failures = []
    try:
        feed = read(TRACKER + "vehicles")
        sample(feed, "vehicles")
        now = time.time()
        timetable = (
            read_windows(now) if any(e.vehicle.trip.route_id in STOPS for e in feed.entity) else {}
        )
        publish("fleet", positions(feed, now, timetable), 15)
        emit(KitsapFleetOK=1)
    except Exception as exc:
        failures.append(exc)
    try:
        publish("alerts", notices(read(ALERTS)), 60)
        emit(KitsapAlertsOK=1)
    except Exception as exc:
        failures.append(exc)
    try:
        sample(read(TRACKER + "trips"), "trips")
    except Exception as exc:
        print("Kitsap tracker sample unavailable", str(exc))
    if failures:
        raise ExceptionGroup("Kitsap publication failed", failures)
