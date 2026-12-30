import pytest
from google.transit import gtfs_realtime_pb2 as gt
from wsf_ingest.kitsap import realtime
from wsf_ingest.kitsap.assignments import Window
from wsf_ingest.kitsap.evidence import Evidence


@pytest.fixture(autouse=True)
def prior_alerts(monkeypatch):
    monkeypatch.setattr(realtime, "previous_suspensions", lambda: {})


def feed():
    result = gt.FeedMessage()
    result.header.gtfs_realtime_version = "2.0"
    result.header.timestamp = 1000
    alert = result.entity.add(id="a").alert
    alert.effect = gt.Alert.NO_SERVICE
    alert.active_period.add(start=500, end=2000)
    alert.informed_entity.add(route_id="401")
    alert.informed_entity.add(route_id="404")
    alert.informed_entity.add(route_id="500")
    alert.header_text.translation.add(language="es", text="Aviso")
    alert.header_text.translation.add(language="en", text="All Kingston sailings are canceled")
    return result


def test_route_suspension():
    result = realtime.notices(feed())
    assert [i["routes"] for i in result["items"]] == [["401"], ["404"]]
    assert all(i["suspended"] and i["periods"] == [[500000, 2000000]] for i in result["items"])


def test_partial_disruption():
    data = feed()
    data.entity[0].alert.informed_entity[0].trip.trip_id = "only"
    assert not realtime.notices(data)["items"][0]["suspended"]
    data.entity[0].alert.header_text.translation[1].text = "Kingston 5:25 cancelled"
    assert not any(i["suspended"] for i in realtime.notices(data)["items"])


def test_stale(monkeypatch):
    monkeypatch.setattr(realtime, "download", lambda *_: feed().SerializeToString())
    with pytest.raises(ValueError, match="Stale"):
        realtime.read("url")


@pytest.mark.parametrize(
    "title",
    [
        "All morning sailings are cancelled",
        "All Kingston Fast Ferry sailings canceled after 5pm",
        "All Kingston Fast Ferry sailings canceled except 8am",
        "All Bremerton sailings are canceled",
    ],
)
def test_partial_headlines_are_not_suspensions(title):
    assert not realtime.whole_route(title, "401")


def test_kingston_ramp_notice():
    assert realtime.whole_route(
        "All Kingston Fast Ferry sailings are canceled until the dock ramp is repaired - 12/21",
        "404",
    )


def test_fleet_positions():
    data = feed()

    def add(name, route="", at=990):
        v = data.entity.add(id=str(len(data.entity))).vehicle
        v.vehicle.id = name
        v.trip.route_id = route
        v.trip.trip_id = "example"
        v.position.latitude, v.position.longitude = 47.56, -122.62
        v.timestamp = at
        return v

    add("Comandr")
    add("LdySwft", "400").position.speed = 15
    add("Lady Swift", at=950)
    add("AdmPete", "500")
    add("NotABoat", "400")
    add("Enetai", at=680)
    add("Reliance", at=1050)
    add("Finest").position.latitude = 0
    add("Solano").vehicle.label = "Finest"
    add("RP1", "500")
    result = realtime.positions(
        data,
        1000,
        {(r, "example"): Window(900, 1100, "19691231", "BREM1") for r in ["400", "401", "403"]},
    )
    a, b = result["positions"]
    assert a["boat"] == "commander" and a["route"] is None and a["speed_kn"] is None
    assert b["boat"] == "lady-swift" and b["route"] == "400" and b["speed_kn"] == 29.2


@pytest.mark.parametrize("failure", ["vehicles", "alerts"])
def test_independent_publications(monkeypatch, failure, capsys):
    data = feed()
    v = vehicle(data, "Relnce")
    u = data.entity.add(id="t").trip_update
    u.trip.CopyFrom(v.trip)
    u.timestamp = 990
    u.vehicle.id = "Relnce"
    cancelled = data.entity.add(id="c").trip_update.trip
    cancelled.route_id = "402"
    cancelled.trip_id = "other"
    cancelled.start_date = "19691231"
    cancelled.schedule_relationship = cancelled.CANCELED
    monkeypatch.setattr(realtime.time, "time", lambda: 1000)
    monkeypatch.setattr(
        realtime,
        "read_windows",
        lambda now: {("400", "example"): Window(900, 1100, "19691231", "BREM1")},
    )

    def read(url):
        if (url == realtime.ALERTS and failure == "alerts") or url.endswith("/" + failure):
            raise ValueError("test outage")
        return feed() if url == realtime.ALERTS else data

    published = {}
    monkeypatch.setattr(realtime, "read", read)
    monkeypatch.setattr(realtime, "publish", lambda key, doc, ttl: published.update({key: doc}))
    with pytest.raises(ExceptionGroup):
        realtime.lambda_handler(None, None)
    assert published["alerts"]["updates"]["cancellations"][0]["trip"] == "other"
    if failure == "alerts":
        assert published["alerts"]["asOf"] == 0
        assert published["fleet"]["positions"][0]["route"] is None
    else:
        assert "fleet" not in published
        assert published["alerts"]["items"]
    assert '"confirmed": false' in capsys.readouterr().out


