import pytest
from google.transit import gtfs_realtime_pb2 as gt
from wsf_ingest.kitsap import realtime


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
    result = realtime.positions(data, 1000)
    a, b = result["positions"]
    assert a["boat"] == "commander" and a["route"] is None and a["speed_kn"] is None
    assert b["boat"] == "lady-swift" and b["route"] == "400" and b["speed_kn"] == 29.2


@pytest.mark.parametrize("failure", ["vehicles", "alerts"])
def test_independent_publications(monkeypatch, failure):
    def read(url):
        if (url == realtime.ALERTS and failure == "alerts") or url.endswith("/" + failure):
            raise ValueError("test outage")
        return feed()

    published = []
    monkeypatch.setattr(realtime, "read", read)
    monkeypatch.setattr(realtime, "publish", lambda key, *_: published.append(key))
    with pytest.raises(ExceptionGroup):
        realtime.lambda_handler(None, None)
    assert published == (["alerts"] if failure == "vehicles" else ["fleet"])


def vehicle(data, code, route="400", label="", at=990):
    v = data.entity.add(id=str(len(data.entity))).vehicle
    v.vehicle.id, v.vehicle.label = code, label
    v.trip.route_id = route
    v.position.latitude, v.position.longitude = 47.56, -122.62
    v.timestamp = at
    return v


@pytest.mark.parametrize("route", ["400", "403", ""])
def test_reliance_publication(monkeypatch, route):
    data = feed()
    v = vehicle(data, "Relnce", route)
    v.trip.trip_id = "1402020"
    v.position.speed = 15.6
    published = {}
    monkeypatch.setattr(realtime.time, "time", lambda: 1000)
    monkeypatch.setattr(realtime, "read", lambda url: data if url.endswith("/vehicles") else feed())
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
    fixes = realtime.positions(data, 1000)["positions"]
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
    realtime.positions(feed(), 1000)
    assert counts == {"KitsapUnresolvedIdentity": 0, "KitsapLabelRecovery": 0}
