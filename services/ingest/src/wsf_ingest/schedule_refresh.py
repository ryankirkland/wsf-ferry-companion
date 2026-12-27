"""Schedule/fares refresher Lambda: materializes the M2 trip contracts.

rate(15 minutes), timeout 840 s < 900 s spacing -> overlap impossible. Each
run is INTENDED to be a cheap token check, with a full rebuild only when:
- the schedule cacheflushdate token moves        -> full horizon rebuild
- the fares token moves                          -> fares files only
- the horizon window rolls (new day at the edge) -> just the new date
- event {"mode": "today-refresh"}                -> today's files, with a
  ScheduleDivergence diff log: the standing instrument for whether
  /schedule/{date} drops same-day alert-cancelled sailings. Debounced to
  TODAY_REFRESH_MIN_INTERVAL_MIN (default 60) since 2026-08-24 - the alerts
  poller fires it on ANY bulletin change and WSF rewrites live delay
  bulletins every few minutes, so it ran ~10x/hour for ~9,100 upstream
  calls/day while publishing nothing and the instrument found no divergence
  in three days.
- event {"mode": "force-rebuild"}                -> full rebuild + fares,
  ignoring tokens - the operational lever after builder-logic changes
  (e.g. a quirk fix) that must reach the published files before the next
  upstream token change.

Task 40's suspicion is now confirmed from billing + CloudTrail (2026-08-15):
`cacheflushdate` churns on essentially every poll while the timetable stays
identical, so production ran a full 532-call horizon rebuild every 15
minutes since 2026-07-29 (~51k identical S3 PUTs/day, the bulk of the
account's S3 bill). A rebuild is therefore no longer a republish: every S3
publish passes a content gate - the payload is hashed minus its volatile
fields (generated_at/retrieved_at/source_token) and skipped when identical
to what is already served. force-rebuild bypasses the gate. The 532-call fetch itself still
ran on every token move until 2026-08-23: WSDOT flips that token on
essentially EVERY check (96/96 runs measured), so it was 538 upstream
calls every 15 minutes to learn nothing - ~52,000 requests/day. The full
horizon re-fetch is now rate-limited by FULL_REBUILD_MIN_INTERVAL_H
(default 3 h) rather than driven by the token; same-day truth still
arrives through the alerts-driven today-refresh, and the horizon roll
still publishes the new edge date daily.

Route schedules are archived as pair envelopes with fetch times. WSDOT cannot serve
past dates, so this archive is the only history - load-bearing for M4.
"""

import hashlib
import json
import os
from collections import Counter
from datetime import UTC, date, datetime, timedelta

import boto3
from wsf_core import WsfBadRequestError, WsfClient
from wsf_core.dotnet_dates import parse_dotnet_date
from wsf_core.fares import resolve_fares_verbose
from wsf_core.schedule import PairSchedule, TimeAdjustment
from wsf_core.ssm import get_access_code

from wsf_ingest.archive import ArchiveBatch
from wsf_ingest.metrics import emit
from wsf_ingest.pairs_builder import (
    build_adjustments_doc,
    build_pair_day,
    build_pair_fares,
    build_pairs_index,
)
from wsf_ingest.schedule_fetch import fetch_day

META_PK = "META"
_client: WsfClient | None = None


def _wsf() -> WsfClient:
    global _client
    if _client is None:
        # A transient upstream timeout should not sink a multi-day rebuild.
        _client = WsfClient(get_access_code(), transport_retries=3)
    return _client


def _table():
    return boto3.resource("dynamodb").Table(os.environ["TABLE_NAME"])


def _spacing() -> float:
    return float(os.environ.get("UPSTREAM_SPACING_S", "0.3"))


def _horizon_days() -> int:
    return int(os.environ.get("HORIZON_DAYS", "14"))


def _get_token(table, name: str) -> str | None:
    resp = table.get_item(Key={"PK": META_PK, "SK": f"CACHEFLUSH#{name}"})
    return resp.get("Item", {}).get("token")


def _put_token(table, name: str, token: str) -> None:
    table.put_item(
        Item={
            "PK": META_PK,
            "SK": f"CACHEFLUSH#{name}",
            "token": token,
            "updated_at_utc": datetime.now(UTC).isoformat(),
        }
    )


def _put_json(s3, key: str, payload: dict, max_age: int = 60) -> None:
    s3.put_object(
        Bucket=os.environ["DATA_BUCKET"],
        Key=key,
        Body=json.dumps(payload, separators=(",", ":")).encode(),
        ContentType="application/json",
        CacheControl=f"public, max-age={max_age}",
    )


