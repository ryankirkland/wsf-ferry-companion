"""Hosted telemetry stays bounded even when callers send personal data."""

import base64
import io
import json
import unittest
from contextlib import redirect_stdout
from datetime import UTC, datetime, timedelta
from pathlib import Path
from unittest.mock import patch

import usage
from test_gateway import request


def event(params, method="tools/call", agent=""):
    return {
        "body": json.dumps({"method": method, "params": params}),
        "requestContext": {
            "http": {"method": "POST", "sourceIp": "192.0.2.18", "userAgent": agent}
        },
        "headers": {"origin": "https://soundferries.com"},
    }


def fields(params, method="tools/call", agent=""):
    return usage.request_fields(
        event(params, method, agent),
        {"statusCode": 200, "body": '{"result":{"structuredContent":{}}}'},
    )


class UsageTests(unittest.TestCase):
    def test_integration_explorer_error(self):
        meta = {
            "io.modelcontextprotocol/clientInfo": {
                "name": "sound-ferries-explorer",
                "version": "1",
            },
            "io.modelcontextprotocol/protocolVersion": "2026-07-28",
            "io.modelcontextprotocol/clientCapabilities": {},
        }
        output = io.StringIO()
        with redirect_stdout(output), patch("usage.network_key", return_value=b"test"):
            response = request(
                "tools/call",
                {
                    "name": "check_crossing",
                    "arguments": {
                        "origin": "secret@private.invalid",
                        "destination": "Seattle",
                        "service_date": "invalid-day",
                    },
                    "_meta": meta,
                },
                **{
                    "mcp-protocol-version": "2026-07-28",
                    "mcp-method": "tools/call",
                    "mcp-name": "check_crossing",
                },
            )
        self.assertTrue(json.loads(response["body"])["result"]["isError"])
        metrics = json.loads(output.getvalue())
        self.assertEqual(metrics["channel"], "Explorer")
        self.assertEqual(metrics["outcome"], "tool_error")
        self.assertNotIn("crossing", metrics)
        for private in ["secret", "invalid-day", "127.0.0.1", "Seattle", "test"]:
            self.assertNotIn(private, output.getvalue())

    def test_installed_client_identities(self):
        for app in ("inspector-cli", "inspector-tui"):
            intro = fields({"clientInfo": {"name": app}}, "initialize", "node")
            self.assertEqual((intro["app"], intro["channel"]), ("Inspector", "Developer"))
        self.assertEqual(fields({}, agent="node")["channel"], "Unknown")
        self.assertEqual(fields({}, agent="codex-mcp-client/0.1")["app"], "Codex")

    def test_labels_and_legacy_handshake(self):
        info = {"name": "Claude Code"}
        self.assertEqual(fields({"clientInfo": info}, "initialize")["app"], "Claude")
        self.assertEqual(fields({})["channel"], "Unknown")
        self.assertEqual(
            fields({"_meta": {"io.modelcontextprotocol/clientInfo": {"name": "codex_cli_rs"}}})[
                "app"
            ],
            "Codex",
        )
        self.assertEqual(fields({}, agent="Cursor/2.0")["channel"], "Agent client")
        self.assertEqual(fields({}, agent="mcp-inspector-cli/2.0")["channel"], "Developer")
        self.assertEqual(fields({}, agent="claude-malicious")["channel"], "Unknown")
        self.assertEqual(
            fields({"name": "do not log", "arguments": {"prompt": "private"}})["tool"], "unknown"
        )

    def test_crossing_normalized_and_bounded(self):
        args = {"origin": " bainbridge ", "destination": "seattle"}
        for tool in ["get_alerts", "check_crossing"]:
            result = fields({"name": tool, "arguments": args})
            self.assertEqual(result["crossing"], "Bainbridge Island to Seattle")
        self.assertNotIn(
            "crossing", fields({"name": "get_alerts", "arguments": dict(args, origin="private")})
        )
        fixture = Path(__file__).resolve().parents[2] / "web/public/dev-fixtures/pairs-index.json"
        self.assertEqual(
            set(usage.TERMINALS.values()),
            {t["name"] for t in json.loads(fixture.read_text())["terminals"]},
        )

    def test_offline_country_and_weekly_groups(self):
        now = datetime(2026, 12, 31, tzinfo=UTC)
        with patch("usage.network_key", return_value=b"dummy"):

            def token(ip, when=now):
                return usage.network_fields(ip, when)["networkToken"]

            self.assertEqual(usage.network_fields("8.8.8.8", now)["countryCode"], "US")
            self.assertEqual(token("192.0.2.1"), token("192.0.2.250"))
            self.assertEqual(token("2001:db8:1::1"), token("2001:db8:1:2::3"))
            self.assertNotEqual(token("192.0.2.1"), token("192.0.2.1", now + timedelta(days=7)))
            self.assertNotEqual(token("192.0.2.1"), token("192.0.3.1"))

    def test_enrichment_failure_and_invalid_json(self):
        req = event({"name": "list_routes"})
        req["isBase64Encoded"] = True
        req["body"] = base64.b64encode(req["body"].encode()).decode()
        with (
            patch("usage.network_key", side_effect=RuntimeError("private")),
            patch("usage.countries", side_effect=RuntimeError("private")),
            redirect_stdout(io.StringIO()) as out,
        ):
            usage.record(req, {"statusCode": 403}, 5)
            req["body"] = "!"
            usage.record(req, {}, 7)
        item, other = map(json.loads, out.getvalue().splitlines())
        self.assertTrue(item["geoMissing"] and item["keyMissing"])
        self.assertEqual(item["outcome"], "protocol_error")
        self.assertEqual(other, {"eventType": "mcp_unclassified"})
        self.assertNotIn("private", out.getvalue())
