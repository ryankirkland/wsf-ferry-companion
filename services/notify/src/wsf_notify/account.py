"""Delete the authenticated account after a fresh Cognito sign-in."""

import contextlib
import os
import time

import boto3
from boto3.dynamodb.conditions import Key
from botocore.exceptions import ClientError


def delete_account(event, table, remove_all, respond):
    claims = event["requestContext"]["authorizer"]["jwt"]["claims"]
    now = int(time.time())
    if (
        claims.get("token_use") != "id"
        or now - int(claims.get("auth_time", 0)) > 300
        or str(claims.get("email_verified")).lower() != "true"
    ):
        return respond(403, {"error": "Sign in again to delete your account."})
    sub = claims["sub"]
    pk = f"USER#{sub}"
    # Keep old JWTs from writing, including a create racing this request.
    table.put_item(Item={"PK": pk, "SK": "DELETING", "expires_at": now + 7200})
    emails = {claims["email"].lower()}
    items = table.query(
        KeyConditionExpression=Key("PK").eq(pk) & Key("SK").begins_with("SUB#"), ConsistentRead=True
    )
    for item in items["Items"]:
        if "email" in item:
            emails.add(item["email"])
    remove_all(sub)
    for email in emails:
        try:
            table.delete_item(
                Key={"PK": f"EMAIL#{email}", "SK": "USER"},
                ConditionExpression="user_sub = :sub",
                ExpressionAttributeValues={":sub": sub},
            )
        except ClientError as exc:
            if exc.response["Error"]["Code"] != "ConditionalCheckFailedException":
                raise
    # Anonymous delivery counters already have TTL. Clearing them one by one
    # would cause accounts with long histories to time out before Cognito.
    client = boto3.client("cognito-idp")
    with contextlib.suppress(client.exceptions.UserNotFoundException):
        client.admin_delete_user(UserPoolId=os.environ["USER_POOL_ID"], Username=sub)
    return respond(200, {"deleted": True})
