# Kitsap Fast Ferries (beta)

For walk-on riders comparing downtown Seattle crossings, keep the boarding
dock, scheduled arrival and fare specific to the operator. Do not change
WSF identifiers, vehicle space, reliability or subscription keys.

## Private beta

Only the verified owner account can use these features. The existing
Cognito authorizer validates ID tokens. The API compares the normalized,
verified email with a server-side allowlist digest on every access check
and each of the three snapshot requests. The digest is an identifier,
not a credential. No token goes to the public CDN. The site renders
WSF by default, excludes beta pages from discovery and requires a
successful access check before showing controls or polling. The static
export still contains client code and generic page shells.

The paths below refer to S3 keys. CloudFront cannot read data/kitsap/.
Use authenticated GET /v1/kitsap/access and /v1/kitsap/{snapshot}
with fleet.json, schedule.json or alerts.json. Responses are private
and uncached. A client-only switch would leave the snapshots public.

The [AWS beta review](../runbooks/observability.md#kitsap) summarizes observed
coverage by rotation, checks anonymous access and emails the operations
subscriber daily during the Dec 30 through Jan 5 review. It uses poller
logs and runs independently of the owner's computer. Each daily email
flags access failures or data quality findings in the subject. GPS-only
inference and scheduled closures alone never trigger an assignment warning.

## Assignment quality

Confirmed route means the two feeds agree and the service date, trip
window, suspension, geography and continuity checks passed. The first
accepted moving boat after departure is retained in the fleet object
until scheduled arrival. A conflicting name withdraws the assignment.
The earlier boat is never substituted. No separate database is needed.
The API removes this internal history. Failure to read it suppresses
confirmation for trips already underway until their scheduled arrival.

Reject a fix over 1.5 km off the reference course, beyond plausible
progress from the origin (1 km plus 25 m/s), moving against the route
by over 120 degrees away from docks, or still slow within 640 m of
the origin more than five minutes after departure. These thresholds
are conservative heuristics. Delays and detours can cause gaps.
Inferred movement requires GPS within 150 seconds, at least five
knots, heading within 45 degrees of the course, at most 400 m lateral
error, at least 640 m from the ends and no second line within 2.5 km.
Keep it separate from route, passenger service, schedules and fares.
Update courses.json alongside fastTracks.json. A test compares them.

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
Each direction keeps its last active closure in the private alerts
snapshot under `suspensions[route]`. Preserve title, body, lastReported
and alertExpiresAt in epoch milliseconds. estimatedRestoration stays
null because the bulletin has no structured restoration timestamp.
Show the operator explanation while active. If the bulletin expires or
disappears, label the last notice and withhold the next ticket without
claiming further cancellations. A post-notice moving fix must match the
two-feed assignment and independently pass the course and direction
checks inside today's trip window before clearing just that direction.
The alert feed, trip update and GPS must all be newer than the most
recent closure observation. This can delay recommendations when
trackers lack trip assignments.

One extra read of the existing alerts object avoids a second database.
Preserve the last object if that read fails. An upstream alert outage
carries the history forward with asOf zero. Do not feed this document
into WSF email deduplication.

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
boat's route null. See the [identity monitoring runbook](../runbooks/observability.md#kitsap).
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

When Kitsap supplies coordinates with a null route, **GPS only** can select scenery without claiming a sailing. Require at least 5 knots, a heading within 45 degrees of either direction, a single course within 2.5 km, a distance of at most 400 metres from that course and at least 640 metres along the course from either berth. This excludes the shared approach, stationary boats and unknown service codes. Preserve the vessel identity and the map's unassigned status. Prefer reported services when choosing an initial vessel.

The display estimates motion for at most 30 seconds, fades cross-track offsets near the docks and never assigns a boat from the timetable. Zero speed does not establish a berth. Without an eligible report the live view waits. Select Simulation to explore the route without polling.

## Route visibility

The live and ambient maps use the schedule directory to group the six
directional services into three Seattle crossings. Only a verified
service and trip ID pair assigns a Fast Ferry. The Routes panel lists fresh or aging
GPS fixes without an assignment under No confirmed route. Turning off WSF
out-of-service boats leaves these visible. A vessel without a recent fix
has no marker, even if its usual berth is known.

## Checking assignments

The realtime poller reads data/kitsap/schedule.json and the previous fleet from the data
bucket every minute, including when no boat has a route. Validate the tuple
(Pacific day, route ID, trip ID) against the same timetable used by the
board. Require a scheduled trip, a matching start date if supplied and a
fix from five minutes before departure through scheduled arrival
(exclusive). The five-minute allowance covers pre-departure reporting.
A delayed boat can lose its route while GPS remains visible. Never reuse
a trip ID to identify a vessel or assign a missing service.

An invalid claim yields route null and unverified true. Keep these
positions out of GPS-only scenery selection. A genuinely absent claim
can still qualify for GPS-only tracking. routeUntil is the scheduled end
in epoch seconds, rechecked when the client processes a cached fix.
A failed timetable read degrades to positions without route claims.
One small read per minute avoids downloading the schedule for
every map viewer and keeps the public feed consistent across consumers.

## Field audit, Dec 28 2026 Pacific

At 10:28, an independent join of the official GTFS archive to the public
14-day snapshot matched all 486 service-date, direction, trip, departure
and arrival tuples. All 162 static trip records have exactly two stops.
The six directions use the four pinned docks. Dec 28 matched 54 weekday
sailings and all 108 time cells on the operator's [Bremerton](https://www.kitsaptransit.com/service/fast-ferry/bremerton-fast-ferry),
[Kingston](https://www.kitsaptransit.com/service/fast-ferry/kingston-fast-ferry)
and [Southworth](https://www.kitsaptransit.com/service/fast-ferry/southworth-fast-ferry)
pages. The latter showed the three-boat timetable. Verify temporary
two-boat changes separately. Full fares matched in both directions.
Jan 1 and both weekends had no scheduled trips.

From 04:00 through 10:28, CloudWatch recorded 389 successful fleet and
389 successful alert publications. Only six distinct Bremerton trips had
route-tagged vehicle records. Each ID appeared on two boats over time.
At 10:28 Lady Swift had fresh GPS but still named 895020, due at 08:30.
There were no assigned Southworth GPS records. This cannot establish
which crossings ran or which vessel operated an individual departure.
The public schedule is a timetable, never a vessel manifest.

All seven remaining Kingston trips in the 10:28 trip update sample were
marked CANCELED and agreed with the service alert. None specified a
service date. An undated cancellation alone leaves the matching trip today unconfirmed. An alert expiry is not a promise of restored service. While
an active route-wide notice reports indefinite repairs, mark later
times beyond its interval unconfirmed. Recheck after the operator's
next update. Missing or stale alerts also leave timings unconfirmed.

If two boats' newest fixes claim the same scheduled trip, withhold both
directions and retain both positions. KitsapTripConflict logs the competing
claims. Within two minutes of a scheduled
departure, keep the time visible but skip it for the next ticket, per
Kitsap's posted boarding cutoff. The board clock refreshes every 30 seconds.

## Trip evidence and coverage

Retain GTFS block and service (YYYYMMDD) on each schedule row. A block
links planned trips, never a physical vessel. Service can precede the
civil date for trips after midnight. Only expose a GPS route when one
matching trip update also identifies that boat within five minutes and
no applicable suspension blocks it. Conflicts, unavailable trip updates
and expired claims leave the GPS marker visible without a direction.

The alerts snapshot includes updates with its own producer time in ms
and cancellations keyed by route, trip and service. An exact dated match
cancels one sailing. An undated match today or unavailable trip updates
withhold the recommendation. Never infer a restart from missing records.
The board links to Kitsap's alternate Southworth timetable. The shared
dock depends on WSF service, so boat counts cannot select that timetable.

The Dec 28 morning audit found tracker IDs on all six BREM1 trips
before 10:29 and none on six BREM2 or seven SW trips. Both tracker
codes appeared on each BREM1 trip at different times. These are
observations of feed coverage, never evidence of missed service.

A missing trip update route can resolve through one unique trip ID in
today's timetable. An alert outage publishes asOf zero alongside the
independently timed trip evidence. Keep dated cancellations, withhold
route assignment and recommendations, and count missing GPS minutes.
