import gzip
import json

import pytest
from wsf_core import WsfApiError, WsfAuthError
from wsf_ingest import poller

DATA_BUCKET = "wsf-test-data"
RAW_BUCKET = "wsf-test-raw"


class FakeWsf:
    def __init__(self, results):
        # results: list of callables or row-lists, one per expected poll
        self._results = list(results)
        self.calls = 0
        self.timeouts = []

    def vessel_locations_raw(self, *, timeout_s=None):
        self.timeouts.append(timeout_s)
        self.calls += 1
        result = self._results.pop(0)
        if isinstance(result, Exception):
            raise result
        return result


@pytest.fixture
def fast_loop(monkeypatch):
    monkeypatch.setenv("POLL_ITERATIONS", "2")
    monkeypatch.setenv("POLL_SPACING_S", "0")


def _run(monkeypatch, aws, fake):
    monkeypatch.setattr(poller, "_client", fake)
    monkeypatch.setattr(poller, "_writer", None)  # rebuilt against the moto table
    return poller.lambda_handler({}, None)


def test_happy_two_polls(aws, fast_loop, monkeypatch, vessellocations_rows):
    fake = FakeWsf([vessellocations_rows, vessellocations_rows])
    counts = _run(monkeypatch, aws, fake)

    assert counts["PollSuccess"] == 2

    snap = json.loads(
        aws["s3"].get_object(Bucket=DATA_BUCKET, Key="data/fleet.json")["Body"].read()
    )
    assert snap["v"] == 1 and len(snap["vessels"]) == 21

    archive_keys = [o["Key"] for o in aws["s3"].list_objects_v2(Bucket=RAW_BUCKET)["Contents"]]
    assert len(archive_keys) == 1  # one batched object per invocation
    body = gzip.decompress(
        aws["s3"].get_object(Bucket=RAW_BUCKET, Key=archive_keys[0])["Body"].read()
    )
    assert len(body.decode().strip().split("\n")) == 2  # both polls preserved

    meta = aws["table"].get_item(Key={"PK": "META", "SK": "POLLER#vessellocations"})["Item"]
    assert meta["polls_ok"] == 2


def test_auth_failure_aborts_loop(aws, fast_loop, monkeypatch, vessellocations_rows):
    fake = FakeWsf([WsfAuthError("register please", status=400), vessellocations_rows])
    counts = _run(monkeypatch, aws, fake)
    assert counts["AuthFailure"] == 1
    assert counts["PollSuccess"] == 0
    assert fake.calls == 1  # remaining iteration abandoned


def test_empty_fleet_keeps_last_good_snapshot(aws, fast_loop, monkeypatch, vessellocations_rows):
    fake = FakeWsf([vessellocations_rows, []])
    counts = _run(monkeypatch, aws, fake)
    assert counts["PollSuccess"] == 1
    assert counts["EmptyFleet"] == 1
    snap = json.loads(
        aws["s3"].get_object(Bucket=DATA_BUCKET, Key="data/fleet.json")["Body"].read()
    )
    assert len(snap["vessels"]) == 21  # the empty poll did not clobber it


def test_transport_failure_counts_without_raising(
    aws, fast_loop, monkeypatch, vessellocations_rows
):
    fake = FakeWsf([WsfApiError("boom", status=503), vessellocations_rows])
    counts = _run(monkeypatch, aws, fake)
    assert counts["PollFailure"] == 1
    assert counts["PollSuccess"] == 1


def test_deadline_preserves_archive_and_heartbeat(
    aws, fast_loop, monkeypatch, vessellocations_rows, capsys
):
    from unittest.mock import Mock

    fake = FakeWsf([vessellocations_rows, vessellocations_rows])
    monkeypatch.setattr(poller, "_client", fake)
    monkeypatch.setattr(poller, "_writer", None)
    context = Mock()
    context.get_remaining_time_in_millis.side_effect = [9500, 2500]
    counts = poller.lambda_handler({}, context)
    assert counts["SkippedPoll"] == 1
    assert counts["PollSuccess"] == 1
    assert fake.timeouts == [6.5]
    assert aws["s3"].list_objects_v2(Bucket=RAW_BUCKET)["KeyCount"] == 1
    metrics = json.loads(capsys.readouterr().out.strip().splitlines()[-1])
    assert metrics["PollSuccess"] == 1 and metrics["EmptyFleet"] == 0
    assert "AuthFailure" not in metrics and "PollFailure" not in metrics


def test_auth_error_on_retry_stops_the_minute(aws, monkeypatch):
    fake = FakeWsf([WsfApiError("disconnected"), WsfAuthError("auth")])
    monkeypatch.setenv("POLL_SPACING_S", "15")
    monkeypatch.setattr(poller.time, "sleep", lambda _: None)
    counts = _run(monkeypatch, aws, fake)
    assert fake.calls == 2
    assert counts["AuthFailure"] == 1
    assert counts["PollFailure"] == 0


def test_delayed_start_never_sleeps_through_the_archive(aws, monkeypatch, vessellocations_rows):
    from unittest.mock import Mock

    fake = FakeWsf([vessellocations_rows])
    monkeypatch.setattr(poller, "_client", fake)
    monkeypatch.setattr(poller, "_writer", None)
    monkeypatch.setenv("POLL_ITERATIONS", "2")
    monkeypatch.setenv("POLL_SPACING_S", "15")
    sleep = Mock(side_effect=AssertionError("would exhaust the invocation"))
    monkeypatch.setattr(poller.time, "sleep", sleep)
    context = Mock()
    context.get_remaining_time_in_millis.return_value = 14000
    counts = poller.lambda_handler({}, context)
    assert counts["SkippedPoll"] == 1
    assert aws["s3"].list_objects_v2(Bucket=RAW_BUCKET)["KeyCount"] == 1
