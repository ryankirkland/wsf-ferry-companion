from pathlib import Path
from types import SimpleNamespace

from wsf_ingest.kitsap import quality
from wsf_ingest.kitsap.assignments import Window


def test_match_map_courses():
    source = Path(__file__).resolve().parents[3] / "web/src/app/crossing/fastTracks.json"
    assert source.read_bytes() == Path(quality.__file__).with_name("courses.json").read_bytes()


def test_switch_and_stationary_origins_are_withheld():
    key = ("400", "1686020")
    slot = Window(0, 1800, "20261229", "BREM1")
    evidence = SimpleNamespace(
        timetable={key: slot}, confirmed={key}, accepted={"reliance": key, "lady-swift": key}
    )
    moving = dict(
        lat=47.566299,
        lon=-122.516495,
        bearing=75,
        speed_kn=22.6,
        boat="reliance",
        route="400",
        at=660,
    )
    first = {"positions": [moving]}
    quality.assess(first, evidence, 660, {})
    assert moving["route"] == "400" and first["assignments"]
    other = dict(moving, boat="lady-swift", at=720)
    quality.assess({"positions": [other]}, evidence, 720, first["assignments"])
    assert other["route"] is None and not evidence.confirmed
    assert other["inferredRoute"] == "400"
    idle = dict(moving, lat=47.5617, lon=-122.623, speed_kn=0, at=720)
    assert quality.rejection(idle, slot) == "still-at-origin"
    assert quality.rejection(dict(moving, bearing=255), slot) == "opposite"
    assert quality.rejection(dict(moving, at=3), slot) == "unreachable"
    assert quality.rejection(dict(moving, lat=47.7), slot) == "off-course"
    quality.assess({"positions": [moving]}, evidence, 660, None)
    assert moving["route"] is None


def test_inference_is_for_fresh_unambiguous_travel_only():
    fix = dict(lat=47.566299, lon=-122.516495, bearing=255, speed_kn=22.6, at=100)
    assert quality.infer(fix, 100) == "403"
    assert quality.infer(dict(fix, bearing=75), 100) == "400"
    assert quality.infer(dict(fix, lat=47.53418, lon=-122.46745, bearing=40), 100) == "402"
    assert quality.infer(fix, 251) is None
    for patch in [
        dict(speed_kn=0),
        dict(bearing=None),
        dict(bearing=10),
        dict(lat=47.61, lon=-122.3936, bearing=279),
        dict(lat=47.5786, lon=-122.4522, bearing=232),
    ]:
        assert quality.infer(fix | patch, 100) is None


def test_failed_previous_read_cannot_reset_a_moving_claim():
    key = ("400", "1686020")
    slot = Window(0, 1800, "20261229", "BREM1")
    evidence = SimpleNamespace(
        timetable={key: slot}, confirmed={key}, accepted={"reliance": key, "lady-swift": key}
    )
    fix = dict(
        lat=47.566299,
        lon=-122.516495,
        bearing=75,
        speed_kn=22.6,
        boat="reliance",
        route="400",
        at=660,
    )
    first = {"positions": [fix]}
    quality.assess(first, evidence, 660, {})
    assert first["assignments"]
    outage = {"positions": []}
    quality.assess(outage, evidence, 720, None)
    other = dict(fix, boat="lady-swift", at=780)
    quality.assess({"positions": [other]}, evidence, 780, outage["assignments"])
    assert other["route"] is None and not evidence.confirmed