# Excluded from content hashing: these change on every build even when the
# data is identical, and none of them is load-bearing for consumers (the
# trip planner reads sailings, not timestamps; source_token is provenance).
_VOLATILE_KEYS = ("generated_at", "retrieved_at", "source_token")
_HASHES_SK = "PUBLISHHASH#v1"


def _content_hash(payload: dict) -> str:
    stable = {k: v for k, v in payload.items() if k not in _VOLATILE_KEYS}
    return hashlib.sha256(
        json.dumps(stable, separators=(",", ":"), sort_keys=True).encode()
    ).hexdigest()[:16]


def _load_hashes(table) -> dict[str, str]:
    item = table.get_item(Key={"PK": META_PK, "SK": _HASHES_SK}).get("Item", {})
    return dict(item.get("hashes", {}))


def _prune_item_hashes(hashes: dict[str, str], today: date) -> int:
    """Bound the dated schedule hashes in the single 400 KB DynamoDB item."""
    stale = []
    for key in hashes:
        name = key.rsplit("/", 1)[-1]
        if key.startswith("data/pairs/") and name.endswith(".json"):
            name = name.removesuffix(".json")
        elif key.startswith("items/pairs/"):
            stale.append(key)  # Retired DynamoDB departure gate.
            continue
        else:
            continue
        try:
            if date.fromisoformat(name) < today:
                stale.append(key)
        except ValueError:
            continue  # Keep index.json and unknown keys.
    for key in stale:
        del hashes[key]
    return len(stale)


def _save_hashes(table, hashes: dict[str, str]) -> None:
    table.put_item(
        Item={
            "PK": META_PK,
            "SK": _HASHES_SK,
            "hashes": hashes,
            "updated_at_utc": datetime.now(UTC).isoformat(),
        }
    )


def _put_json_gated(
    s3, hashes: dict[str, str], key: str, payload: dict, max_age: int = 60, force: bool = False
) -> bool:
    """Publish only when the non-volatile content differs from what is
    already served; returns whether a PUT happened. A skipped publish keeps
    the served file's original generated_at, which is truthful - the content
    genuinely has not changed since then."""
    digest = _content_hash(payload)
    if not force and hashes.get(key) == digest:
        return False
    _put_json(s3, key, payload, max_age)
    hashes[key] = digest
    return True


def _server_today(client: WsfClient) -> date:
    """validdaterange's floor IS server-today - sidesteps the midnight-lag quirk."""
    rng = client.valid_date_range("schedule")
    dt = parse_dotnet_date(rng["DateFrom"])
    assert dt is not None
    # Midnight Pacific expressed in UTC shares the calendar date.
    return dt.date()


