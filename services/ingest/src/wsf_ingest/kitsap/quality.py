"""Check reported service independently from GPS-only direction estimates."""

import json
import math
import os
from itertools import pairwise
from pathlib import Path

import boto3
from botocore.config import Config

from wsf_ingest.metrics import emit

# Same projected metres and west-to-Seattle courses as the passenger map.
_COURSES = json.loads(Path(__file__).with_name("courses.json").read_text())
LINES = {400: _COURSES["bremerton"], 401: _COURSES["kingston"], 402: _COURSES["southworth"]}


def project(fix, line):
    x = (fix["lon"] + 122.625) * 75250
    y = (47.562 - fix["lat"]) * 111180
    error = math.inf
    alignment = None
    for (a, b), (c, d) in pairwise(line):
        dx, dy = c - a, d - b
        length = math.hypot(dx, dy)
        if not length:
            continue
        f = min(1, max(0, ((x - a) * dx + (y - b) * dy) / length**2))
        distance = math.hypot(x - a - f * dx, y - b - f * dy)
        if distance < error:
            error = distance
            if fix["bearing"] is not None:
                alignment = math.cos(math.radians(fix["bearing"]) - math.atan2(dx, -dy))
    return error, alignment, math.dist((x, y), line[0]), math.dist((x, y), line[-1])


def infer(fix, now):
    if now - fix["at"] > 150 or (fix["speed_kn"] or 0) < 5 or fix["bearing"] is None:
        return None
    nearby = [(r, project(fix, line)) for r, line in LINES.items()]
    nearby = [item for item in nearby if item[1][0] <= 2500]
    if len(nearby) != 1:
        return None
    route, (error, alignment, west, east) = nearby[0]
    if error > 400 or min(west, east) < 640 or abs(alignment) < math.cos(math.pi / 4):
        return None
    return str(route if alignment > 0 else route + 3)


def rejection(fix, slot):
    route = int(fix["route"])
    error, alignment, west, east = project(fix, LINES[400 + (route - 400) % 3])
    origin = west if route < 403 else east
    if error > 1500:
        return "off-course"
    if (
        min(west, east) > 640
        and (fix["speed_kn"] or 0) >= 5
        and alignment is not None
        and (alignment if route < 403 else -alignment) < -0.5
    ):
        return "opposite"
    elapsed = fix["at"] - slot.depart
    if origin > 1000 + max(0, elapsed) * 25:
        return "unreachable"
    if elapsed > 300 and origin < 640 and (fix["speed_kn"] or 0) < 5:
        return "still-at-origin"
    return None


def previous(now):
    try:
        client = boto3.client(
            "s3",
            config=Config(connect_timeout=2, read_timeout=3, retries={"total_max_attempts": 1}),
        )
        response = client.get_object(Bucket=os.environ["DATA_BUCKET"], Key="data/kitsap/fleet.json")
        doc = json.load(response["Body"])
        return {k: v for k, v in doc.get("assignments", {}).items() if v["until"] > now}
    except Exception as exc:
        print("Kitsap continuity lookup failed", type(exc).__name__)
        return None


def assess(snapshot, evidence, now, history):
    counts = {
        "KitsapContinuityLookupFailed": int(history is None),
        "KitsapVesselChange": 0,
        "KitsapGeographyRejected": 0,
        "KitsapInferredRoute": 0,
    }
    locks = dict(history or {})
    # A failed read must not turn the next poll into a clean slate. Trips
    # already underway stay unverified, even if the timetable was down too.
    # The schedule parser bounds any crossing to two hours.
    if history is None:
        locks["gap"] = {"at": now, "until": now + 7200}
    for fix in snapshot["positions"]:
        boat = fix["boat"]
        if fix["route"]:
            key = evidence.accepted[boat]
            slot = evidence.timetable[key]
            # Never turn the first moving boat into a fallback assignment.
            # A later contradiction can only withdraw the reported direction.
            identity = f"{slot.service}/{key[0]}/{key[1]}"
            prior = locks.get(identity)
            reason = rejection(fix, slot)
            if prior and prior["boat"] != boat:
                reason = "vessel-change"
                counts["KitsapVesselChange"] += 1
            elif reason:
                counts["KitsapGeographyRejected"] += 1
            elif "gap" in locks and slot.depart <= locks["gap"]["at"]:
                reason = "continuity-unavailable"
            if reason:
                print("KitsapRejected", json.dumps([identity, boat, reason, prior]))
                evidence.confirmed.discard(key)
                fix.update(route=None, unverified=True, routeUntil=None)
            elif fix["at"] >= slot.depart and (fix["speed_kn"] or 0) >= 5:
                locks[identity] = {"boat": boat, "until": slot.arrive}
        if not fix["route"]:
            direction = infer(fix, now)
            if direction:
                fix["inferredRoute"] = direction
                counts["KitsapInferredRoute"] += 1
                print("KitsapInferred", json.dumps([boat, direction, fix["at"]]))
    snapshot["assignments"] = locks
    emit(**counts)
