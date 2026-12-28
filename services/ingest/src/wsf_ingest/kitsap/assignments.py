"""Check tracker trip claims against the same Pacific timetable riders see."""

import json
import os
from datetime import datetime
from typing import NamedTuple

import boto3
from botocore.config import Config

from wsf_ingest.metrics import emit

from .schedule import PACIFIC, STOPS


class Window(NamedTuple):
    depart: float
    arrive: float
    service: str
    block: str


def windows(table, now):
    today = datetime.fromtimestamp(now, PACIFIC).date().isoformat()
    if (
        table["v"] != 1
        or today > table["expires"]
        or not -60 <= now - table["checked"] / 1000 < 86400
    ):
        raise ValueError("Invalid or stale Kitsap timetable")
    day = table["days"][today]
    return {
        (route, row["trip"]): Window(
            row["depart"] / 1000,
            row["arrive"] / 1000,
            row.get("service", today.replace("-", "")),
            row.get("block", ""),
        )
        for route in STOPS
        for row in day[route]
    }


def read_windows(now):
    # A failed lookup costs direction only. Keep GPS and alerts independent.
    try:
        client = boto3.client(
            "s3",
            config=Config(connect_timeout=2, read_timeout=3, retries={"total_max_attempts": 1}),
        )
        response = client.get_object(
            Bucket=os.environ["DATA_BUCKET"], Key="data/kitsap/schedule.json"
        )
        result = windows(json.load(response["Body"]), now)
    except Exception as exc:
        print("Kitsap timetable lookup failed", type(exc).__name__)
        emit(KitsapAssignmentLookupFailed=1)
        return {}
    emit(KitsapAssignmentLookupFailed=0)
    return result


def current_route(vehicle, timetable, now):
    trip = vehicle.trip
    route = trip.route_id
    if not route:
        return None
    slot = timetable.get((route, trip.trip_id))
    if (
        slot
        and (not trip.start_date or trip.start_date == slot.service)
        and trip.schedule_relationship == trip.SCHEDULED
        and slot.depart - 300 <= vehicle.timestamp < slot.arrive
        and now < slot.arrive
    ):
        return route
    print(
        "KitsapUnverifiedTrip",
        json.dumps([route, trip.trip_id, trip.start_date, vehicle.vehicle.id, vehicle.timestamp]),
    )
    return None
