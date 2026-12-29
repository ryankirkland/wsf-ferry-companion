import json
from datetime import datetime
from unittest.mock import Mock

from wsf_ingest.kitsap import review
from wsf_ingest.kitsap.coverage_report import PUBLICATIONS, Coverage


def epoch(value):
    return int(datetime.fromisoformat(value).timestamp() * 1000)


def test_distinct_minutes_and_pacific_service_days():
    c = Coverage()
    t = epoch("2026-12-30T23:59:00Z")
    sample = 'KitsapCoverage {"route":"400","trip":"1","block":"A","confirmed":false}'
    for at in [t, t, t + 60000, t + 86400000]:
        c.record(at, sample)
        c.record(at, '{"KitsapFleetOK":1,"KitsapActiveTrips":0}')
        c.record(at, 'KitsapExcluded [["20261230","404","123"]]')
    c.record(t, sample.replace("false", "true"))
    c.record(t, 'KitsapInferred ["rp1","403",0]')
    c.record(t, 'KitsapIdentity {"result":"unknown","id":"mystery"}')
    c.record(t, 'KitsapObservation {"entity":{"vehicle":{"timestamp":"123"}}}')
    c.record(
        t,
        'KitsapObservation {"entity":{"tripUpdate":{"trip":{'
        '"scheduleRelationship":"CANCELED","tripId":"123"}}}}',
    )
    text = c.report(2880)
    assert "3/0/0/3 of 2880" in text
    assert "A: 1/2 sailings" in text and "1/3 active" in text
    assert "1 Kingston" in text and "service/route/trip: 1" in text
    assert "'403': 1" in text and "mystery" in text and "undated: 1/1" in text


def test_final_summary_paginates_and_preview_never_sends(monkeypatch):
    monkeypatch.setenv("LAST_DAY", "2027-01-05")
    monkeypatch.setenv("REALTIME_LOG", "realtime")
    monkeypatch.setenv("TOPIC", "ops")
    api = Mock()
    monkeypatch.setattr(review.boto3, "client", lambda _: api)
    monkeypatch.setattr(review, "check_access", lambda: ["unexpected 200"])
    pages = api.get_paginator.return_value.paginate
    pages.return_value = [
        {"events": []},
        {
            "events": [
                {"timestamp": epoch(t), "message": json.dumps({"KitsapFleetOK": 1})}
                for t in ["2026-12-29T17:00:00Z", "2027-01-04T17:00:00Z"]
            ]
        },
    ]
    event = {"scheduled": "2027-01-05T17:05:00Z"}
    text = review.lambda_handler(dict(event, preview=True), None)
    api.publish.assert_not_called()
    pages.assert_called_with(
        logGroupName="realtime",
        startTime=epoch("2026-12-29T17:00:00Z"),
        endTime=epoch("2027-01-05T17:00:00Z"),
    )
    assert "1/0/0/0 of 1440" in text and "2/0/0/0 of 10080" in text
    review.lambda_handler(event, None)
    assert "Check access" in api.publish.call_args.kwargs["Subject"]
    assert api.publish.call_args.kwargs["Message"] == text
    pages.return_value = []
    review.lambda_handler({"scheduled": "2026-12-30T17:05:00Z"}, None)
    assert pages.call_args.kwargs["startTime"] == epoch("2026-12-29T17:00:00Z")
    monkeypatch.setattr(review, "check_access", lambda: [])
    review.lambda_handler({"scheduled": "2026-12-30T17:05:00Z"}, None)
    assert "Review needed" in api.publish.call_args.kwargs["Subject"]
    assert "Final" not in api.publish.call_args.kwargs["Message"]


def test_access_check_flags_success_and_timeout(monkeypatch):
    client = Mock()
    monkeypatch.setattr(review, "HTTPSConnection", client)
    client.return_value.getresponse.side_effect = [
        Mock(status=s) for s in [404, 404, 200, 401, 401, 401]
    ] + [TimeoutError()]
    assert review.check_access() == [
        "soundferries.com/data/kitsap/alerts.json 200",
        "api.soundferries.com/v1/kitsap/alerts.json unreachable",
    ]
    assert client.return_value.close.call_count == 7


def test_daily_flags_only_observed_gaps():
    c = Coverage()
    for k in PUBLICATIONS:
        c.minutes[k].update(range(1440))
    c.record(0, 'KitsapExcluded [["20261230","404","123"]]')
    c.record(0, 'KitsapInferred ["reliance","400",0]')
    assert not c.daily_findings()
    trip = c.trips["SW", "day", "402", "123"]
    trip.update(dict.fromkeys(range(4), False))
    assert not c.daily_findings()
    trip[4] = False
    assert "observed minutes: 1" in c.daily_findings()[0]
    trip.update(dict.fromkeys(range(4, 20), True))
    assert not c.daily_findings()
    trip[4] = False
    assert "15/20" in c.daily_findings()[0]


def test_daily_health_thresholds():
    c = Coverage()
    for k in PUBLICATIONS:
        c.minutes[k].update(range(1436))
    c.observations = 19
    c.stale = 1
    assert not c.daily_findings()
    c.observations = 20
    c.minutes["KitsapTripsOK"].remove(0)
    c.record(0, '{"KitsapVesselChange":2,"KitsapUnresolvedIdentity":1}')
    assert c.daily_findings() == [
        "trip feed: 5 minutes without a success record",
        "unresolved tracker records: 1",
        "rejected vessel changes: 2",
        "stale or undated GPS: 1/20",
    ]
