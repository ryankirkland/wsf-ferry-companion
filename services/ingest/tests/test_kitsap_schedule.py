from datetime import date
from io import BytesIO
from zipfile import ZipFile

import pytest
from wsf_ingest.kitsap.schedule import STOPS, project


def archive(service="wk"):
    stream = BytesIO()
    with ZipFile(stream, "w") as z:

        def table(name, header, rows):
            z.writestr(name + ".txt", "\ufeff" + header + "\n" + "\n".join(rows))

        table("feed_info", "feed_start_date,feed_end_date", ["20261201,20270103"])
        table(
            "calendar",
            "service_id,start_date,end_date,monday,tuesday,wednesday,thursday,friday,saturday,sunday",
            ["wk,20261201,20270103,1,1,1,1,1,0,0"],
        )
        table(
            "calendar_dates", "service_id,date,exception_type", ["wk,20270101,2", "wk,20270102,1"]
        )
        table("routes", "route_id,route_type", [f"{r},4" for r in STOPS])
        table("stops", "stop_id", ["261", "230", "246", "969"])
        table(
            "trips",
            "trip_id,route_id,service_id,block_id",
            [f"t{r},{r},{service},SW" for r in STOPS],
        )
        table(
            "stop_times",
            "trip_id,stop_id,stop_sequence,departure_time,arrival_time",
            [
                line
                for r, (a, b) in STOPS.items()
                for line in (f"t{r},{b},2,,24:40:00", f"t{r},{a},1,24:05:00,")
            ],
        )
        table(
            "fare_rules",
            "fare_id,route_id,origin_id,destination_id,contains_id",
            [f"{int(r) > 402},{r},,," for r in STOPS],
        )
        table(
            "fare_attributes", "fare_id,currency_type,price", ["True,USD,13.00", "False,USD,2.00"]
        )
    return stream.getvalue()


def test_calendar_exceptions_and_late_tail():
    result = project(archive(), date(2027, 1, 1))
    assert result["days"]["2027-01-01"]["402"][0]["service"] == "20261231"
    assert result["days"]["2027-01-01"]["402"][0]["block"] == "SW"
    assert result["fares"]["400"] == "2.00"
    assert result["fares"]["403"] == "13.00"
    assert [len(day["400"]) for day in result["days"].values()] == [1, 0, 1]
    assert result["days"]["2027-01-01"]["400"][0]["depart"] == 1798790700000


def test_expired():
    with pytest.raises(ValueError, match="current timetable"):
        project(archive(), date(2027, 1, 4))


def test_reject_unknown_service():
    with pytest.raises(ValueError, match="Unknown Fast Ferry service"):
        project(archive("missing"), date(2027, 1, 1))


def test_publish_keeps_last_good_on_failure(aws, monkeypatch):
    import json
    import os
    from datetime import datetime
    from zipfile import BadZipFile

    from wsf_ingest.kitsap import publish

    now = datetime.fromisoformat("2027-01-01T00:00:00-08:00")
    monkeypatch.setattr(publish, "download", lambda *_: archive())
    publish.refresh(now)
    monkeypatch.setattr(publish, "download", lambda *_: b"invalid")
    with pytest.raises(BadZipFile):
        publish.refresh(now)
    obj = aws["s3"].get_object(Bucket=os.environ["DATA_BUCKET"], Key="data/kitsap/schedule.json")
    assert json.loads(obj["Body"].read())["days"]["2027-01-01"]["400"]
