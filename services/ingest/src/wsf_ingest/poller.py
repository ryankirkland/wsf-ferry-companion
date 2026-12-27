"""The vessellocations poller Lambda: one invocation = one minute = 4 polls.

Timing spec (ADR-0005): EventBridge rate(1 minute), retry 0, reserved
concurrency 1, timeout 55 s. Internal loop targets t0 + 0/15/30/45 s on the
monotonic clock; an iteration more than 5 s behind its slot is skipped
(SkippedPoll), never bursted.

Failure taxonomy per iteration:
- transport/5xx: one retry after 2 s if >= 8 s remain in the slot, else count
  PollFailure and move on - Lambda Errors is reserved for bugs.
- 400 + JSON Message (WsfAuthError): AuthFailure, abort remaining iterations.
- 200 + []: EmptyFleet, keep the last good snapshot, never retry.
"""

import json
import os
import time
from datetime import UTC, datetime

import boto3
from wsf_core import VesselLocation, WsfApiError, WsfAuthError, WsfClient
from wsf_core.ssm import get_access_code

from wsf_ingest.archive import ArchiveBatch
from wsf_ingest.ddb import PollerState
from wsf_ingest.metrics import emit
from wsf_ingest.snapshot import build_snapshot

LATE_SKIP_S = 5.0
RETRY_MIN_HEADROOM_S = 8.0
# Leave time for snapshot, archive, heartbeat and metrics.
WRITE_RESERVE_S = 3.0


def _request_budget(context) -> float:
    if context is None:
        return 10.0
    return min(10.0, context.get_remaining_time_in_millis() / 1000 - WRITE_RESERVE_S)


_client: WsfClient | None = None
_writer: PollerState | None = None


def _deps() -> tuple[WsfClient, PollerState, object]:
    """Module-lifetime client/state/s3 - warm containers reuse the HTTP pool."""
    global _client, _writer
    if _client is None:
        _client = WsfClient(get_access_code())
    if _writer is None:
        table = boto3.resource("dynamodb").Table(os.environ["TABLE_NAME"])
        _writer = PollerState(table)
    return _client, _writer, boto3.client("s3")


def _put_snapshot(s3, fleet, now: datetime) -> None:
    s3.put_object(
        Bucket=os.environ["DATA_BUCKET"],
        Key="data/fleet.json",
        Body=json.dumps(build_snapshot(fleet, now), separators=(",", ":")).encode(),
        ContentType="application/json",
        CacheControl="public, max-age=5, must-revalidate",
    )


def lambda_handler(event, context):
    poll_spacing_s = float(os.environ.get("POLL_SPACING_S", "15"))
    poll_iterations = int(os.environ.get("POLL_ITERATIONS", "4"))
    client, writer, s3 = _deps()
    archive = ArchiveBatch(s3, os.environ["RAW_BUCKET"])
    counts = {
        "PollSuccess": 0,
        "PollFailure": 0,
        "AuthFailure": 0,
        "EmptyFleet": 0,
        "SkippedPoll": 0,
    }
    last_error: str | None = None

    t0 = time.monotonic()
    for i in range(poll_iterations):
        target = t0 + i * poll_spacing_s
        behind = time.monotonic() - target
        if behind > LATE_SKIP_S:
            counts["SkippedPoll"] += 1
            continue
        if behind < 0:
            wait = -behind
            if (
                context
                and context.get_remaining_time_in_millis() / 1000 < wait + WRITE_RESERVE_S + 1
            ):
                counts["SkippedPoll"] += poll_iterations - i
                break
            time.sleep(wait)

        budget = _request_budget(context)
        if budget < 1:
            counts["SkippedPoll"] += poll_iterations - i
            break

        try:
            fleet = _poll_once(client, archive, budget)
        except WsfAuthError as exc:
            counts["AuthFailure"] += 1
            last_error = str(exc)
            break
        except WsfApiError as exc:
            slot_end = t0 + (i + 1) * poll_spacing_s
            headroom = min(slot_end - time.monotonic(), _request_budget(context))
            if headroom < RETRY_MIN_HEADROOM_S:
                counts["PollFailure"] += 1
                last_error = str(exc)
                continue
            time.sleep(2)
            try:
                fleet = _poll_once(client, archive, headroom - 2)
            except WsfAuthError as exc2:
                counts["AuthFailure"] += 1
                last_error = str(exc2)
                break
            except WsfApiError as exc2:
                counts["PollFailure"] += 1
                last_error = str(exc2)
                continue

        if not fleet:
            counts["EmptyFleet"] += 1
            last_error = "200 with empty vessel list"
            continue

        now = datetime.now(UTC)
        try:
            _put_snapshot(s3, fleet, now)
        except Exception as exc:  # snapshot is serving-impacting: count, keep looping
            counts["PollFailure"] += 1
            last_error = f"snapshot put: {exc}"
            continue
        counts["PollSuccess"] += 1

    try:
        archive.flush()
    except Exception as exc:  # archive loss is not serving-impacting: log only
        print(f"ArchiveFailure: {exc}")
    # The reason must reach CloudWatch, not just DDB meta: during the
    # 2026-08-19 WSDOT TLS outage this poller emitted bare PollFailure
    # counts while its siblings logged the exception - diagnosis had to
    # detour through their log groups.
    if last_error is not None:
        print(f"LastPollError: {last_error}")
    writer.write_meta(
        polls_ok=counts["PollSuccess"],
        polls_failed=counts["PollFailure"] + counts["AuthFailure"] + counts["EmptyFleet"],
        last_error=last_error,
    )
    # Preserve explicit zeros for the consecutive-period alarms.
    emit(**{k: v for k, v in counts.items() if v or k in ("PollSuccess", "EmptyFleet")})
    return counts


def _poll_once(client: WsfClient, archive: ArchiveBatch, timeout_s: float) -> list[VesselLocation]:
    fetched_at = datetime.now(UTC)
    rows = client.vessel_locations_raw(timeout_s=timeout_s)
    # Raw rows archived verbatim - parsing drops fields (extra="ignore") and
    # the archive's whole job is preserving what upstream actually said.
    archive.add(fetched_at=fetched_at, status=200, body=rows)
    return [VesselLocation.model_validate(r) for r in rows]
