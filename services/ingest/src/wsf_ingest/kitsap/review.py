"""Bounded Pacific morning digest using the existing operations topic."""

import os
from datetime import datetime, timedelta
from http.client import HTTPSConnection

import boto3

from .coverage_report import Coverage
from .schedule import PACIFIC


def check_access():
    problems = []
    for host, prefix, expected, files in (
        ("soundferries.com", "/data/kitsap/", 404, ("fleet.json", "schedule.json", "alerts.json")),
        (
            "api.soundferries.com",
            "/v1/kitsap/",
            401,
            ("access", "fleet.json", "schedule.json", "alerts.json"),
        ),
    ):
        for name in files:
            client = HTTPSConnection(host, timeout=5)
            try:
                client.request("GET", prefix + name)
                status = client.getresponse().status
            except OSError:
                status = "unreachable"
            finally:
                client.close()
            if status != expected:
                problems.append(f"{host}{prefix}{name} {status}")
    return problems


def digest(end, final):
    daily = Coverage()
    week = Coverage() if final else None
    start = end - timedelta(days=7 if final else 1)
    cutoff = int((end - timedelta(days=1)).timestamp() * 1000)
    pages = (
        boto3.client("logs")
        .get_paginator("filter_log_events")
        .paginate(
            logGroupName=os.environ["REALTIME_LOG"],
            startTime=int(start.timestamp() * 1000),
            endTime=int(end.timestamp() * 1000),
        )
    )
    for page in pages:
        for event in page["events"]:
            t, msg = event["timestamp"], event["message"]
            if week:
                week.record(t, msg)
            if t >= cutoff:
                daily.record(t, msg)
    issues = check_access()
    findings = daily.daily_findings()
    sections = [
        "Daily findings for review\n- " + "\n- ".join(findings)
        if findings
        else "No daily data quality thresholds triggered.",
        "Anonymous access check: "
        + (", ".join(issues) if issues else "all 7 URLs blocked as expected"),
        f"Last 24 hours ending {end:%Y-%m-%d %H:%M %Z}\n" + daily.report(1440),
    ]
    if week:
        sections.append("Final seven days\n" + week.report(7 * 1440))
    sections.append(
        "Coverage uses observed active timetable windows, excluding known suspensions and "
        "dated cancellations. Holiday schedules may have no service. Missing polls can hide "
        "entire trips. Unconfirmed does not mean cancelled. GPS inferences never confirm service."
    )
    status = "Check access" if issues else "Review needed" if findings else ""
    return "\n\n".join(sections), status


def lambda_handler(event, context):
    scheduled = datetime.fromisoformat(event["scheduled"]).astimezone(PACIFIC)
    end = scheduled.replace(minute=0, second=0, microsecond=0)
    final = end.date().isoformat() == os.environ["LAST_DAY"]
    message, status = digest(end, final)
    print(message)
    if event.get("preview") is True:
        return message
    label = "Final week" if final else "Daily"
    if status:
        label = f"{status} | {label}"
    boto3.client("sns").publish(
        TopicArn=os.environ["TOPIC"],
        Subject=f"Kitsap (beta) | {label} | {end:%Y-%m-%d}",
        Message=message,
    )
