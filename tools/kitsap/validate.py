"""Check a local Kitsap GTFS zip without publishing any data."""

import sys
from datetime import date
from pathlib import Path

from wsf_ingest.kitsap.schedule import project

if __name__ == "__main__":
    result = project(Path(sys.argv[1]).read_bytes(), date.fromisoformat(sys.argv[2]))
    print("Valid through", result["expires"], "USD", result["fares"])
    for day, routes in result["days"].items():
        print(day, {route: len(rows) for route, rows in routes.items()})
