"""Stateless Streamable HTTP for API Gateway payload v2."""

import json
import logging
import time

from ferries import server
from mangum import Mangum
from mcp.server.transport_security import TransportSecuritySettings
from usage import record

# Keep routine request paths and tool validation errors out of the logs.
logging.getLogger("httpx").setLevel(logging.WARNING)
logging.getLogger("mcp").setLevel(logging.ERROR)
logging.getLogger("mangum").setLevel(logging.WARNING)

SECURITY = TransportSecuritySettings(
    allowed_hosts=["api.soundferries.com"],
    allowed_origins=["https://soundferries.com", "https://www.soundferries.com"],
)


def handler(event, context):
    started = time.monotonic()
    response = dispatch(event, context)
    record(event, response, round((time.monotonic() - started) * 1000))
    return response


def dispatch(event, context):
    if event["rawPath"] == "/mcp/server-card":
        return {
            "statusCode": 200,
            "headers": {
                "content-type": "application/mcp-server-card+json",
                "cache-control": "public, max-age=3600",
            },
            "body": json.dumps(
                {
                    "$schema": "https://static.modelcontextprotocol.io/schemas/v1/server-card.schema.json",
                    "name": "com.soundferries/wsf",
                    "title": "Sound Ferries",
                    "description": "Washington State Ferries routes, schedules and alerts.",
                    "version": "1.0.0",
                    "remotes": [
                        {"type": "streamable-http", "url": "https://api.soundferries.com/mcp"}
                    ],
                }
            ),
        }
    if event["requestContext"]["http"]["method"] != "POST":
        # No persistent stream or session to open or delete.
        return {"statusCode": 405, "headers": {"allow": "POST"}, "body": "Use MCP over POST."}

    # One Lambda invocation owns one lifespan. The SDK's session manager cannot
    # restart after shutdown, even for a stateless transport on a warm worker.
    app = server.streamable_http_app(
        stateless_http=True,
        json_response=True,
        max_request_body_size=16_384,
        transport_security=SECURITY,
    )
    return Mangum(app, lifespan="on")(event, context)