def lambda_handler(event, context):
    mode = (event or {}).get("mode", "scheduled")
    client, table, s3 = _wsf(), _table(), boto3.client("s3")

    # The horizon item is read FIRST so the today-refresh debounce can decline
    # before a single upstream call. Three WSDOT calls (two cacheflushdate,
    # one validdaterange) happen below; deciding after them would still cost
    # ~720 requests/day on runs that do nothing.
    horizon_item = table.get_item(Key={"PK": META_PK, "SK": "HORIZON#pairs"}).get("Item", {})
    if mode == "today-refresh" and not _today_refresh_due(
        horizon_item.get("last_today_utc"), datetime.now(UTC)
    ):
        print(
            json.dumps(
                {
                    "ScheduleRefreshDecision": {
                        "mode": mode,
                        "today_refresh_due": False,
                        "last_today_utc": horizon_item.get("last_today_utc"),
                        "will_rebuild_horizon": False,
                    }
                }
            )
        )
        return {"PairDatesPublished": 0, "PairDatesUnchanged": 0}

    schedule_token = client.cache_flush_date("schedule")
    fares_token = client.cache_flush_date("fares")
    today = _server_today(client)

    stored_from = horizon_item.get("horizon_from")
    stored_sched_token = _get_token(table, "schedule")
    stored_fares_token = _get_token(table, "fares")

    counts = {
        "PairDatesPublished": 0,
        "PairDatesUnchanged": 0,
        "FaresPublished": 0,
        "FaresUnchanged": 0,
    }
    hashes = _load_hashes(table)
    hashes_before = dict(hashes)
    _prune_item_hashes(hashes, today)

    force = mode == "force-rebuild"
    schedule_token_moved = schedule_token != stored_sched_token
    last_full_utc = horizon_item.get("last_full_utc")
    rebuild_due = force or _full_rebuild_due(last_full_utc, datetime.now(UTC))
    will_rebuild = (
        mode != "today-refresh"
        and (force or schedule_token_moved or stored_from is None)
        and rebuild_due
    )
    print(
        json.dumps(
            {
                "ScheduleRefreshDecision": {
                    "mode": mode,
                    "schedule_token_moved": schedule_token_moved,
                    "fares_token_moved": fares_token != stored_fares_token,
                    "stored_from": stored_from,
                    "today": today.isoformat(),
                    "last_full_utc": last_full_utc,
                    "rebuild_due": rebuild_due,
                    "will_rebuild_horizon": will_rebuild,
                }
            }
        )
    )
    if mode == "today-refresh":
        counts["PairDatesPublished"], counts["PairDatesUnchanged"] = _publish_dates(
            client, s3, today, [today], hashes, compare_served=True
        )
        _write_horizon(table, today, last_today_utc=datetime.now(UTC).isoformat())
    else:
        if will_rebuild:
            counts["PairDatesPublished"], counts["PairDatesUnchanged"] = _rebuild_horizon(
                client, s3, today, hashes, force=force
            )
            # Both stamps move together: the token records WHAT we last saw,
            # last_full_utc records WHEN we last looked. Storing the token on
            # a skipped rebuild would tell the next run the content had been
            # examined when it had not.
            _put_token(table, "schedule", schedule_token)
            _write_horizon(table, today, last_full_utc=datetime.now(UTC).isoformat())
        elif stored_from != today.isoformat():
            # Window rolled: publish just the newest date at the edge.
            new_date = today + timedelta(days=_horizon_days() - 1)
            counts["PairDatesPublished"], counts["PairDatesUnchanged"] = _publish_dates(
                client, s3, today, [new_date], hashes
            )
            _write_horizon(table, today)

        if force or fares_token != stored_fares_token:
            counts["FaresPublished"], counts["FaresUnchanged"] = _publish_fares(
                client, s3, today, fares_token, hashes, force=force
            )
            _put_token(table, "fares", fares_token)

    if hashes != hashes_before:
        _save_hashes(table, hashes)

    # No-op runs emit nothing: the pairs-stale alarm treats missing data as
    # breaching over 24 h, and a constant no-op metric would burn a free slot.
    nonzero = {k: v for k, v in counts.items() if v > 0}
    if nonzero:
        emit(**nonzero)
    return counts


def _write_horizon(
    table,
    today: date,
    last_full_utc: str | None = None,
    last_today_utc: str | None = None,
) -> None:
    """Update in place, never put_item.

    Each caller knows at most one of the two cadence stamps. A
    put_item from any of them would silently erase the others - which reads
    as "we have never done that", sending the next run straight back to the
    ~52,000-requests/day behaviour these gates exist to stop.
    """
    names = {"#hf": "horizon_from", "#ua": "updated_at_utc"}
    values = {
        ":hf": today.isoformat(),
        ":ua": datetime.now(UTC).isoformat(),
    }
    expr = "SET #hf = :hf, #ua = :ua"
    if last_full_utc:
        names["#lf"] = "last_full_utc"
        values[":lf"] = last_full_utc
        expr += ", #lf = :lf"
    if last_today_utc:
        names["#lt"] = "last_today_utc"
        values[":lt"] = last_today_utc
        expr += ", #lt = :lt"
    table.update_item(
        Key={"PK": META_PK, "SK": "HORIZON#pairs"},
        UpdateExpression=expr,
        ExpressionAttributeNames=names,
        ExpressionAttributeValues=values,
    )


def _full_rebuild_interval_h() -> float:
    return float(os.environ.get("FULL_REBUILD_MIN_INTERVAL_H", "3"))


def _today_refresh_interval_min() -> float:
    return float(os.environ.get("TODAY_REFRESH_MIN_INTERVAL_MIN", "60"))


