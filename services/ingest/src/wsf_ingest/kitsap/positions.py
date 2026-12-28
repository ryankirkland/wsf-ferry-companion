"""Identify Fast Ferries independently of whether a trip is currently assigned."""

import json
from collections import defaultdict

from wsf_ingest.metrics import emit

from .assignments import current_route
from .schedule import STOPS

# Case and spacing aside, only accept full vessel names and known tracker codes.
# Keep Solano in the roster even when unavailable. Never identify a boat by berth.
CODES = {
    "richpassage1": "rich-passage-1",
    "rp1": "rich-passage-1",
    "reliance": "reliance",
    "relnce": "reliance",
    "ladyswift": "lady-swift",
    "ldyswft": "lady-swift",
    "finest": "finest",
    "enetai": "enetai",
    "commander": "commander",
    "comandr": "commander",
    "solano": "solano",
}


def identify(value):
    return CODES.get("".join(value.casefold().split()))


def positions(feed, now, timetable, evidence=None):
    unresolved = recovered = 0
    by_boat = {}
    claims = {}
    for entity in feed.entity:
        v = entity.vehicle
        route = v.trip.route_id
        if route and route not in STOPS:
            continue
        if not -15 <= now - v.timestamp <= 300:
            continue
        by_id = identify(v.vehicle.id)
        by_label = identify(v.vehicle.label)
        conflict = by_id and by_label and by_id != by_label
        boat = None if conflict else by_id or by_label
        # Without a Fast Ferry route, an unfamiliar ID could just be a bus.
        if route and (not by_id or conflict):
            if boat:
                recovered += 1
            else:
                unresolved += 1
            print(
                "KitsapIdentity",
                json.dumps(
                    {
                        "id": v.vehicle.id,
                        "label": v.vehicle.label,
                        "route": route,
                        "trip": v.trip.trip_id,
                        "at": v.timestamp,
                        "result": "label" if boat else "conflict" if conflict else "unknown",
                        "boat": boat,
                    }
                ),
            )
        if not boat:
            continue
        p = v.position
        if not (47.3 < p.latitude < 48 and -123 < p.longitude < -122.2):
            continue
        if boat in by_boat and by_boat[boat]["at"] >= v.timestamp:
            continue
        speed = p.speed if p.HasField("speed") and 0 <= p.speed <= 25 else None
        bearing = p.bearing if p.HasField("bearing") and 0 <= p.bearing <= 360 else None
        verified = current_route(v, timetable, now)
        claims[boat] = (verified, v.trip.trip_id)
        by_boat[boat] = {
            "boat": boat,
            "at": v.timestamp,
            "lat": p.latitude,
            "lon": p.longitude,
            "speed_kn": round(speed * 3600 / 1852, 1) if speed is not None else None,
            "bearing": bearing,
            "route": verified,
            "unverified": bool(route and not verified),
            "routeUntil": timetable[(route, v.trip.trip_id)].arrive if verified else None,
        }
    # Only compare each vessel's newest report. Two boats cannot both
    # establish an exclusive assignment to the same trip.
    boats_by_trip = defaultdict(list)
    for boat, key in claims.items():
        if key[0]:
            boats_by_trip[key].append(boat)
    for key, boats in boats_by_trip.items():
        if len(boats) > 1:
            print("KitsapTripConflict", json.dumps([key, boats]))
            for boat in boats:
                by_boat[boat].update(route=None, unverified=True, routeUntil=None)
    if evidence is not None:
        for boat, key in claims.items():
            fix = by_boat[boat]
            if fix["route"] and not evidence.confirm(key, boat, now):
                fix.update(route=None, unverified=True, routeUntil=None)
    emit(KitsapUnresolvedIdentity=unresolved, KitsapLabelRecovery=recovered)
    return {"v": 1, "asOf": feed.header.timestamp, "positions": list(by_boat.values())}
