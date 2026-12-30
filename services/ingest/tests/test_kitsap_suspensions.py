import json

import pytest
from google.transit import gtfs_realtime_pb2 as gt
from wsf_ingest.kitsap import realtime
from wsf_ingest.kitsap.assignments import Window
from wsf_ingest.kitsap.evidence import Evidence
from wsf_ingest.kitsap.publish import publish
from wsf_ingest.kitsap.suspensions import previous_suspensions, reconcile, remember


def bulletin(route, title):
    feed = gt.FeedMessage()
    feed.header.gtfs_realtime_version = "2.0"
    feed.header.timestamp = 600
    alert = feed.entity.add(id="notice").alert
    alert.effect = gt.Alert.NO_SERVICE
    alert.active_period.add(start=100, end=650)
    alert.informed_entity.add(route_id=route)
    alert.header_text.translation.add(text=title)
    alert.description_text.translation.add(text="Terminal closed for inspection.")
    return realtime.notices(feed)


@pytest.mark.parametrize("route", ["400", "401", "402", "403", "404", "405"])
def test_each_direction_independent(route):
    port = ("Bremerton", "Kingston", "Southworth")[(int(route) - 400) % 3]
    doc = bulletin(route, f"All {port} Fast Ferry sailings are suspended until further notice")
    state = remember({}, doc["items"], doc["asOf"])
    assert set(state) == {route}
    assert state[route]["alertExpiresAt"] == 650000
    assert state[route]["estimatedRestoration"] is None
    assert remember(state, [], 700000) == state
    assert remember({}, doc["items"], 650000) == {}
    assert not bulletin(route, "All sailings canceled except 5 PM")["items"][0]["suspended"]


def test_upgrade_outage_then_movement_only_clears_matching_route(aws):
    assert previous_suspensions() == {}
    doc = bulletin("400", "All sailings canceled")
    publish("alerts", doc, 60)
    records = previous_suspensions()
    records["403"] = records["400"]
    publish("alerts", {"v": 1, "asOf": 0, "items": [], "suspensions": records}, 60)
    assert previous_suspensions() == records
    key = ("400", "x")
    evidence = Evidence({key: Window(0, 1800, "20261230", "BREM1")}, [], None)
    evidence.accepted["reliance"] = key
    update = gt.TripUpdate(timestamp=720)
    evidence.claims[key].append(update)
    fix = dict(
        lat=47.566299,
        lon=-122.516495,
        bearing=75,
        speed_kn=22.6,
        boat="reliance",
        route="400",
        at=720,
    )
    for patch in [{"route": None}, {"at": 590}, {"speed_kn": 0}, {"bearing": 255}]:
        reconcile(records, evidence, {"positions": [fix | patch]}, 720, 720000)
        assert "400" in records
    for as_of in (0, 590000, 600000):
        reconcile(records, evidence, {"positions": [fix.copy()]}, 720, as_of)
        assert "400" in records
    update.timestamp = 590
    reconcile(records, evidence, {"positions": [fix.copy()]}, 720, 720000)
    assert "400" in records
    update.timestamp = 720
    reconcile(records, evidence, {"positions": [fix]}, 720, 720000)
    assert set(records) == {"403"}


def test_undated_cancellation_needs_matching_history_and_freshness(capsys):
    feed = gt.FeedMessage()
    feed.header.timestamp = 1000
    u = feed.entity.add(id="1").trip_update
    u.trip.route_id = "402"
    u.trip.trip_id = "a"
    u.trip.schedule_relationship = u.trip.CANCELED
    u.timestamp = 990
    table = {("402", "a"): Window(900, 1200, "20261229", "SW")}
    evidence = Evidence(table, [], feed)
    for records in [{}, {"405": {}}, {"402": {}}]:
        evidence.monitor(1000, records)
        out = capsys.readouterr().out
        assert ("KitsapCoverage" in out) == ("402" not in records)
        assert ("KitsapPending" in out) == ("402" in records)
        assert not evidence.suspended
    u.timestamp = 500
    Evidence(table, [], feed).monitor(1000, {"402": {}})
    assert "KitsapCoverage" in capsys.readouterr().out


def test_read_failure_preserves_last_alerts(aws, monkeypatch):
    doc = bulletin("405", "All sailings cancelled")
    publish("alerts", doc, 60)

    def unavailable():
        raise TimeoutError()

    monkeypatch.setattr(realtime, "previous_suspensions", unavailable)
    monkeypatch.setattr(realtime, "read", lambda _: gt.FeedMessage())
    monkeypatch.setattr(realtime, "read_windows", lambda _: {})
    with pytest.raises(ExceptionGroup):
        realtime.lambda_handler(None, None)
    obj = aws["s3"].get_object(Bucket="wsf-test-data", Key="data/kitsap/alerts.json")
    assert json.load(obj["Body"]) == doc


def test_poller_retains_gap_then_restores_only_the_confirmed_direction(aws, monkeypatch, capsys):
    old = bulletin("400", "All sailings canceled")
    old["items"] += bulletin("403", "All sailings canceled")["items"]
    publish("alerts", old, 60)
    publish("fleet", {"positions": []}, 15)
    empty = gt.FeedMessage()
    empty.header.timestamp = 720
    updates = gt.FeedMessage()
    updates.header.timestamp = 720
    u = updates.entity.add(id="1").trip_update
    u.timestamp = 720
    u.trip.route_id = "400"
    u.trip.trip_id = "x"
    u.trip.schedule_relationship = u.trip.CANCELED
    gps = gt.FeedMessage()
    gps.header.timestamp = 720
    feeds = {
        realtime.ALERTS: empty,
        realtime.TRACKER + "trips": updates,
        realtime.TRACKER + "vehicles": gps,
    }
    monkeypatch.setattr(realtime, "read", feeds.__getitem__)
    monkeypatch.setattr(realtime.time, "time", lambda: 720)
    monkeypatch.setattr(
        realtime, "read_windows", lambda now: {("400", "x"): Window(0, 1800, "20261230", "BREM1")}
    )
    realtime.lambda_handler(None, None)
    assert "KitsapPending" in capsys.readouterr().out
    assert set(previous_suspensions()) == {"400", "403"}
    u.trip.schedule_relationship = u.trip.SCHEDULED
    u.vehicle.id = "Relnce"
    v = gps.entity.add(id="2").vehicle
    v.trip.CopyFrom(u.trip)
    v.vehicle.id = u.vehicle.id
    v.timestamp = 720
    v.position.latitude, v.position.longitude = 47.566299, -122.516495
    v.position.bearing = 75
    v.position.speed = 12
    realtime.lambda_handler(None, None)
    assert "KitsapResumed" in capsys.readouterr().out
    assert set(previous_suspensions()) == {"403"}


def test_older_bulletin_cannot_undo_newer_closure():
    current = bulletin("402", "All Southworth sailings cancelled")
    records = remember({}, current["items"], 640000)
    older = bulletin("402", "All sailings suspended")
    assert remember(records, older["items"], 600000) == records
