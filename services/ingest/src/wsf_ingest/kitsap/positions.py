"""Identify Fast Ferries independently of whether a trip is currently assigned."""

from .schedule import STOPS

# Case and spacing aside, only accept full vessel names and known tracker codes.
# Keep Solano in the roster even when unavailable. Never identify a boat by berth.
CODES = {
    "richpassage1": "rich-passage-1",
    "rp1": "rich-passage-1",
    "reliance": "reliance",
    "ladyswift": "lady-swift",
    "ldyswft": "lady-swift",
    "finest": "finest",
    "enetai": "enetai",
    "commander": "commander",
    "comandr": "commander",
    "solano": "solano",
}


def positions(feed, now):
    by_boat = {}
    for entity in feed.entity:
        v = entity.vehicle
        route = v.trip.route_id
        if route and route not in STOPS:
            continue
        names = {
            code
            for value in (v.vehicle.id, v.vehicle.label)
            if (code := CODES.get("".join(value.casefold().split())))
        }
        if len(names) != 1 or not -15 <= now - v.timestamp <= 300:
            continue
        boat = names.pop()
        p = v.position
        if not (47.3 < p.latitude < 48 and -123 < p.longitude < -122.2):
            continue
        if boat in by_boat and by_boat[boat]["at"] >= v.timestamp:
            continue
        speed = p.speed if p.HasField("speed") and 0 <= p.speed <= 25 else None
        bearing = p.bearing if p.HasField("bearing") and 0 <= p.bearing <= 360 else None
        by_boat[boat] = {
            "boat": boat,
            "at": v.timestamp,
            "lat": p.latitude,
            "lon": p.longitude,
            "speed_kn": round(speed * 3600 / 1852, 1) if speed is not None else None,
            "bearing": bearing,
            "route": route or None,
        }
    return {"v": 1, "asOf": feed.header.timestamp, "positions": list(by_boat.values())}