def _today_refresh_due(last_today_utc: str | None, now: datetime) -> bool:
    """Rate-limit the alerts-driven same-day refresh.

    The alerts poller invokes today-refresh on ANY change to the bulletin
    feed, and WSF rewrites live delay bulletins every few minutes as boats
    fall behind - measured 2026-08-24, ~10 invocations/hour, each re-fetching
    all 38 of today's pair schedules for ~9,100 upstream calls/day. A delay
    is not a timetable change, and the numbers agree: over six hours those
    runs published zero files, and the ScheduleDivergence instrument they
    carry - the standing test for whether /schedule/{date} drops same-day
    cancelled sailings - found nothing in three days of ~720 runs.

    Hourly keeps that instrument alive at ~24 samples/day (so a change in
    WSDOT's behaviour would still surface) for a tenth of the traffic. The
    rider is not waiting on this path: a cancellation reaches them through
    the alerts feature inside its 2-minute SLO, and a late boat shows in the
    live signal engine - neither of which this gates. The exposure is that a
    sailing WSF removes from the published timetable can take up to an hour
    to leave /data/pairs/, by which time the alert has already told them.
    """
    if not last_today_utc:
        return True
    try:
        last = datetime.fromisoformat(last_today_utc)
    except ValueError:
        return True
    return (now - last) >= timedelta(minutes=_today_refresh_interval_min())


def _full_rebuild_due(last_full_utc: str | None, now: datetime) -> bool:
    """Has enough time passed to justify re-fetching the whole horizon?

    WSDOT moves the schedule cacheflushdate on essentially EVERY check, so
    the token is not a change signal - measured 2026-08-23, it moved on
    96/96 runs while the content produced 80 published files and 53,386
    unchanged ones. Rebuilding on the token therefore meant 538 upstream
    calls every 15 minutes to learn nothing: ~52,000 requests/day, and the
    single largest Lambda consumer in the account.

    A published 14-day timetable is not a minute-fresh product. Same-day
    truth still arrives promptly through the alerts-driven today-refresh,
    and the horizon roll still publishes the new edge date daily; this
    cadence governs only the speculative re-fetch of dates 2-14.
    """
    if not last_full_utc:
        return True
    try:
        last = datetime.fromisoformat(last_full_utc)
    except ValueError:
        return True
    return (now - last) >= timedelta(hours=_full_rebuild_interval_h())


def _fetch_system(client: WsfClient, today: date):
    d0 = today.isoformat()
    mates = client.terminals_and_mates_raw(d0)
    route_details = client.route_details_raw(d0)
    timeadj = [TimeAdjustment.model_validate(r) for r in client.timeadj_raw()]
    return mates, route_details, timeadj


def _derive_routes(envelopes: dict[tuple[int, int], dict]) -> dict[tuple[int, int], int | None]:
    routes: dict[tuple[int, int], int | None] = {}
    for (dep, arr), env in envelopes.items():
        ids = [
            r
            for c in env["TerminalCombos"]
            if c["DepartingTerminalID"] == dep and c["ArrivingTerminalID"] == arr
            for t in c["Times"]
            for r in t["Routes"]
        ]
        routes[(dep, arr)] = max(set(ids), key=ids.count) if ids else None
    return routes


def _rebuild_horizon(client, s3, today: date, hashes: dict, *, force: bool = False):
    dates = [today + timedelta(days=i) for i in range(_horizon_days())]
    return _publish_dates(client, s3, today, dates, hashes, full=True, force=force)


