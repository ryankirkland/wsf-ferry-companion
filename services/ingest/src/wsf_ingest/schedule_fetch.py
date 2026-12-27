"""Fetch a service day by route and preserve the pair-based archive contract."""

import time
from datetime import UTC, datetime

from wsf_core import WsfBadRequestError, WsfClient

from wsf_ingest.archive import ArchiveBatch

Pair = tuple[int, int]


def fetch_day(
    client: WsfClient,
    day: str,
    pairs: list[Pair],
    routes: list[dict],
    archive: ArchiveBatch,
    spacing: float,
) -> dict[Pair, dict]:
    """Keep each combo's positional annotations intact, including overnight tails.

    A pair appearing on multiple routes needs the upstream combined answer.
    Never guess at merging their annotation indexes or deduplicating sailings.
    """
    found: dict[Pair, tuple[dict, datetime]] = {}
    ambiguous: set[Pair] = set()
    for route_id in sorted({r["RouteID"] for r in routes}):
        try:
            envelope = client.schedule_route_raw(day, route_id)
        except WsfBadRequestError:
            # An unavailable route could also serve a pair seen elsewhere.
            # Use authoritative pair answers for this entire date.
            print(f"ScheduleRouteRejected: {day} route={route_id}")
            found.clear()
            time.sleep(spacing)
            break
        fetched_at = datetime.now(UTC)
        time.sleep(spacing)
        for combo in envelope["TerminalCombos"]:
            pair = (combo["DepartingTerminalID"], combo["ArrivingTerminalID"])
            if pair in found:
                ambiguous.add(pair)
            found[pair] = ({**envelope, "TerminalCombos": [combo]}, fetched_at)

    result = {}
    for pair in pairs:
        if pair in found and pair not in ambiguous:
            schedule, fetched_at = found[pair]
        else:
            print(f"SchedulePairFallback: {day} pair={pair}")
            schedule = client.schedule_pair_raw(day, *pair)
            fetched_at = datetime.now(UTC)
            time.sleep(spacing)
        archive.add(
            fetched_at=fetched_at,
            status=200,
            body={"pair": list(pair), "date": day, "schedule": schedule},
        )
        result[pair] = schedule
    return result
