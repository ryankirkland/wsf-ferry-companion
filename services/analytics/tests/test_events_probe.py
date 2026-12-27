import json
from unittest.mock import Mock

import pytest
import urllib3
from wsf_analytics import events_probe


@pytest.mark.parametrize("status", [204, 200, 301, 400, 502, None])
def test_only_the_public_collectors_acknowledgement_is_healthy(status, monkeypatch, capsys):
    monkeypatch.setenv("SITE_DOMAIN", "site.example")
    request = Mock(return_value=Mock(status=status))
    if status is None:
        request.side_effect = urllib3.exceptions.HTTPError("timeout")
    monkeypatch.setattr(events_probe._http, "request", request)
    events_probe.lambda_handler({}, None)
    assert request.call_args.args == ("POST", "https://site.example/v1/events")
    assert not request.call_args.kwargs["redirect"]
    assert json.loads(request.call_args.kwargs["body"]) == {"type": "probe", "path": "/"}
    metric = json.loads(capsys.readouterr().out.splitlines()[-1])
    assert metric["EventsProbeSucceeded"] == int(status == 204)