def vehicle(data, code, route="400", label="", at=990):
    v = data.entity.add(id=str(len(data.entity))).vehicle
    v.trip.trip_id = "example"
    v.vehicle.id, v.vehicle.label = code, label
    v.trip.route_id = route
    v.position.latitude, v.position.longitude = 47.56, -122.62
    v.timestamp = at
    return v


@pytest.mark.parametrize("route", ["400", "403", ""])
def test_reliance_publication(monkeypatch, route):
    data = feed()
    v = vehicle(data, "Relnce", route)
    monkeypatch.setattr(realtime, "previous", lambda now: {})
    if route == "403":
        v.position.latitude, v.position.longitude = 47.601, -122.34
    v.trip.trip_id = "1402020"
    v.position.speed = 15.6
    monkeypatch.setattr(
        realtime,
        "read_windows",
        lambda now: {(route, "1402020"): Window(900, 1100, "19691231", "BREM1")},
    )
    published = {}
    updates = feed()
    update = updates.entity.add(id="trip").trip_update
    update.trip.CopyFrom(v.trip)
    update.vehicle.id = "Relnce"
    update.timestamp = 990
    monkeypatch.setattr(realtime.time, "time", lambda: 1000)
    monkeypatch.setattr(
        realtime,
        "read",
        lambda url: (
            data if url.endswith("/vehicles") else updates if url.endswith("/trips") else feed()
        ),
    )
    monkeypatch.setattr(realtime, "publish", lambda name, doc, ttl: published.update({name: doc}))
    realtime.lambda_handler(None, None)
    [boat] = published["fleet"]["positions"]
    assert boat["boat"] == "reliance"
    assert boat["route"] == (route or None)
    assert boat["speed_kn"] == 30.3


def test_identity_monitoring(monkeypatch, capsys):
    data = feed()
    vehicle(data, "Relnce", "403", "Reliance")
    vehicle(data, "newAlias", "401", "Lady Swift")
    vehicle(data, "unknown", "405")
    vehicle(data, "Comandr", "402", "Finest")
    vehicle(data, "unknownBus", "")
    vehicle(data, "AdmPete", "500")
    vehicle(data, "old", "400", at=600)
    vehicle(data, "other", "", "Enetai")
    counts = {}
    monkeypatch.setattr("wsf_ingest.kitsap.positions.emit", lambda **kw: counts.update(kw))
    fixes = realtime.positions(
        data,
        1000,
        {(r, "example"): Window(900, 1100, "19691231", "BREM1") for r in ["400", "401", "403"]},
    )["positions"]
    assert [(p["boat"], p["route"]) for p in fixes] == [
        ("reliance", "403"),
        ("lady-swift", "401"),
        ("enetai", None),
    ]
    assert counts == {"KitsapUnresolvedIdentity": 2, "KitsapLabelRecovery": 1}
    logs = capsys.readouterr().out.splitlines()
    assert len(logs) == 3
    assert "newAlias" in logs[0] and "Lady Swift" in logs[0]
    assert "unknown" in logs[1] and "405" in logs[1]
    assert "conflict" in logs[2] and "Comandr" in logs[2]
    realtime.positions(feed(), 1000, {})
    assert counts == {"KitsapUnresolvedIdentity": 0, "KitsapLabelRecovery": 0}


def test_stale_trip_does_not_hide_fresh_gps():
    from wsf_ingest.kitsap.assignments import windows
    from wsf_ingest.kitsap.schedule import STOPS

    now = 1798482517
    data = feed()
    v = vehicle(data, "LdySwft", "403", at=now)
    v.trip.trip_id = "895020"
    day = {route: [] for route in STOPS}
    day["403"] = [{"trip": "895020", "depart": 1798473600000, "arrive": 1798475400000}]
    table = {"v": 1, "expires": "2026-12-28", "checked": now * 1000, "days": {"2026-12-28": day}}
    lookup = windows(table, now)
    [boat] = realtime.positions(data, now, lookup)["positions"]
    assert boat["boat"] == "lady-swift" and boat["route"] is None
    assert boat["unverified"] is True
    with pytest.raises(ValueError):
        windows(table, now + 86400)


@pytest.mark.parametrize(
    "offset,expected", [(-301, None), (-300, "400"), (0, "400"), (1799, "400"), (1800, None)]
)
def test_assignment_boundaries(offset, expected):
    data = feed()
    now = 1798471500 + offset
    v = vehicle(data, "Relnce", at=now)
    lookup = {("400", "example"): Window(1798471500, 1798473300, "20261228", "BREM1")}
    assert realtime.positions(data, now, lookup)["positions"][0]["route"] == expected
    v.trip.start_date = "20261227"
    assert realtime.positions(data, now, lookup)["positions"][0]["route"] is None
    v.trip.start_date = "20261228"
    v.trip.schedule_relationship = v.trip.CANCELED
    assert realtime.positions(data, now, lookup)["positions"][0]["route"] is None


