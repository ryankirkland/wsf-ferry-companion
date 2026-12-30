"""Compare independent observations of a trip without predicting missing sailings."""

import json
from collections import defaultdict

from google.protobuf.json_format import MessageToDict

from wsf_ingest.metrics import emit

from .positions import identify
from .schedule import STOPS


def capture(feed, source, timetable):
    """Keep only ferry observations, including known boats between assignments."""
    ids = {trip for _, trip in timetable}
    for entity in feed.entity:
        item = entity.vehicle if source == "vehicles" else entity.trip_update
        if (
            item.trip.route_id in STOPS
            or item.trip.trip_id in ids
            or identify(item.vehicle.id)
            or identify(item.vehicle.label)
        ):
            print(
                "KitsapObservation",
                json.dumps(
                    {
                        "source": source,
                        "asOf": feed.header.timestamp,
                        "entity": MessageToDict(entity),
                    },
                    separators=(",", ":"),
                ),
            )


class Evidence:
    def __init__(self, timetable, notices, updates):
        self.timetable = timetable
        self.alerts_available = notices is not None
        self.active_closures = set()
        self.suspended = set()
        self.confirmed = set()
        self.accepted = {}
        self.claims = defaultdict(list)
        self.cancellations = []
        self.as_of = updates.header.timestamp if updates else None
        for key, slot in timetable.items():
            if any(
                n["suspended"]
                and key[0] in n["routes"]
                and any(
                    start <= slot.depart * 1000 and (end is None or slot.depart * 1000 < end)
                    for start, end in n["periods"]
                )
                for n in notices or []
            ):
                self.suspended.add(key)
        if updates:
            for entity in updates.entity:
                update = entity.trip_update
                trip = update.trip
                route = trip.route_id
                if not route and trip.trip_id:
                    matches = [r for r, t in timetable if t == trip.trip_id]
                    if len(matches) == 1:
                        route = matches[0]
                if route not in STOPS or not trip.trip_id:
                    continue
                key = route, trip.trip_id
                if trip.schedule_relationship == trip.CANCELED:
                    self.cancellations.append(
                        {"route": key[0], "trip": key[1], "service": trip.start_date}
                    )
                slot = timetable.get(key)
                if slot and (not trip.start_date or trip.start_date == slot.service):
                    self.claims[key].append(update)
                    if trip.schedule_relationship == trip.CANCELED and trip.start_date:
                        self.suspended.add(key)

    def snapshot(self):
        if not self.as_of:
            return None
        return {"asOf": self.as_of * 1000, "cancellations": self.cancellations}

    def confirm(self, key, boat, now):
        if not self.alerts_available or key in self.suspended or len(self.claims[key]) != 1:
            return False
        update = self.claims[key][0]
        descriptor = update.vehicle
        names = {identify(descriptor.id), identify(descriptor.label)} - {None}
        if (
            update.trip.schedule_relationship != update.trip.SCHEDULED
            or not -15 <= now - update.timestamp <= 300
            or names != {boat}
        ):
            return False
        self.confirmed.add(key)
        self.accepted[boat] = key
        return True

    def monitor(self, now, records=None):
        # No high-cardinality metric dimensions or per-sailing notifications.
        expected = {
            key
            for key, slot in self.timetable.items()
            if slot.depart <= now < slot.arrive and key not in self.suspended
        }
        # An undated cancellation alone cannot identify a service day. Only set
        # aside that exact active window when a prior closure corroborates it.
        for key in sorted(expected):
            claims = self.claims[key]
            if not records or key[0] not in records or len(claims) != 1:
                continue
            update = claims[0]
            if (
                not update.trip.start_date
                and update.trip.schedule_relationship == update.trip.CANCELED
                and -15 <= now - update.timestamp <= 300
            ):
                expected.remove(key)
                print("KitsapPending", json.dumps([self.timetable[key].service, *key]))
        excluded = [
            [slot.service, *key]
            for key in sorted(self.suspended)
            if (slot := self.timetable[key]).depart <= now < slot.arrive
        ]
        print("KitsapExcluded", json.dumps(excluded))
        for key in sorted(expected):
            print(
                "KitsapCoverage",
                json.dumps(
                    {
                        "block": self.timetable[key].block,
                        "route": key[0],
                        "trip": key[1],
                        "updates": len(self.claims[key]),
                        "confirmed": key in self.confirmed,
                    }
                ),
            )
        emit(KitsapActiveTrips=len(expected), KitsapUnconfirmedTrips=len(expected - self.confirmed))
