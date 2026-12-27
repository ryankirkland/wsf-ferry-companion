from unittest.mock import Mock

import pytest
from wsf_core import WsfApiError, WsfAuthError, WsfBadRequestError
from wsf_ingest.schedule_fetch import fetch_day

DAY = "2026-07-24"


def test_route_reuses_one_fetch_and_archives_only_the_matching_combo(schedule_route_envelope):
    client = Mock()
    client.schedule_route_raw.return_value = schedule_route_envelope
    archive = Mock()
    pairs = [(7, 3), (3, 7)]
    result = fetch_day(client, DAY, pairs, [{"RouteID": 5}], archive, 0)
    client.schedule_route_raw.assert_called_once_with(DAY, 5)
    client.schedule_pair_raw.assert_not_called()
    assert archive.add.call_count == 2
    for call, pair in zip(archive.add.call_args_list, pairs, strict=True):
        body = call.kwargs["body"]
        assert body == {"schedule": result[pair], "pair": list(pair), "date": DAY}
        (combo,) = body["schedule"]["TerminalCombos"]
        assert (combo["DepartingTerminalID"], combo["ArrivingTerminalID"]) == pair
        assert combo in schedule_route_envelope["TerminalCombos"]


@pytest.mark.parametrize("case", ["missing", "ambiguous", "rejected"])
def test_uncertain_route_uses_pair_answer(case, schedule_route_envelope):
    client = Mock()
    second = {
        "missing": {"TerminalCombos": []},
        "ambiguous": schedule_route_envelope,
        "rejected": WsfBadRequestError("route unavailable"),
    }[case]
    client.schedule_route_raw.side_effect = [schedule_route_envelope, second]
    pair = (11, 17) if case == "missing" else (7, 3)
    result = fetch_day(client, DAY, [pair], [{"RouteID": 5}, {"RouteID": 8}], Mock(), 0)
    client.schedule_pair_raw.assert_called_once_with(DAY, *pair)
    assert result[pair] == client.schedule_pair_raw.return_value


@pytest.mark.parametrize("error", [WsfAuthError("auth"), WsfApiError("outage")])
def test_general_outages_do_not_multiply_requests(error):
    client = Mock()
    client.schedule_route_raw.side_effect = error
    with pytest.raises(type(error)):
        fetch_day(client, DAY, [(7, 3)], [{"RouteID": 5}], Mock(), 0)
    client.schedule_pair_raw.assert_not_called()
