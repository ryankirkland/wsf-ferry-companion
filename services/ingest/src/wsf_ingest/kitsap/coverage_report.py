"""Summarize existing minute poller logs. No new requests to Kitsap Transit."""

import json
from collections import Counter, defaultdict
from datetime import datetime

from .schedule import PACIFIC

PUBLICATIONS = ("KitsapFleetOK", "KitsapAlertsOK", "KitsapTripsOK", "KitsapActiveTrips")


class Coverage:
    def __init__(self):
        self.minutes = defaultdict(set)
        self.metrics = Counter()
        self.trips = defaultdict(dict)
        self.excluded = set()
        self.cancelled = set()
        self.unknown = set()
        self.inferred = Counter()
        self.stale = self.observations = 0

    def record(self, timestamp, message):
        minute = timestamp // 60000
        if message.startswith("{"):
            for name, value in json.loads(message).items():
                if name.startswith("Kitsap"):
                    self.metrics[name] += value
                    if value or name == "KitsapActiveTrips":
                        self.minutes[name].add(minute)
            return
        tag, _, raw = message.partition(" ")
        if tag == "KitsapCoverage":
            row = json.loads(raw)
            day = datetime.fromtimestamp(timestamp / 1000, PACIFIC).date()
            key = (row["block"] or "unassigned", day, row["route"], row["trip"])
            samples = self.trips[key]
            samples[minute] = samples.get(minute, False) or row["confirmed"]
        elif tag == "KitsapExcluded":
            self.minutes[tag].add(minute)
            self.excluded.update(map(tuple, json.loads(raw)))
        elif tag == "KitsapIdentity":
            row = json.loads(raw)
            if row["result"] != "label":
                self.unknown.add(row["id"] or "(blank)")
        elif tag == "KitsapInferred":
            self.inferred[json.loads(raw)[1]] += 1
        elif tag == "KitsapObservation":
            entity = json.loads(raw)["entity"]
            if vehicle := entity.get("vehicle"):
                self.observations += 1
                self.stale += timestamp / 1000 - int(vehicle.get("timestamp", 0)) > 300
            trip = entity.get("tripUpdate", {}).get("trip", {})
            if trip.get("scheduleRelationship") == "CANCELED":
                self.cancelled.add((trip.get("startDate"), trip.get("routeId"), trip.get("tripId")))

    def report(self, minutes):
        m = self.metrics
        counts = "/".join(str(len(self.minutes[k])) for k in PUBLICATIONS)
        lines = [
            f"Minutes with fleet / alerts / trip feed / coverage checks: {counts} of {minutes}",
            f"Failed timetable / continuity reads: {m['KitsapAssignmentLookupFailed']} / "
            f"{m['KitsapContinuityLookupFailed']}",
            "Confirmed by both feeds after validation, by rotation:",
        ]
        blocks = defaultdict(Counter)
        for (block, *_), samples in self.trips.items():
            blocks[block].update(
                trips=1,
                seen=int(any(samples.values())),
                active=len(samples),
                confirmed=sum(samples.values()),
            )
        for block, b in sorted(blocks.items()):
            lines.append(
                f"  {block}: {b['seen']}/{b['trips']} sailings with any confirmation, "
                f"{b['confirmed']}/{b['active']} active trip-minutes confirmed"
            )
        if not blocks:
            lines.append("  No active trip windows observed.")
        ids = json.dumps(sorted(self.unknown)[:10])
        return "\n".join(
            [
                *lines,
                f"Excluded windows in {len(self.minutes['KitsapExcluded'])} logged minutes "
                f"(suspension or cancellation): {len(self.excluded)} "
                f"({sum(r in ('401', '404') for _, r, _ in self.excluded)} Kingston)",
                f"Distinct cancellation reports by service/route/trip: {len(self.cancelled)}",
                f"GPS-only inferences by route (samples): {dict(self.inferred) or 'none'}",
                f"Rejected samples for vessel changes / geography: {m['KitsapVesselChange']} / "
                f"{m['KitsapGeographyRejected']}",
                f"GPS over 5 minutes old or undated: {self.stale}/{self.observations}",
                f"Unresolved records: {m['KitsapUnresolvedIdentity']} (first 10 IDs: {ids[:300]}). "
                f"Label recoveries: {m['KitsapLabelRecovery']}",
            ]
        )
