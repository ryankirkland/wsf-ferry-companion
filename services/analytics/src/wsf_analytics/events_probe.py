"""Check the public beacon route, including CloudFront and the S3 write."""

import json
import os

import urllib3

from wsf_analytics.metrics import emit

_http = urllib3.PoolManager()


def lambda_handler(event, context):
    # Only this scheduled sender emits the signal. A caller hitting the
    # public collector directly cannot hide a broken CloudFront behavior.
    try:
        response = _http.request(
            "POST",
            f"https://{os.environ['SITE_DOMAIN']}/v1/events",
            headers={"Content-Type": "application/json"},
            body=b'{"type":"probe","path":"/"}',
            retries=False,
            redirect=False,
            timeout=urllib3.Timeout(total=15),
        )
        success = response.status == 204
        if not success:
            print(json.dumps({"EventsProbeStatus": response.status}))
    except urllib3.exceptions.HTTPError as exc:
        print(json.dumps({"EventsProbeError": type(exc).__name__}))
        success = False
    emit(EventsProbeSucceeded=int(success))
