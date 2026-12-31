"""Rider feedback, private inbox delivery and owner-only replies."""

import hashlib
import json
import os
import re
import secrets
import time
from email import policy
from email.parser import BytesParser

import boto3
from botocore.exceptions import ClientError

TOPICS = {"Schedule or fare", "Bug", "Suggestion", "Account or alerts", "Other"}
ADDRESS = re.compile(r"[A-Za-z0-9_+%.-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+")
SENDER = "hello@soundferries.com"


def _valid(address):
    return len(address) <= 254 and ADDRESS.fullmatch(address)


def _quota(table, key, limit):
    hour = int(time.time()) // 3600
    scope = "INBOUND" if key == "INBOUND" else "SUPPORT"
    try:
        table.update_item(
            Key={"PK": f"{scope}#{hour}", "SK": key},
            UpdateExpression="SET expires_at = :ttl ADD attempts :one",
            ConditionExpression="attribute_not_exists(attempts) OR attempts < :limit",
            ExpressionAttributeValues={":ttl": (hour + 2) * 3600, ":one": 1, ":limit": limit},
        )
    except ClientError as exc:
        if exc.response["Error"]["Code"] == "ConditionalCheckFailedException":
            return False
        raise
    return True


def _send(destination, subject, text):
    boto3.client("sesv2").send_email(
        FromEmailAddress=f"Sound Ferries <{SENDER}>",
        Destination={"ToAddresses": [destination]},
        Content={"Simple": {"Subject": {"Data": subject}, "Body": {"Text": {"Data": text}}}},
    )


def _forward(table, topic, message, sender):
    instructions = "No reply address supplied."
    if sender:
        ticket = secrets.token_hex(16)
        table.put_item(
            Item={
                "PK": f"REPLY#{ticket}",
                "SK": "TO",
                "recipient": sender,
                "expires_at": int(time.time()) + 30 * 86400,
            }
        )
        instructions = (
            f"Unverified contact: {sender}\nReply as {SENDER} within 30 days:\n"
            f"{os.environ['SITE_ORIGIN']}/account/?reply={ticket}"
        )
    _send(
        os.environ["SUPPORT_INBOX"],
        f"Sound Ferries | {topic}",
        f"{instructions}\nDo not reply directly to this notification.\n\n"
        f"--- Rider message ---\n{message}",
    )


def handle(event, table, respond):
    raw = event.get("body") or "{}"
    if len(raw) > 16000 or event.get("isBase64Encoded"):
        return respond(400, {"error": "Invalid request"})
    try:
        body = json.loads(raw)
    except ValueError:
        body = None
    if not isinstance(body, dict) or not all(isinstance(v, str) for v in body.values()):
        return respond(400, {"error": "Invalid request"})
    message = body.get("message", "").strip()
    if not 1 <= len(message) <= 3000 or "\x00" in message:
        return respond(400, {"error": "Enter a message up to 3,000 characters."})
    if event["routeKey"] == "POST /v1/support/reply":
        claims = event["requestContext"]["authorizer"]["jwt"]["claims"]
        if (
            claims.get("token_use") != "id"
            or str(claims.get("email_verified")).lower() != "true"
            or claims.get("email", "").lower() != os.environ["SUPPORT_INBOX"].lower()
        ):
            return respond(403, {"error": "Sign in with the support account."})
        ticket = body.get("ticket", "")
        if not re.fullmatch("[a-f0-9]{32}", ticket):
            return respond(400, {"error": "Invalid reply link."})
        item = table.get_item(Key={"PK": f"REPLY#{ticket}", "SK": "TO"}, ConsistentRead=True).get(
            "Item", {}
        )
        if item.get("expires_at", 0) <= time.time():
            return respond(410, {"error": "Reply link expired."})
        if item["recipient"] != body.get("recipient"):
            return respond(400, {"error": "Check the contact address in the notification."})
        if not _quota(table, "REPLIES", 30):
            return respond(429)
        _send(item["recipient"], "Your message to Sound Ferries", message)
        return respond(200)

    sender = body.get("email", "").strip()
    page = body.get("page", "/")
    topic = body.get("topic")
    if (
        topic not in TOPICS
        or (sender and not _valid(sender))
        or not re.fullmatch(r"/[a-z0-9/-]{0,150}", page)
        or "//" in page
    ):
        return respond(400, {"error": "Check your email address and topic."})
    if body.get("website"):
        return respond(202)
    ip = event["requestContext"]["http"]["sourceIp"]
    key = hashlib.sha256(ip.encode()).hexdigest()
    if not _quota(table, key, 5) or not _quota(table, "ALL", 60):
        return respond(429, {"error": "Too many messages. Please try again in an hour."})
    _forward(table, topic, f"Page: {page}\n\n{message}", sender)
    return respond(202)


def receive(event, context):
    """SES stores mail before invoking us. Never relay HTML, headers or attachments."""
    for record in event["Records"]:
        ses = record["ses"]
        receipt = ses["receipt"]
        if any(receipt[k]["status"] != "PASS" for k in ("spamVerdict", "virusVerdict")):
            continue
        source = ses["mail"]["source"].lower()
        if not source or source in (SENDER, "alerts@soundferries.com"):
            continue
        obj = boto3.client("s3").get_object(
            Bucket=os.environ["MAIL_BUCKET"], Key=ses["mail"]["messageId"]
        )
        raw = obj["Body"].read(2_000_000)
        mail = BytesParser(policy=policy.default).parsebytes(raw)
        if mail.get("Auto-Submitted", "no").lower() != "no":
            continue
        part = mail.get_body(preferencelist=("plain",))
        text = (part.get_payload(decode=True) or b"").decode("utf-8", "replace") if part else ""
        if not text.strip():
            text = "[No plain text. Ask the sender to resend as text.]"
        sender = mail.get("Reply-To") or mail.get("From")
        address = sender.addresses[0].addr_spec if sender and sender.addresses else source
        if not _valid(address) or address.lower() in (SENDER, "alerts@soundferries.com"):
            address = ""
        table = boto3.resource("dynamodb").Table(os.environ["TABLE_NAME"])
        if not _quota(table, "INBOUND", 60):
            # Signal the inbox alarm. Only log the S3 key for recovery.
            raise RuntimeError("Inbound quota exceeded, retained key " + ses["mail"]["messageId"])
        _forward(table, "Incoming email", f"{mail.get('Subject', '')}\n\n{text[:20000]}", address)
