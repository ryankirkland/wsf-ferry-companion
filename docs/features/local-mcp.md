# Local ferry MCP

A read-only experiment for developers and riders trying a compatible desktop
assistant. Ask for one Washington State Ferries service day by terminal names
and see the published departures alongside the latest available bulletins.
Kitsap Fast Ferries, accounts, notifications and live vessel positions are
outside this prototype.

## Try it

Run from the repository root with uv, npm and Node 24.22.1 or a compatible
Inspector runtime. The first run downloads dependencies. The script uses
isolated dependencies so it leaves the production Lambda packages alone.

```sh
uv run tools/mcp/test_ferries.py
npx -y @modelcontextprotocol/inspector@2.21.0 --cli uv run tools/mcp/ferries.py --method tools/list
npx -y @modelcontextprotocol/inspector@2.21.0 --cli uv run tools/mcp/ferries.py \
  --method tools/call --tool-name check_crossing \
  --tool-arg origin=Bainbridge --tool-arg destination=Seattle
```

For a local MCP host, set the command to the absolute path returned by
`which uv` and the arguments to `run` and the absolute path to
`tools/mcp/ferries.py`. The host starts the process and exchanges JSON-RPC
over stdio. Running the script alone waits for a client. No port or account
is needed. Use the Inspector commands to compare the advertised schema with
the returned `structuredContent`. Add `--tool-arg service_date=YYYY-MM-DD`
with a date inside the published horizon to inspect a different day.
Inspector also accepts US month-first dates like `12/31/2026` or `1/2/2027`.
Both formats return an ISO date. Omit the date for today in Pacific time.
The tool reads the available date range from the pairs index. Earlier and
later dates return the reason and both bounds. It has no historical lookup.

## What to look for

The server resolves the direction in the public pairs index before reading
the [schedule and alert snapshots](trip-planner.md). Its only network reads
go to soundferries.com. It defaults to today's Pacific service date, including
departures already past and the service day's overnight tail. For a trip
just after midnight also check the preceding service date when available.
Check each row's schedule_status. Matched cancellations override listed
times, while unmatched cancellations may concern another destination and
are marked possible_cancellation. Adjustment times before 03:00 Pacific
refer to the next morning. Check the separate adjustments for cancelled
slots already removed from the schedule. Prose bulletins are not parsed.

Current bulletins can cover other dates or the opposite direction. Compare
their publication times and the snapshot generation time. Generation time
does not establish when the upstream feed was last checked. An empty list
means no matches in that snapshot. Missing route IDs limit coverage to
systemwide notices. An unreadable bulletin feed yields unavailable coverage
and null items. A missing or mismatched schedule fails the lookup. Never
infer that a sailing is operating or on time from a schedule or empty feed.