def test_lookup_failure_still_publishes_boats_and_alerts(monkeypatch):
    data = feed()
    vehicle(data, "LdySwft")
    monkeypatch.delenv("DATA_BUCKET", raising=False)
    monkeypatch.setattr(realtime.time, "time", lambda: 1000)
    monkeypatch.setattr(realtime, "read", lambda url: data if url.endswith("/vehicles") else feed())
    published = {}
    monkeypatch.setattr(realtime, "publish", lambda name, doc, ttl: published.update({name: doc}))
    realtime.lambda_handler(None, None)
    assert published["fleet"]["positions"][0]["route"] is None
    assert published["alerts"]["items"]


def test_conflicting_trip_claims_retain_both_locations():
    data = feed()
    vehicle(data, "LdySwft")
    vehicle(data, "Relnce")
    slots = {("400", "example"): Window(900, 1100, "19691231", "BREM1")}
    fixes = realtime.positions(data, 1000, slots)["positions"]
    assert len(fixes) == 2 and all(p["route"] is None and p["unverified"] for p in fixes)
    vehicle(data, "Relnce", "", at=999)
    assert realtime.positions(data, 1000, slots)["positions"][0]["route"] == "400"


@pytest.mark.parametrize(
    "case",
    [
        "missing",
        "different",
        "stale",
        "date",
        "duplicate",
        "cancel",
        "undated",
        "suspended",
        "label",
    ],
)
def test_cross_feed_checks_preserve_gps(case, capsys):
    data = feed()
    v = vehicle(data, "Relnce")
    updates = feed()
    u = updates.entity.add(id="u").trip_update
    u.trip.CopyFrom(v.trip)
    u.trip.start_date = "19691231"
    u.timestamp = 999
    u.vehicle.id = "Relnce"
    if case == "different":
        u.vehicle.id = "LdySwft"
    if case == "stale":
        u.timestamp = 600
    if case == "date":
        u.trip.start_date = "19700101"
    if case == "duplicate":
        updates.entity.add(id="dup").trip_update.CopyFrom(u)
    if case in ("cancel", "undated"):
        u.trip.schedule_relationship = u.trip.CANCELED
    if case == "undated":
        u.trip.start_date = ""
    if case == "label":
        u.vehicle.label = "Lady Swift"
    table = {
        ("400", "example"): Window(900, 1100, "19691231", "BREM1"),
        ("402", "x"): Window(900, 1100, "19691231", "SW"),
    }
    notices = (
        [{"suspended": True, "routes": ["400"], "periods": [[0, None]]}]
        if case == "suspended"
        else []
    )
    evidence = Evidence(table, notices, None if case == "missing" else updates)
    [p] = realtime.positions(data, 1000, table, evidence)["positions"]
    assert p["route"] is None and p["unverified"] and p["boat"] == "reliance"
    if case == "cancel":
        assert evidence.snapshot()["cancellations"] == [
            {"route": "400", "trip": "example", "service": "19691231"}
        ]
    evidence.monitor(1000)
    logs = capsys.readouterr().out
    assert '"block": "SW"' in logs
    assert ('"block": "BREM1"' in logs) == (case not in ("cancel", "suspended"))
    assert ('KitsapExcluded [["19691231", "400", "example"]]' in logs) == (
        case in ("cancel", "suspended")
    )


def test_capture_records_unassigned_and_stop_updates_only_for_ferries(capsys):
    data = feed()
    vehicle(data, "Comandr", "")
    vehicle(data, "bus", "42")
    trip = data.entity.add(id="u").trip_update
    trip.trip.route_id = "405"
    trip.stop_time_update.add(stop_id="969").arrival.time = 1122
    realtime.capture(data, "vehicles", {})
    realtime.capture(data, "trips", {})
    logs = capsys.readouterr().out
    assert "Comandr" in logs and "latitude" in logs and "bus" not in logs
    assert "969" in logs and "1122" in logs


def test_trip_only_cancellation_needs_unique_route():
    updates = feed()
    slot = Window(900, 1100, "19691231", "SW")
    key = ("405", "id")
    u = updates.entity.add(id="named").trip_update
    u.trip.route_id, u.trip.trip_id = key
    u.timestamp = 990
    u.vehicle.id = "Comandr"
    trip = updates.entity.add(id="cancelled").trip_update.trip
    trip.trip_id = "id"
    trip.start_date = slot.service
    trip.schedule_relationship = trip.CANCELED
    evidence = Evidence({key: slot}, [], updates)
    assert evidence.cancellations == [{"route": "405", "trip": "id", "service": slot.service}]
    assert not evidence.confirm(key, "commander", 1000)
    assert not Evidence({key: slot, ("402", "id"): slot}, [], updates).cancellations
