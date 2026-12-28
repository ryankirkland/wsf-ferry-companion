"""Publish a complete, validated snapshot in one atomic S3 write."""

import json
import os
from datetime import datetime
from urllib.request import Request, urlopen

import boto3

from wsf_ingest.metrics import emit

from .schedule import PACIFIC, URL, project


def download(url, limit):
    request = Request(url, headers={"User-Agent": "FerryCompanion/1.0", "Accept": "*/*"})
    with urlopen(request, timeout=12) as response:
        body = response.read(limit + 1)
        if len(body) > limit:
            raise ValueError("Kitsap feed too large")
        return body


def publish(name, snapshot, ttl):
    boto3.client("s3").put_object(
        Bucket=os.environ["DATA_BUCKET"],
        Key=f"data/kitsap/{name}.json",
        ContentType="application/json",
        Body=json.dumps(snapshot, separators=(",", ":")).encode(),
        CacheControl=f"public, max-age={ttl}",
    )


def refresh(now):
    snapshot = project(download(URL, 20_000_000), now.date())
    snapshot["checked"] = int(now.timestamp()) * 1000
    publish("schedule", snapshot, 300)
    emit(KitsapScheduleOK=1, KitsapShortHorizon=int(len(snapshot["days"]) < 14))


def lambda_handler(event, context):
    refresh(datetime.now(PACIFIC))
