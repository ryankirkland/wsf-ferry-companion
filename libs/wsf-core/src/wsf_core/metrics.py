"""CloudWatch metrics via EMF - one structured log line, zero API calls."""

import json
import time


def emit_metrics(namespace: str, unit: str = "Count", **counts: int) -> None:
    if not counts:
        return
    print(
        json.dumps(
            {
                "_aws": {
                    "Timestamp": int(time.time() * 1000),
                    "CloudWatchMetrics": [
                        {
                            "Namespace": namespace,
                            "Dimensions": [[]],
                            "Metrics": [{"Name": k, "Unit": unit} for k in counts],
                        }
                    ],
                },
                **counts,
            }
        )
    )
