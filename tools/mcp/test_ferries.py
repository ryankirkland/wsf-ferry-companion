# /// script
# requires-python = ">=3.12"
# dependencies = ["mcp==2.4.1", "httpx>=0.28,<1"]
# ///
"""Offline contract checks. Run from the repository root with Python 3.12+ and mcp."""

import unittest
from datetime import date
from unittest.mock import patch

import httpx
from ferries import Index, lookup, parse_service_date, server
from mcp import Client
from mcp.server.mcpserver.exceptions import ToolError

DAY = date(2026, 12, 28)


class ServiceDateTests(unittest.IsolatedAsyncioTestCase):
    async def test_date_errors_reach_client(self):
        index = Index.model_validate(
            {
                "v": 1,
                "generated_at": "2026-12-31T12:00Z",
                "pairs": [],
                "horizon": {"from": "2026-12-31", "to": "2027-01-13"},
            }
        )
        async with Client(server) as client:
            for value, reason in [
                ("12/30/2026", "historical schedules"),
                ("2027-01-14", "far ahead"),
                ("12/32/2026", "month first"),
            ]:
                with self.subTest(value=value), patch("ferries.read", return_value=index):
                    result = await client.call_tool(
                        "check_crossing",
                        {
                            "origin": "Bremerton",
                            "destination": "Seattle",
                            "service_date": value,
                        },
                    )
                    self.assertTrue(result.is_error)
                    self.assertIn(reason, result.content[0].text)
                    if value != "12/32/2026":
                        self.assertIn("2026-12-31 through 2027-01-13", result.content[0].text)

    def test_bremerton_date_formats(self):
        for value in ("12/31/2026", "2026-12-31"):
            self.assertEqual(parse_service_date(value), date(2026, 12, 31))

    def test_month_first(self):
        self.assertEqual(parse_service_date(" 1/2/2027 "), date(2027, 1, 2))

    def test_bad_dates_offer_examples(self):
        for value in ("02/29/2026", "2026-02-30", "31/12/2026", "12/31/26", "tomorrow", ""):
            with (
                self.subTest(value=value),
                self.assertRaisesRegex(ToolError, r"\d{4}-\d{2}-\d{2} or \d{2}/\d{2}/\d{4}"),
            ):
                parse_service_date(value)


class CrossingTests(unittest.TestCase):
    def setUp(self):
        self.pair = dict(
            dep=3,
            arr=7,
            dep_name="Bainbridge Island",
            arr_name="Seattle",
            route_id=5,
            slug="bainbridge-island-seattle",
        )
        self.schedule = dict(
            pair={"dep": 3, "arr": 7},
            service_date=str(DAY),
            adjustments=[],
            sailings=[
                dict(
                    depart="2026-12-29T08:30:00Z",
                    after_midnight=True,
                    vessel=None,
                    notes=["Foot passengers only"],
                )
            ],
        )
        self.feeds = {
            "/pairs/index.json": {
                "pairs": [self.pair],
                "horizon": {"from": str(DAY), "to": str(DAY)},
            },
            "/pairs/3-7/2026-12-28.json": self.schedule,
            "/alerts.json": {"alerts": []},
        }

    def fetch(self, request):
        data = self.feeds.get(request.url.path)
        if data is None:
            raise httpx.ReadTimeout("offline")
        return httpx.Response(200, json=dict(v=1, generated_at="2026-12-28T12:00Z", **data))

    def cross(self, dest="Seattle", day=DAY):
        with httpx.Client(
            base_url="https://example.test/", transport=httpx.MockTransport(self.fetch)
        ) as client:
            return lookup(client, " bainbridge ", dest, day)

    def test_service_day_and_notices(self):
        self.feeds["/alerts.json"]["alerts"] = [
            dict(title=title, text=None, published=None, all_routes=system, route_ids=ids)
            for title, system, ids in [
                ("all", True, []),
                ("other", False, [3]),
                ("route", False, [5]),
            ]
        ]
        result = self.cross()
        self.assertEqual(
            result.scheduled_departures[0].depart.isoformat(), "2026-12-29T00:30:00-08:00"
        )
        self.assertEqual([a.title for a in result.current_bulletins.items], ["all", "route"])
        self.pair["route_id"] = None
        notices = self.cross().current_bulletins
        self.assertEqual(notices.coverage, "systemwide_only")
        self.assertEqual([a.title for a in notices.items], ["all"])

    def test_overnight_cancel_keeps_destination_uncertainty(self):
        adj = dict(type="cancel", time_local="00:30", terminal_id=3, tidal=True, matched=False)
        self.schedule["adjustments"] = [adj]
        self.assertEqual(
            self.cross().scheduled_departures[0].schedule_status, "possible_cancellation"
        )
        adj["matched"] = True
        self.assertEqual(self.cross().scheduled_departures[0].schedule_status, "cancelled")
        adj["time_local"] = "00:40"
        self.assertEqual(self.cross().scheduled_departures[0].schedule_status, "scheduled")

    def test_empty_vs_missing(self):
        self.assertEqual(self.cross().current_bulletins.items, [])
        for value in [None, {"alerts": [{"invalid": True}]}]:
            self.feeds["/alerts.json"] = value
            notices = self.cross().current_bulletins
            self.assertIsNone(notices.items)
            self.assertEqual(notices.coverage, "unavailable")

    def test_bad_queries_and_mismatched_file(self):
        with self.assertRaisesRegex(ToolError, "No direct"):
            self.cross("Edmonds")
        with self.assertRaisesRegex(ToolError, "service date"):
            self.cross(day=date(2027, 1, 1))
        self.schedule["pair"] = {"dep": 7, "arr": 3}
        with self.assertRaisesRegex(ToolError, "does not match"):
            self.cross()


if __name__ == "__main__":
    unittest.main()
