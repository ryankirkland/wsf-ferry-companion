"""Keep directional closure evidence across advisory renewals in the alerts object."""

import json
import os

import boto3
from botocore.config import Config
from botocore.exceptions import ClientError

from .quality import infer


def previous_suspensions():
    client = boto3.client(
        "s3", config=Config(connect_timeout=2, read_timeout=3, retries={"total_max_attempts": 2})
    )
    target = {"Bucket": os.environ["DATA_BUCKET"], "Key": "data/kitsap/alerts.json"}
    try:
        response = client.get_object(**target)
    except ClientError as error:
        if error.response["Error"]["Code"] == "NoSuchKey":
            return {}
        if error.response["Error"]["Code"] != "AccessDenied":
            raise
        # A missing key also returns 403 without ListBucket. Bootstrap only if
        # absent. If the object exists, the conditional PUT fails closed.
        client.put_object(
            **target,
            IfNoneMatch="*",
            ContentType="application/json",
            Body=b'{"v":1,"asOf":0,"items":[]}',
        )
        return {}
    doc = json.load(response["Body"])
    if "suspensions" in doc:
        return doc["suspensions"]
    # Upgrade the previous snapshot without losing a closure during rollout.
    return remember({}, doc["items"], doc["asOf"])


def remember(history, items, as_of):
    records = dict(history)
    for item in items:
        if item["suspended"] and as_of:
            for start, end in item["periods"]:
                if start <= as_of and (end is None or as_of < end):
                    for route in item["routes"]:
                        if route in records and records[route]["lastReported"] > as_of:
                            continue
                        records[route] = {
                            "title": item["title"],
                            "body": item["body"],
                            "lastReported": as_of,
                            "alertExpiresAt": end,
                            # The GTFS-RT alert period only governs the bulletin.
                            "estimatedRestoration": None,
                        }
    return records


def reconcile(records, evidence, fleet, now, alert_as_of):
    """Only a moving, corroborated, in-window crossing can clear that direction."""
    for fix in fleet["positions"]:
        route = fix["route"]
        if route not in records:
            continue
        key = evidence.accepted[fix["boat"]]
        slot = evidence.timetable[key]
        record = records[route]
        if (
            evidence.alerts_available
            and slot.depart <= fix["at"] < slot.arrive
            and fix["at"] * 1000 > record["lastReported"]
            and infer(fix, now) == route
            and alert_as_of > record["lastReported"]
            and evidence.claims[key][0].timestamp * 1000 > record["lastReported"]
        ):
            print("KitsapResumed", json.dumps([route, key[1], fix["at"]]))
            del records[route]
        else:
            evidence.confirmed.discard(key)
            fix.update(route=None, routeUntil=None, unverified=True)
