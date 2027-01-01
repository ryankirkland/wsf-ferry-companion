"""Hosted MCP telemetry. Never copy free-form values into CloudWatch."""

import base64
import gzip
import hashlib
import hmac
import ipaddress
import json
import os
import re
from datetime import UTC, datetime
from functools import cache
from pathlib import Path

from ferries import ERROR_KEY, EXAMPLES, Failure, terminal

TOOLS = frozenset(EXAMPLES)
TERMINALS = {
    terminal(name): name
    for name in (
        "Anacortes",
        "Bainbridge Island",
        "Bremerton",
        "Clinton",
        "Seattle",
        "Edmonds",
        "Fauntleroy",
        "Friday Harbor",
        "Coupeville",
        "Kingston",
        "Lopez Island",
        "Mukilteo",
        "Orcas Island",
        "Point Defiance",
        "Port Townsend",
        "Shaw Island",
        "Southworth",
        "Tahlequah",
        "Vashon Island",
    )
}
CLIENTS = {
    "Codex": ("codex", "codex-cli", "codex_cli_rs", "codex-mcp-client", "codex-desktop"),
    "ChatGPT": ("chatgpt", "openai-mcp", "chatgpt-user", "openai-chatgpt"),
    "Claude": ("claude", "claude-ai", "claude-code", "claude-desktop", "claude-user", "claude.ai"),
    "Cursor": ("cursor", "cursor-vscode"),
    "VS Code": ("visual-studio-code", "vscode", "github-copilot"),
    "Gemini": ("gemini", "gemini-cli", "gemini-cli-mcp-client"),
    "Windsurf": ("windsurf",),
    "Inspector": (
        "mcp-inspector",
        "mcp-inspector-cli",
        "inspector",
        "inspector-cli",
        "inspector-tui",
        "@modelcontextprotocol/inspector",
    ),
}


def obj(value):
    return value if isinstance(value, dict) else {}


def client(event, params, method):
    meta = obj(params.get("_meta"))
    info = (
        params.get("clientInfo")
        if method == "initialize"
        else meta.get("io.modelcontextprotocol/clientInfo")
    )
    name = str(obj(info).get("name", "")).lower().replace(" ", "-")
    headers = event.get("headers", {})
    if name == "sound-ferries-explorer" and headers.get("origin") in (
        "https://soundferries.com",
        "https://www.soundferries.com",
    ):
        return "Explorer", "Website", "metadata"
    ua = event["requestContext"]["http"].get("userAgent") or headers.get("user-agent", "")
    for hint, via in ((name, "metadata"), (ua.lower(), "user-agent")):
        for label, aliases in CLIENTS.items():
            if any(re.match(rf"^{re.escape(a)}(?:[/ (]|$)", hint) for a in aliases):
                return "Developer" if label == "Inspector" else "Agent client", label, via
    return "Unknown", "Unknown", "none"


def request_fields(event, response):
    payload = event.get("body") or ""
    if len(payload) > 24576:
        return {"operation": "oversize"}
    if event.get("isBase64Encoded"):
        payload = base64.b64decode(payload)
    rpc = obj(json.loads(payload))
    params = obj(rpc.get("params"))
    method = rpc.get("method")
    if method not in ("tools/call", "tools/list", "initialize"):
        return {"operation": "other"}
    channel, app, via = client(event, params, method)
    fields = {"operation": method, "channel": channel, "app": app, "attribution": via}
    if method != "tools/call":
        return fields
    name = params.get("name")
    tool = name if isinstance(name, str) and name in TOOLS else "unknown"
    args = obj(params.get("arguments"))
    result = (
        obj(obj(json.loads(response["body"])).get("result"))
        if response["statusCode"] == 200
        else {}
    )
    outcome = "protocol_error"
    if result.get("isError"):
        outcome = "tool_error"
        code = obj(result.get("_meta")).get(ERROR_KEY)
        fields["errorCode"] = code if isinstance(code, str) and code in Failure else "unclassified"
    elif result.get("structuredContent") is not None:
        outcome = "ok"
    fields.update(tool=tool, outcome=outcome)
    if tool == "list_routes":
        fields["intent"] = "Browse routes and dates"
    if tool in ("get_alerts", "check_crossing"):
        fields["intent"] = "Current alerts"
        if tool == "check_crossing":
            fields["intent"] = (
                "Schedule for supplied date"
                if args.get("service_date") is not None
                else "Default schedule"
            )
        if outcome == "ok":
            dep, arr = (
                TERMINALS.get(terminal(str(args.get(k)))) for k in ("origin", "destination")
            )
            if dep and arr:
                fields["crossing"] = f"{dep} to {arr}"
    return fields


@cache
def countries():
    import maxminddb

    with gzip.open(Path(__file__).with_name("country.mmdb.gz"), "rb") as stream:
        return maxminddb.open_database(stream, mode=maxminddb.MODE_FD)


@cache
def network_key():
    # The AWS Python runtime includes boto3. Never block a lookup on SDK retries.
    parameter = os.environ["NETWORK_KEY"]
    import boto3
    from botocore.config import Config

    config = Config(connect_timeout=0.4, read_timeout=0.6, retries={"max_attempts": 0})
    ssm = boto3.client("ssm", config=config)
    return ssm.get_parameter(Name=parameter, WithDecryption=True)["Parameter"]["Value"].encode()


def network_fields(ip, now):
    address = ipaddress.ip_address(ip)
    subnet = ipaddress.ip_network((address, 24 if address.version == 4 else 48), strict=False)
    week = now.strftime("%G-W%V")
    fields = {"weekUtc": week, "countryCode": "unknown"}
    try:
        country = obj(countries().get(str(address))).get("country")
        code = obj(country).get("iso_code", "")
        if re.fullmatch("[A-Z]{2}", code):
            fields["countryCode"] = code
    except Exception:
        fields["geoMissing"] = True
    try:
        value = f"{week}|{subnet}".encode()
        fields["networkToken"] = hmac.new(network_key(), value, hashlib.sha256).hexdigest()[:24]
    except Exception:
        fields["keyMissing"] = True
    return fields


def record(event, response, elapsed_ms):
    try:
        http = event["requestContext"]["http"]
        if http["method"] == "POST":
            fields = request_fields(event, response)
        else:
            fields = {"operation": "card" if event["rawPath"] == "/mcp/server-card" else "other"}
        if fields["operation"] in ("initialize", "tools/call") and http.get("sourceIp"):
            fields.update(network_fields(http["sourceIp"], datetime.now(UTC)))
        print(json.dumps({"eventType": "mcp_usage", "elapsedMs": elapsed_ms, **fields}))
    except Exception:
        # Malformed JSON, metadata or an unavailable enrichment must never
        # change an MCP response or send raw exceptions into analytics.
        print('{"eventType":"mcp_unclassified"}')
