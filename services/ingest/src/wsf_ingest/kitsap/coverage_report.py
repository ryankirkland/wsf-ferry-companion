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
        self.pending = set()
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
        elif tag == "KitsapPending":
            self.pending.add(tuple(json.loads(raw)))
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

    def rotations(self):
        blocks = defaultdict(Counter)
        for (block, *_), samples in self.trips.items():
            blocks[block].update(
                trips=1,
                unseen=int(len(samples) >= 5 and not any(samples.values())),
                seen=int(any(samples.values())),
                active=len(samples),
                confirmed=sum(samples.values()),
            )
        return blocks

    def daily_findings(self):
        """Flag observed gaps only. A quiet timetable can be entirely legitimate."""
        findings = []
        for key, label in zip(
            PUBLICATIONS, ("fleet", "alerts", "trip feed", "coverage checks"), strict=True
        ):
            missing = 1440 - len(self.minutes[key])
            if missing >= 5:
                findings.append(f"{label}: {missing} minutes without a success record")
        for key, label in (
            ("KitsapAssignmentLookupFailed", "failed timetable reads"),
            ("KitsapContinuityLookupFailed", "failed continuity reads"),
            ("KitsapUnresolvedIdentity", "unresolved tracker records"),
            ("KitsapVesselChange", "rejected vessel changes"),
            ("KitsapGeographyRejected", "rejected positions"),
        ):
            if self.metrics[key]:
                findings.append(f"{label}: {self.metrics[key]}")
        if self.observations >= 20 and self.stale * 20 >= self.observations:
            findings.append(f"stale or undated GPS: {self.stale}/{self.observations}")
        for block, counts in sorted(self.rotations().items()):
            active, confirmed = counts["active"], counts["confirmed"]
            if counts["unseen"] or (active >= 20 and confirmed < 0.8 * active):
                findings.append(
                    f"{block}: {confirmed}/{active} active trip-minutes confirmed, "
                    f"trips without confirmation in 5+ observed minutes: {counts['unseen']}"
                )
        return findings

    def report(self, minutes):
        m = self.metrics
        counts = "/".join(str(len(self.minutes[k])) for k in PUBLICATIONS)
        lines = [
            f"Minutes with fleet / alerts / trip feed / coverage checks: {counts} of {minutes}",
            f"Failed timetable / continuity reads: {m['KitsapAssignmentLookupFailed']} / "
            f"{m['KitsapContinuityLookupFailed']}",
            "Confirmed by both feeds after validation, by rotation:",
        ]
        blocks = self.rotations()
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
                f"Renewal gaps with undated cancellation evidence (windows): {len(self.pending)}",
                f"Excluded windows in {len(self.minutes['KitsapExcluded'])} logged minutes "
                f"(suspension or cancellation): {len(self.excluded)} "
                f"by route {dict(Counter(r for _, r, _ in sorted(self.excluded)))}",
                f"Distinct cancellation reports by service/route/trip: {len(self.cancelled)}",
                f"GPS-only inferences by route (samples): {dict(self.inferred) or 'none'}",
                f"Rejected samples for vessel changes / geography: {m['KitsapVesselChange']} / "
                f"{m['KitsapGeographyRejected']}",
                f"GPS over 5 minutes old or undated: {self.stale}/{self.observations}",
                f"Unresolved records: {m['KitsapUnresolvedIdentity']} (first 10 IDs: {ids[:300]}). "
                f"Label recoveries: {m['KitsapLabelRecovery']}",
            ]
        )
