"""Exercise discovery and error classification through the actual HTTP adapter."""

import io
import json
import unittest
from contextlib import redirect_stdout
from unittest.mock import patch

import httpx
import test_ferries
from ferries import ERROR_KEY
from test_gateway import request

PAIR = {"origin": "Bremerton", "destination": "Seattle"}


class GuidanceTests(unittest.TestCase):
    def setUp(self):
        fixture = test_ferries.CrossingTests()
        fixture.setUp()
        self.feeds = fixture.feeds
        fixture.pair.update(dep_name="Bremerton", slug="bremerton-seattle")

        def feeds():
            return httpx.Client(
                base_url="https://example.test/", transport=httpx.MockTransport(fixture.fetch)
            )

        self.enterContext(patch("ferries.public_feeds", feeds))
        self.enterContext(patch("usage.network_key", return_value=b"test"))

    def call(self, name, args, code=None):
        with redirect_stdout(io.StringIO()) as log:
            response = request("tools/call", {"name": name, "arguments": args})
        result = json.loads(response["body"])["result"]
        fields = json.loads(log.getvalue())
        self.assertNotIn("private", log.getvalue() + response["body"])
        self.assertEqual(fields.get("errorCode"), code)
        self.assertEqual(result.get("_meta", {}).get(ERROR_KEY), code)
        self.assertEqual(result["isError"], code is not None)
        if code:
            return result["content"][0]["text"]
        return result["structuredContent"]

    def test_discovery_examples_work_without_guessing(self):
        init = request(
            "initialize",
            {
                "protocolVersion": "2025-11-25",
                "capabilities": {},
                "clientInfo": {"name": "test", "version": "1"},
            },
        )
        self.assertIn("list_routes", json.loads(init["body"])["result"]["instructions"])
        tools = json.loads(request("tools/list", {})["body"])["result"]["tools"]
        for item in tools:
            schema = item["inputSchema"]
            example = schema["examples"][0]
            self.assertFalse(schema["additionalProperties"])
            self.assertEqual(example, {} if item["name"] == "list_routes" else PAIR)
            for key in example:
                self.assertIn(example[key], schema["properties"][key]["examples"])
            with patch("ferries.parse_service_date", return_value=test_ferries.DAY):
                self.call(item["name"], example)

    def test_correctable_requests(self):
        for args in ({}, {"from": "private"}, dict(PAIR, origin=" "), dict(PAIR, destination=77)):
            self.assertIn("Bremerton", self.call("get_alerts", args, "invalid_arguments"))
        for day in ("private", 123):
            msg = self.call("check_crossing", dict(PAIR, service_date=day), "invalid_arguments")
            self.assertIn("service_date", msg)
        outside = self.call(
            "check_crossing", dict(PAIR, service_date="2000-01-01"), "date_out_of_range"
        )
        self.assertIn("historical", outside)
        self.assertIn("list_routes", self.call("private", {}, "unknown_tool"))
        hint = self.call("get_alerts", dict(PAIR, destination="private"), "unsupported_crossing")
        self.assertIn("Direct destinations from this origin: Seattle", hint)
        self.call("get_alerts", PAIR)

    def test_feed_and_internal_failures_are_distinct(self):
        with patch("ferries.public_feeds", side_effect=RuntimeError("private")):
            self.call("list_routes", {}, "internal_error")
        del self.feeds["/alerts.json"]
        self.assertEqual(self.call("get_alerts", PAIR)["coverage"], "unavailable")
        self.feeds["/pairs/index.json"] = {"invalid": "private"}
        self.call("list_routes", {}, "upstream_data")
        del self.feeds["/pairs/index.json"]
        self.call("get_alerts", PAIR, "upstream_data")
