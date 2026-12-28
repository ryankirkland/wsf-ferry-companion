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
contained vessel codes without fast route assignments. Show unassigned positions without inferring a trip.
Use weekday evidence before relying on trip matching.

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

## Map positions

The same minute Lambda projects kttracker.com/gtfsrt/vehicles into
/data/kitsap/fleet.json independently of alerts. Both asOf (header) and
at (GPS fix) are epoch seconds. Coordinates are degrees, speed_kn is
converted from metres per second and bearing is optional. Retain only
recognized names or tracker IDs within the central Sound, newest fix
per boat within five minutes. Comandr and LdySwft were observed live
on Dec 27. Relnce appeared on both 400 and 403 on Dec 28. Its unique
abbreviation matches Reliance in the operator's fleet. The trip does
not determine identity. A recognized label can resolve an unknown ID.
Reject conflicting known identities. Keep an unassigned recognized
boat's route null. See the [identity monitoring runbook](../runbooks/observability.md#kitsap). The /trips feed remains diagnostic.
Never project a position from a schedule.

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

## Live map and vessel artwork

The shared catalog in web/src/lib/data/fast-ferries.ts joins GPS slugs to
stable negative map IDs, five original SVG designs and seven vessels.
[Operator specifications](https://www.kitsaptransit.com/our-ferry-fleet)
supply overall length and beam in feet. Convert once at 0.3048 metres per
foot for rendering. The card reports speed and GPS time even without a
service assignment. A stationary fix does not establish a berth, route,
sailing or passenger availability. Deep links such as /?vessel=-406
require a current position. A separate marker pool reuses map controls
without feeding Kitsap fixes into WSF sailing predictions.

## Scenic tracking

The three [scenic pages](scenic-crossing.md#kitsap-fast-ferries) share the map's Fast Ferry poller and keep both directions separate from WSF. The map link and scene share a GPS freshness cutoff of 150 seconds. An assigned boat must be within 800 metres of its reported course.

When Kitsap supplies coordinates with a null route, **GPS only** can select scenery without claiming a sailing. Require at least 5 knots, a heading within 45 degrees of either direction, a single course within 800 metres, a distance of at most 400 metres from that course and at least 640 metres along the course from either berth. This excludes the shared approach, stationary boats and unknown service codes. Preserve the vessel identity and the map's unassigned status. Prefer reported services when choosing an initial vessel.

The display estimates motion for at most 30 seconds, fades cross-track offsets near the docks and never assigns a boat from the timetable. Zero speed does not establish a berth. Without an eligible report the live view waits. Select Simulation to explore the route without polling.

## Route visibility

The live and ambient maps use the schedule directory to group the six
directional services into three Seattle crossings. Only an explicit
service ID assigns a Fast Ferry. The Routes panel lists fresh or aging
GPS fixes without an assignment under No route reported. Turning off WSF
out-of-service boats leaves these visible. A vessel without a recent fix
has no marker, even if its usual berth is known.
