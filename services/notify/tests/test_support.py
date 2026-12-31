import json
import time
from unittest.mock import Mock

import pytest
from conftest import jwt_event
from wsf_notify import api, support


@pytest.fixture
def inbox(monkeypatch):
    monkeypatch.setenv("SUPPORT_INBOX", "owner@example.org")
    send = Mock()
    monkeypatch.setattr(support, "_send", send)
    return send


def submit(**data):
    event = jwt_event("POST /v1/feedback", body={"message": "Hello", "topic": "Bug", **data})
    event["requestContext"]["http"] = {"sourceIp": "192.0.2.1"}
    return api.lambda_handler(event, None)["statusCode"]


def test_limits(aws, inbox):
    assert submit(website="spam") == 202
    assert submit(email="x@a.com\nBcc: foo@example.org") == 400
    assert submit(page="/account/?token=oops") == 400
    assert submit(message=" ") == 400
    assert submit(topic=[]) == 400
    assert submit(message="a" * 3001) == 400
    inbox.assert_not_called()
    assert [submit() for _ in range(6)] == [202] * 5 + [429]
    assert inbox.call_count == 5


def test_reply(aws, inbox):
    assert submit(email="rider@example.org") == 202
    to, _, text = inbox.call_args.args
    assert to == "owner@example.org"
    ticket = text.split("?reply=")[1][:32]
    body = {"ticket": ticket, "recipient": "rider@example.org", "message": "Thanks"}
    event = jwt_event("POST /v1/support/reply", body=body)
    claims = event["requestContext"]["authorizer"]["jwt"]["claims"]
    claims.update(token_use="id", email_verified=True)
    assert api.lambda_handler(event, None)["statusCode"] == 403
    claims["email"] = to
    assert api.lambda_handler(event, None)["statusCode"] == 200
    assert inbox.call_args.args[0] == "rider@example.org"
    event["body"] = json.dumps({**body, "recipient": "other@example.org"})
    assert api.lambda_handler(event, None)["statusCode"] == 400


def test_receipt(aws, inbox, monkeypatch):
    monkeypatch.setenv("MAIL_BUCKET", "wsf-test-data")
    aws["s3"].put_object(
        Bucket="wsf-test-data", Key="a", Body=b"From: rider@example.org\r\n\r\nTest"
    )
    receipt = {"spamVerdict": {"status": "FAIL"}, "virusVerdict": {"status": "PASS"}}
    mail = {"source": "rider@example.org", "messageId": "a"}
    event = {"Records": [{"ses": {"receipt": receipt, "mail": mail}}]}
    support.receive(event, None)
    inbox.assert_not_called()
    receipt["spamVerdict"]["status"] = "PASS"
    support.receive(event, None)
    assert "Test" in inbox.call_args.args[2]
    aws["table"].put_item(
        Item={"PK": f"INBOUND#{int(time.time()) // 3600}", "SK": "INBOUND", "attempts": 60}
    )
    with pytest.raises(RuntimeError, match="retained key a"):
        support.receive(event, None)
    assert inbox.call_count == 1
    assert submit() == 202


def test_account(aws, monkeypatch):
    monkeypatch.setenv("USER_POOL_ID", "test")
    create = jwt_event(
        "POST /v1/subscriptions",
        body={"dep": 7, "arr": 3, "window_start": "09:00", "window_end": "10:00"},
    )
    assert api.lambda_handler(create, None)["statusCode"] == 201
    with aws["table"].batch_writer() as writer:
        for i in range(900):
            writer.put_item(
                Item={"PK": "USER#user-1", "SK": f"SENT#{i}", "expires_at": int(time.time()) + 1000}
            )
    event = jwt_event("DELETE /v1/account")
    claims = event["requestContext"]["authorizer"]["jwt"]["claims"]
    claims.update(token_use="id", email_verified=True, auth_time=int(time.time()) - 400)
    assert api.lambda_handler(event, None)["statusCode"] == 403
    claims.update(auth_time=int(time.time()))
    client = Mock()
    client.exceptions.UserNotFoundException = ValueError
    original = api.boto3.client
    monkeypatch.setattr(
        api.boto3, "client", lambda svc: client if svc == "cognito-idp" else original(svc)
    )
    assert api.lambda_handler(event, None)["statusCode"] == 200
    client.admin_delete_user.assert_called_once_with(UserPoolId="test", Username="user-1")
    rows = aws["table"].scan()["Items"]
    assert len(rows) == 901
    assert [row["SK"] for row in rows if not row["SK"].startswith("SENT#")] == ["DELETING"]
    assert api.lambda_handler(create, None)["statusCode"] == 409
