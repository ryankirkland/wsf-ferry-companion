# Kitsap Fast Ferries

For walk-on riders comparing downtown Seattle crossings, keep the boarding
dock, scheduled arrival and fare specific to the operator. Do not change
WSF identifiers, vehicle space, reliability or subscription keys.

## Feed verification

Download https://pride.kitsaptransit.com/gtfs/google_transit.zip and run
`uv run python tools/kitsap/validate.py /path/to/google_transit.zip YYYY-MM-DD`
with a Pacific start date. The parser streams stop times, accepts only
direct ferry trips between pinned stops and applies service exceptions
before assigning late trips to their civil day. Stop or fare drift fails
the publication. Check https://www.kitsaptransit.com/terms-and-conditions
before commercial use. Keep operator logos out of the artwork.

On 2026-12-27, S1000070 covered Dec 6 through Mar 13. The Dec 28
timetable had 13 Bremerton, 6 Kingston and 8 Southworth trips each way.
Routes 400/401/402 depart stops 230/246/969 for Seattle Pier 50 (261).
403/404/405 reverse them. Published full fares were $2 east and $13 west.
Use individual arrivals. Southworth durations varied from 21 to 36 minutes.

The schedule alone still lists suspended Kingston service. The separate
GTFS-RT alert targeted 401 and 404 with NO_SERVICE. Sunday GPS samples
contained vessel codes without fast route assignments. Require operating
weekday evidence for positions and trip matching before plotting.

## Publication

The hourly schedule Lambda replaces /data/kitsap/schedule.json only after
validation. A single compact 14-day snapshot keeps fare and schedule
versions consistent across directions and date changes. It needs no
DynamoDB state or invalidations. checked is the fetch time in epoch ms.
days maps Pacific dates to directional route IDs and sorted trips with
depart and arrive in epoch ms. Missing dates mean unknown service.

## Service notices

Every minute the realtime Lambda checks the Simplify Transit service-alerts
protobuf. /data/kitsap/alerts.json carries the producer timestamp, English
notices and half-open active intervals in epoch ms. Interpret a route-wide
suspension only with a matching NO_SERVICE effect, unqualified route
selector and explicit all-sailings headline. Other notices remain visible.
Do not feed this document into WSF email deduplication.

kttracker.com/gtfsrt/vehicles and /trips are sampled for operational
validation only. Match by service, trip ID and service date before using a
fix. No extrapolation from timetable or parked vessels.

## Sailing board

The schedule directory overlays six directional services on the generated
WSF pairs. Only Bremerton shares destinations in both networks. Walking
merges departures after computing WSF signals and cancellations. Equal
timestamps stay distinct. Do not pass Fast Ferry rows through WSF vessel
matching, drive-up counts, fares or historical statistics. The generic
catamaran is illustrative, with no assigned vessel claim. Fast Ferry-only
pages use existing destination weather and skip WSF trip and fleet polling.

Reject dates missing from the snapshot and schedules unchecked for a day.
Warnings distinguish unavailable alerts from an empty fresh feed. Alerts
age out at ten minutes, using the upstream timestamp. No ticket implies
live tracking or available passenger space.
