"""API Gateway v2 fixtures exercise the SDK and HTTP adapter together."""

import json
import unittest
from unittest.mock import patch

import httpx
import test_ferries
from gateway import handler


def request(method, params, **headers):
    return handler(
        {
            "version": "2.0",
            "rawPath": "/mcp",
            "rawQueryString": "",
            "requestContext": {"http": {"method": "POST", "path": "/mcp", "sourceIp": "127.0.0.1"}},
            "headers": {
                "host": "api.soundferries.com",
                "origin": "https://soundferries.com",
                "content-type": "application/json",
                "accept": "application/json, text/event-stream",
                "mcp-protocol-version": "2025-11-25",
                **headers,
            },
            "body": json.dumps({"jsonrpc": "2.0", "id": 1, "method": method, "params": params}),
        },
        None,
    )


class GatewayTests(unittest.TestCase):
    def rpc(self, method, params):
        response = request(method, params)
        self.assertEqual(response["statusCode"], 200, response)
        self.assertNotIn("mcp-session-id", response["headers"])
        return json.loads(response["body"])["result"]

    def test_warm_invocations(self):
        self.rpc(
            "initialize",
            {
                "protocolVersion": "2025-11-25",
                "capabilities": {},
                "clientInfo": {"name": "test", "version": "1"},
            },
        )
        tools = self.rpc("tools/list", {})["tools"]
        self.assertEqual(
            {t["name"] for t in tools}, {"list_routes", "get_alerts", "check_crossing"}
        )
        self.assertTrue(all(t["annotations"]["readOnlyHint"] for t in tools))
        fixtures = test_ferries.CrossingTests()
        fixtures.setUp()

        def feeds():
            return httpx.Client(
                base_url="https://example.test/", transport=httpx.MockTransport(fixtures.fetch)
            )

        def call(name, **args):
            return self.rpc("tools/call", {"name": name, "arguments": args})["structuredContent"]

        with patch("ferries.public_feeds", feeds):
            pair = {"origin": "Bainbridge Island", "destination": "Seattle"}
            routes = call("list_routes")
            self.assertEqual(routes["destinations_by_origin"][pair["origin"]], ["Seattle"])
            self.assertEqual(
                call("check_crossing", **pair, service_date="12/28/2026")["service_date"],
                "2026-12-28",
            )
            del fixtures.feeds["/pairs/3-7/2026-12-28.json"]
            self.assertEqual(call("get_alerts", **pair)["items"], [])

    def test_discovery_and_stateless_transport(self):
        event = {"rawPath": "/mcp/server-card", "requestContext": {"http": {"method": "GET"}}}
        card = json.loads(handler(event, None)["body"])
        self.assertEqual(card["remotes"][0]["url"], "https://api.soundferries.com/mcp")
        event["rawPath"] = "/mcp"
        self.assertEqual(handler(event, None)["statusCode"], 405)

    def test_boundaries(self):
        self.assertEqual(
            request("tools/list", {}, origin="https://other.example")["statusCode"], 403
        )
        self.assertEqual(request("tools/list", {"padding": "x" * 17000})["statusCode"], 413)