def _publish_dates(
    client,
    s3,
    today,
    dates,
    hashes: dict,
    *,
    compare_served: bool = False,
    full: bool = False,
    force: bool = False,
) -> tuple[int, int]:
    mates, route_details, timeadj = _fetch_system(client, today)
    archive = ArchiveBatch(s3, os.environ["RAW_BUCKET"])
    archive.add(fetched_at=datetime.now(UTC), status=200, body={"terminalsandmates": mates})
    archive.add(fetched_at=datetime.now(UTC), status=200, body={"routedetails": route_details})
    archive.add(
        fetched_at=datetime.now(UTC),
        status=200,
        body={"timeadj": [t.model_dump(mode="json", by_alias=False) for t in timeadj]},
    )

    pairs = [(m["DepartingTerminalID"], m["ArrivingTerminalID"]) for m in mates]
    dates = sorted(dates)

    # Fetch every service day before publishing. Route assignments and
    # crossing times can change at a season boundary inside the horizon.
    schedules = {}
    details = {today: route_details}
    for service_date in dates:
        d = service_date.isoformat()
        if service_date != today:
            try:
                details[service_date] = client.route_details_raw(d)
            except WsfBadRequestError:
                print(f"ScheduleRouteRejected: {d} route list")
                details[service_date] = []  # Pair fallback, unknown crossing times.
        schedules[service_date] = fetch_day(
            client, d, pairs, details[service_date], archive, _spacing()
        )

    # Build phase, in date order for the post-midnight tail dedup.
    now = datetime.now(UTC)
    published = 0
    skipped = 0
    prev_keys: dict[tuple[int, int], set] = {p: set() for p in pairs}
    for service_date in dates:
        envelopes = schedules[service_date]
        pair_routes = _derive_routes(envelopes)
        route_counts = Counter(r for r in pair_routes.values() if r is not None)
        routes_by_id = {rd["RouteID"]: rd for rd in details[service_date]}
        for pair in pairs:
            dep, arr = pair
            pair_sched = PairSchedule.from_envelope(envelopes[pair], dep, arr)
            route_id = pair_routes.get(pair)
            crossing_raw = routes_by_id.get(route_id, {}).get("CrossingTime") if route_id else None
            day, keys = build_pair_day(
                pair_schedule=pair_sched,
                service_date=service_date,
                crossing_min=int(crossing_raw) if crossing_raw not in (None, "") else None,
                route_id=route_id,
                route_pair_count=route_counts.get(route_id, 0),
                adjustments=timeadj,
                prev_day_keys=prev_keys[pair],
                now=now,
            )
            prev_keys[pair] = keys
            key = f"data/pairs/{dep}-{arr}/{service_date.isoformat()}.json"
            if compare_served:
                _compare_served(s3, key, day, hashes)
            if _put_json_gated(
                s3,
                hashes,
                key,
                day,
                force=force,
            ):
                published += 1
            else:
                skipped += 1

    if full:
        schedule_meta = schedules[today][pairs[0]] if pairs else {}
        index = build_pairs_index(
            mates=mates,
            route_details=route_details,
            pair_routes=_derive_routes(schedules[today]),
            terminals=_terminals_from_mates(mates),
            schedule_meta=schedule_meta,
            horizon_from=today,
            horizon_days=_horizon_days(),
            now=now,
        )
        _put_json_gated(s3, hashes, "data/pairs/index.json", index, force=force)
        # The season-wide service calendar rides the same full-rebuild
        # trigger: timeadj rows only move when the schedule token does.
        adjustments_doc = build_adjustments_doc(
            adjustments=timeadj,
            route_details=route_details,
            from_date=today,
            now=now,
        )
        _put_json_gated(
            s3, hashes, "data/adjustments.json", adjustments_doc, max_age=300, force=force
        )

    archive.flush(dataset="schedule_refresh")
    return published, skipped


def _terminals_from_mates(mates: list[dict]) -> list[dict]:
    seen: dict[int, str] = {}
    for m in mates:
        seen.setdefault(m["DepartingTerminalID"], m["DepartingDescription"])
        seen.setdefault(m["ArrivingTerminalID"], m["ArrivingDescription"])
    return [{"TerminalID": tid, "Description": name} for tid, name in seen.items()]


def _compare_served(s3, key: str, day: dict, hashes: dict) -> None:
    """Compare today's rebuild with the actual file and repair a stale gate."""
    try:
        body = json.loads(s3.get_object(Bucket=os.environ["DATA_BUCKET"], Key=key)["Body"].read())
        served = {(x["vessel_id"], x["depart_ms"]) for x in body["sailings"]}
        hashes[key] = _content_hash(body)
    except Exception as exc:
        print(f"ScheduleReadFailed: {key} {type(exc).__name__}")
        served = set()
        hashes.pop(key, None)

    fresh = {(x["vessel_id"], x["depart_ms"]) for x in day["sailings"]}
    if served != fresh:
        print(
            json.dumps(
                {
                    "ScheduleDivergence": {
                        "pair": [day["pair"]["dep"], day["pair"]["arr"]],
                        "date": day["service_date"],
                        "removed": sorted(served - fresh),
                        "appeared": sorted(fresh - served),
                    }
                }
            )
        )


def _publish_fares(
    client, s3, today: date, token: str, hashes: dict, *, force: bool = False
) -> tuple[int, int]:
    payload = client.fare_line_items_verbose_raw(today.isoformat())
    archive = ArchiveBatch(s3, os.environ["RAW_BUCKET"])
    archive.add(fetched_at=datetime.now(UTC), status=200, body={"farelineitemsverbose": payload})
    archive.flush(dataset="fares")

    now = datetime.now(UTC)
    published = 0
    skipped = 0
    for fares in resolve_fares_verbose(payload):
        doc = build_pair_fares(fares=fares, trip_date=today, retrieved_at=now, source_token=token)
        if _put_json_gated(
            s3,
            hashes,
            f"data/fares/{fares.dep_terminal_id}-{fares.arr_terminal_id}.json",
            doc,
            max_age=300,
            force=force,
        ):
            published += 1
        else:
            skipped += 1
    return published, skipped
