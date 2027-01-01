# Learnings

What this implementation taught us, recorded so the lessons outlive the
incidents. Each entry: what actually happened (with the commit or PR
that fixed it), then the transferable rule. Newest lessons get added at
the bottom of their theme; this file is expected to grow.

## 1. Diagnosis discipline

**The TLS false flag (Aug 19-20, #107, `runbooks/incident-2026-08-19-wsdot-tls.md`).**
An 11.5 h WSDOT outage was misdiagnosed overnight as cloud-IP blocking.
The evidence fit: Lambda connections reset, residential requests fine,
access key valid. The actual cause was WSDOT's maintenance deploying a
certificate chain missing its intermediate - browsers repair that
silently (Authority Information Access chasing, intermediate caches);
strict clients correctly refuse. Three compounding mistakes:
- *Theory formed on mid-event evidence.* During the maintenance the
  failures genuinely were connection resets. The failure mode changed
  when their maintenance settled; the theory did not get re-tested.
- *Every confirming probe was incapable of falsifying.* All residential
  probes used chain-repairing clients (curl, browsers, phones). The one
  probe that kills the IP theory in a minute - a strict root-only
  client run FROM residential - was not run until a day in.
- *The first log group checked had no reason string* (see theme 3).

Rules: re-run probes after the event settles before acting on a theory
formed during it. Ask of every confirming test: could this instrument
even produce a disconfirming result? For any "works from vantage A,
fails from vantage B" split, suspect client-stack differences (TLS
chain building above all) before network filtering - `openssl s_client`
plus a strict-trust probe from the same machine discriminates in one
minute.

**Five days of alarms, three unrelated causes (#77).** One stream of
alarm email decomposed into: an Athena type error (`varchar = date`)
that had failed EVERY nightly run since launch because the moto tests
mock Athena and only production ever executed the SQL; a CloudFront
behavior forwarding the viewer Host header to an API Gateway custom
domain, 502ing every analytics beacon since launch; and ordinary WSDOT
read-timeout flakes needing one more retry. Rules: alarms are a queue
of distinct investigations, not one problem; and any code path only
production executes needs a query-shape or contract test, because mocks
cannot fail the way the real service does.

## 1b. Alarms: page on what a human can DO

**The alarm caught what I did not.** On 2026-08-24 a missing IAM action
of mine broke two cost fixes in production. `schedule-refresh-errors`
fired within ~15 minutes; I had looked at the metrics three hours earlier,
seen `PairDatesPublished: None`, and read it as "no publishes" rather than
"no metrics emitted, because the handler died before the emit". Alarms
earn their keep by catching the author's own blind spot - which is an
argument for keeping them sensitive, and a separate argument for making
sure each one is actionable enough that its email still gets read.

**A flapping alarm is worse than no alarm** (`weather-degraded`,
retuned 2026-08-22). It summed last-good fallbacks over 3 h with a
threshold real flaky days clear routinely, so it oscillated across the
line - and with `ok_actions` also wired, every oscillation double-tapped
the ops topic: eight emails in one afternoon for a condition that never
changed. Worse, the condition was **not actionable**: AirNow returning
502s is precisely what the last-good fallback exists to absorb, and no
human can fix a third party's weekend.

Rules:
- Alarm on the actionable question, not the observable one. "AirNow
  hiccuped" is observable; "no fresh reading in 12 h, so our key or
  endpoint is probably dead" is actionable. Same metric, different
  question.
- Keep the metric, change the alarm. `LastGoodFallbacks` is the honesty
  meter and belongs on a dashboard forever; only the paging threshold
  was wrong.
- Wire `ok_actions` only where the recovery itself is news. Recovery
  from someone else's outage is not.
- Set thresholds from MEASURED distributions, not intuition: pull the
  metric's real values first (3 h sums ran 23-73 against a threshold of
  30), then place the line above every observed benign day and below the
  genuine failure.
- **Alarm cost is never the reason to delete an alarm.** At $0.10 per
  alarm-month the entire 23-alarm set is ~$1.30/mo. The same review
  reversed an earlier "trimmable" note on `stats-data-lag` and
  `analytics-empty-night`: re-reading them showed each catches a
  distinct silent failure (publishing succeeds on rotten evidence) that
  `stats-not-fresh` cannot see, and neither has ever fired falsely.
  Judge alarms by signal and noise; the dimes are irrelevant.

**One email can mean three weeks of breakage** (`weather-degraded`,
2026-10-01 to 10-24). AirNow retired our endpoint; the alarm fired once,
and because the integration never recovered and the alarm has no
`ok_actions`, it then sat in ALARM in silence. In an inbox, "broke once
and stayed broken" is indistinguishable from "broke once and healed".
Meanwhile the last-good fallback - doing exactly its job - served one
3 a.m. reading as current air quality for 23 days, with no age on the
chip. Rules:
- A fallback needs an expiry. "Keep the last good value" is honest only
  while the value is still the thing the UI claims it is; past that, the
  honest answer is absence. Count the ABSENCE, every run, in a metric
  the alarm sums - not the moment of expiry. The first cut of this fix
  counted only the run where a reading aged out; the next run published
  null, counted nothing, and a sustained outage summed to ~140 against a
  threshold of 400 (caught in PR #189's review). The test that pins it
  runs a full 12 h blackout and asserts the alarm total.
- A state alarm that never clears needs a second channel - a ticket
  that stays open, or a periodic re-notify - not a one-shot email.
- Third parties announce retirements. AirNow published this one in June
  with a three-month window; nobody here reads their notices. Before
  wiring a keyed third-party API, note where its deprecation notices
  live and who is subscribed.

**New heartbeat alarms can page immediately (Dec 27, #304).**
The new Kitsap schedule, realtime and fleet alarms evaluated empty
history as breaching before their first successful publication. All three
went from INSUFFICIENT_DATA to ALARM to OK within two minutes, producing
both alarm and recovery emails. For new feeds, roll out the producer and
verify its first real heartbeat before attaching notification actions.
Keep missing data actionable once the feed is running. An OK to ALARM
transition on an established feed still calls for investigation.

## 2. Cost: never trust upstream's word for "changed"

**The invalidation burn (#76, `3fa720a`).** WSDOT flips the terminals
`cacheflushdate` token on essentially every 15-minute poll while the
served bytes stay identical. Trusting the token made the dims refresher
republish and CloudFront-invalidate `/data/terminals.json` 96x/day
since launch. July hid it inside the 1,000 free invalidation paths;
August exhausted them on the 10th and billed ~$0.50/day - the bulk of
the month's budget overrun. Fix: keep the token as the cheap first
gate, then hash the exact bytes we would publish and compare against
the stored hash; identical means store the token, emit `DimsTokenChurn`,
publish nothing. The schedule refresher had the same disease (`32ca4d7`).
Rules: gate every publish/invalidate on a content hash of the bytes you
serve, not on upstream change signals; sort collections before
serializing so ordering can't masquerade as change; free tiers hide
cost bugs - watch request COUNTS, not just dollars, in month one.

**The same disease, twice more (2026-08-23/24, #121 and #127).** The
invalidation burn was one instance of a general rule, not a one-off.
WSDOT's schedule `cacheflushdate` moves on essentially EVERY check -
measured 96/96 runs - so rebuilding on it re-fetched all 538 pair-dates
every 15 minutes: 53,466 requests/day to publish 80 files. And the alerts
watermark, which is genuinely content-derived and honest, still fires
~10x/hour because WSF rewrites live delay bulletins as boats fall behind
("40 minutes behind for the 7:15 from Bainbridge" -> "35 minutes behind
for the 8:10 from Seattle"); each edit re-fetched all 38 of today's
schedules. **A delay is not a timetable change.** Both are now governed
by elapsed time rather than by the upstream signal.

Rules: when an upstream "something changed" signal drives expensive work,
measure how often it fires versus how often the CONTENT it describes
actually changed. Ask what the signal literally means, not what you hope
it means. And where the answer is "rarely", let elapsed time govern the
work and keep the signal only for the fast path a user waits on.

**Metrics can name the wrong side of a transaction.** `PairDatesUnchanged:
53,386/day` reads on a dashboard as the content gate SUCCEEDING - 53,386
needless writes prevented! It is equally a count of 53,386 needless HTTP
requests to a state agency, and nothing framed it that way. It sat there
for a week. Name the cost, not just the save.

**Estimates that count invocations silently assume one request each.** The
"~3 requests/minute" figure in this doc was written at design time from
three pollers at roughly one invocation a minute. True for three of the
four collectors; the fourth fanned one invocation into 538 calls, making
the real number ~44/minute. It was repeated to the owner and went into an
email to WSDOT before anyone measured it. Re-derive published figures from
production before quoting them to an outside party.

**Recheck cost estimates after a fix.** The 66k S3 PUT-class requests
per day estimate predated schedule content gating. By November 2026
the entire S3 bill was $1.83 for the month. Keep per-service costs
separate from account-wide usage types that combine different services.

## 3. Honesty in metrics, logs, and user-facing state

**A fallback indistinguishable from success is the worst bug** (the
WallaWalla lesson, M4): a swallowed exception returning a default looks
exactly like success. Every fallback emits a metric and a log line;
`#49` (stats silently swallowing a dim-read failure) was the same
disease.

**Every failure counter carries its reason to the log** (#107): the
vessels poller wrote `last_error` to DynamoDB meta but never to
CloudWatch, so during the TLS incident its log group showed bare
`PollFailure` counts while its siblings showed the exception - and the
sibling logs were checked a day late. If the reason had been in the
first log group read, the false flag likely never forms.

**Measure the promise, not the convenient timestamp** (#92): notifier
latency anchored on the bulletin's stored `first_seen_ms`, so a WSF
text edit re-notified with "latency" of 6,782,343 ms - the bulletin's
age - poisoning the p95 SLO. The SLO promises time-from-THIS-observation;
that is what gets measured now.

**Staleness speaks the data's clock, never the wall clock** (#99): the
outage banner initially told users how long the PAGE had been open, not
how old the data was. `lastGoodAt` now derives from the snapshot's own
`generated_at`.

**Absence is a statement and gets labeled** - an overfull sailing says
"Full", never "-15 spaces" (#56); an empty overnight capacity feed is
not a claim about the terminal (#47); weather beyond the forecast
horizon renders as honestly absent; every stat carries window + n.

**Empty service requires positive evidence.** A simulated 503 used to
produce "No sailings this day" on a busy route. Test failed, empty and
populated responses separately, with fixtures matching the requested
direction and service date. A completed fetch alone cannot establish
the absence of service.

**Check failure separately from zero results.** A simulated 503 from
alerts.json led to a reassuring empty state because the UI defaulted
the failed document to an empty list. Test unavailable, retry and
successful empty responses in the same browser session.

**An advisory can expire before the next bulletin.** On Dec 29, the
Kingston notice ended at 10:00 Pacific. Seven minutes of the 10:45
trip counted against coverage despite undated cancellation messages.
Distinguish bulletin validity from restoration evidence. Keep unresolved
closures by direction across polls and count corroborated renewal gaps
separately from missing vessel assignments.

## 4. Third-party API realities

**Politeness is also strategy.** Every WSDOT request carries a
descriptive User-Agent with the site URL and a contact address, at ~3
requests/minute against a feed designed for 5-second polling. When the
outage looked like a block, that record is what made a good-faith
outreach email possible at all.

**Undocumented means verify everything empirically.** `vesselhistory`
loses boats SILENTLY if names are percent-encoded instead of
space-stripped (#42, 200 `[]` - indistinguishable from an empty
window); its VesselId column is corrupt (join on name); the
cacheflushdate token churns without content changes (#76); auth
failures are 400-with-Message, never 401 (client taxonomy). The
exploration-first workflow (`api-exploration-*/`) exists because every
one of these was found by probing, not reading.

**No SLA means build for absence**: last-good fallbacks with the OLD
`as_of` stamp (metered, per theme 3), degraded modes, and a poller that
publishes what it has rather than dying mid-run (#95).

**Retry blips, not answers.** A long sequential run against a feed with
no SLA will meet a lone 503 eventually (2026-09-20: one 503 in 532 calls
aborted a 7-minute horizon rebuild, paged, then self-healed 13 minutes
later). The client retries transport errors and 502/503/504 under the
caller's opt-in budget, and never retries 500 or any 4xx: those are the
API telling you something, and retrying them during a real outage
(2026-09-19: 500 on every endpoint for two hours) only adds load. The
15-second vessel poller keeps zero retries - a failed poll is its data
point, and the alarm is the signal.

**Missing trip assignment and service status are independent (Dec 27).**
Turning off WSF out-of-service boats hid both Kitsap fixes at Bremerton
because a null GTFS trip had been treated like an explicit WSF service
flag. Apply source-specific filters only to the source that supplies the
signal. Verify with both feeds present and the saved filter switched on.

**Publication success can hide missing boats (Dec 28).**
KitsapFleetOK stayed green while Relnce was missing from the identity
table. The historical sample omitted labels, so it could not distinguish a
dropped ID from a successful label match. Measure unresolved identities
and label recoveries separately from successful writes.

**Fresh GPS can carry an expired trip (Dec 28).** A current Lady Swift
fix still named an 08:30 arrival almost two hours later. Check the trip
and the fix on separate clocks. Likewise, the end of a repair advisory
does not establish a restart. See the [audit](features/kitsap-fast-ferries.md#field-audit-dec-28-2026-pacific).

## 5. Static export and CDN traps

- A `useSearchParams` Suspense boundary placed too high leaves the
  prerendered body EMPTY - hoist the server-rendered shell above it.
- `NEXT_PUBLIC_*` inlining needs literal `process.env.X` member
  expressions at build time; cross-module constant folding does not
  happen.
- The masthead clock baked at build time made every visitor hydrate
  against a stale string and throw React #418 (#80) - server renders a
  placeholder the client swaps.
- CloudFront forwarding the viewer Host header to an API Gateway custom
  domain 502s at the origin (#77) - use `AllViewerExceptHostHeader`.
- **Stacking order is a documented convention, not free integers.** The
  vessel card sits at z-index 31 specifically so "an open bottom sheet
  should cover the chrome below it", and the nav drawer at 39/40 "must stay
  on top of everything". Raising the route panel to 60 to escape the notice
  stack (50) silently beat both, and the circle drew over an open card for
  two days. Read the comments before changing a z-index; raise only the
  element that needs it, only while it needs it.
- DOM map markers have no collision engine: label layout is a design
  system (zoom gates, stagger axes, below-hangs - #104/#105), and the
  marker's anchored box must be the hull alone or the anchor drifts
  (#84).

**Schedule URL aliases (Dec 30).** Search Console showed /trip/ as a
duplicate because Google indexed /trip. Both returned 200 from the same
S3 key despite the canonical tag. Inspect both spellings before treating an
exclusion as a missing page. Align redirects with the sitemap and test
percent-encoded parameters against the live edge. CloudFront preserves
existing escapes, so encoding again changed %20 to %2520.

## 6. Testing lessons

- Reproduce bugs end-to-end first, as the user experiences them - the
  TLS fix shipped only after a local strict-client repro failed and
  then passed (#107).
- MapLibre ignores synthetic wheel/dblclick events - drive it with
  trusted Playwright input; gliding markers never look "stable" to
  hover waits, so chase the hull with raw mouse moves and target only
  markers that receive their own center point.
- Mocks cannot fail like production (#77's Athena type error) - pin
  query shapes and contracts where only production runs the real thing.
- A test suite that stubs the whole HTTP layer cannot notice a retired
  endpoint: every weather test replaced `_get_json`, so the URL the
  poller called was asserted nowhere and the 2026-10-01 AirNow
  retirement could never have failed CI. Pin the outbound request (URL
  and parameters) in at least one test per upstream, and parse at least
  one real captured payload rather than only hand-written fixtures.
- `Date.parse` is not validation. V8 reads "%%ISO-40%%" as 2040-01-01,
  so an unresolved fixture placeholder passed a one-sided age check and a
  Playwright spec went green for the wrong reason (PR #189). Bound time
  checks on both sides and require the exact format the producer writes.
- A green e2e run against a local `out/` proves only what that build
  contained; rebuild before trusting a pass on frontend changes, and
  mutation-check new guards (break the guard, watch the test fail).
- `cmd | tail` masks the exit code - it hid a pytest collection error
  and a ruff failure in one session. Run checks unpiped.
- Test module basenames must be workspace-unique or pytest collection
  collides.

## 7. Process and tooling

- Never a relative-path `rm` in a command chain's cleanup tail: after a
  mid-chain failure the working directory is unknowable, and it deleted
  the master copy of a needed tool twice in one day. Better: tools that
  must live near `node_modules` get committed to the repo and run in
  place (`web/scripts/screenshot-tour.mjs`) - copy-in/delete-after
  patterns are fragile by construction.
- CI path filters must include every directory that changes an
  artifact: a services/libs-only merge once shipped no Lambda because
  the apply workflow only watched `infra/**`.
- **Merged, applied, and working are three different states.** On
  2026-08-24 two cost fixes were merged, applied by CI, and silently dead
  in production for four hours. Do not report the third when you have only
  observed the second.
- **Changing a DynamoDB call type changes the IAM action it needs.**
  `_write_horizon` moved from `put_item` to `update_item` - correct in
  itself - but the role's policy still listed only `PutItem`. The rebuild
  ran, the stamp write threw `AccessDenied`, and the invocation failed
  AFTER the expensive work. Worse, `_save_hashes` and the metric emit both
  sat below that line, so a second unrelated gate silently stopped
  persisting and the metrics that would have shown it were never written.
  moto-based tests run against a table with no IAM at all and can never
  catch this class.
- **IAM inline-policy limits differ by identity type**: 2,048 bytes on a
  USER, 10,240 on a ROLE. The identical policy shape applied cleanly to a
  role and failed with 409 `LimitExceeded` on a user in the same apply.
  Reach for a managed policy (6,144) for anything non-trivial.
- **Locally-applied Terraform needs an explicit profile.** `infra/envs/prod`
  is only ever applied by CI, where credentials come from the OIDC role, so
  nothing in the repo names a profile - and `infra/bootstrap`, the one
  state applied by hand, falls through the credential chain to EC2 IMDS and
  fails on a laptop. Use `AWS_PROFILE=ryan terraform -chdir=infra/bootstrap ...`.
- **Split a PR by blast radius, not by feature.** A Terraform role
  definition is inert until applied and merges safely; the workflow change
  that starts USING that role breaks every deploy if it lands first.
  Shipping them together forced a manual dance; splitting them reduced the
  owner's part to one command.
- **A verification test can be wrong before the control is.** A guardrail
  check reported that an S3 write had succeeded because `grep upload`
  matched "upload **failed**". Read the full error, then confirm the
  outcome from a second identity - the object's absence, not the command's
  exit path.
- Review infra plans before merging even with green CI - the check that
  matters is "updated in-place" vs "must be replaced" on stateful
  resources (the Cognito user pool holds real accounts).

## Rolling windows and cancellation

A rolling schedule can still grow without bound if the deduplication
map remembers every file ever published. Test a quiet refresh across a
date change and inspect the persisted map. An in-memory prune alone can
pass a unit test while the DynamoDB item keeps growing.

Aborting a browser fetch still runs its cleanup. Only the current
request should rearm a polling timer. Test a wake event in the middle
of a request and a true network timeout separately.

### Scenic crossing - check clearance across the full hull

A route can be wholly inside the water polygon while simplified pier rectangles still cut through a vessel. Check the swept half-beam with turn clearance against the final oriented footprints. Keep camera-transition opacity independent of frame caching so pausing on a fade always reveals the frame.

### Scenic crossing - check silhouette and framing in portrait

A 1080p landscape test missed a near-overhead aerial composition dominated by water on phones. Keep a repeatable 393 by 650 check at the departure berth and compare the broadside to the class profile. With multisampling, clamp interpolated values before fractional powers near foliage edges. Invalid values there can leave horizontal streaks in the sky.

## Separating analytics health from audience size

Nine silent periods in a month generated 18 notifications despite all
48 collector invocations writing successfully. Traffic volume cannot
distinguish a quiet day from a broken ingestion path. Send a known request
through the edge, measure its acknowledgement at the sender and keep
the test data outside every visitor partition.

## Verify the rendered frame as well as the playback clock

A WebGL animation continued to advance with a black canvas when a copy
from an opaque framebuffer into an RGBA texture failed. Match the copy
format to the canvas (RGB for this opaque renderer). Exercise the larger
rendering tier in browser tests and check WebGL errors after drawing.
A small test viewport can skip the entire postprocessing pass.

## Rapid tab switches on static pages

The dated trip test originally waited for the new URL before opening Alerts.
On the live site an immediate second tap sometimes forced a document load,
discarding in-memory trip state. Delaying the static route response and
removing the test's wait reproduced it locally. For a client-only parameter,
update history directly and test the second tap without an artificial pause.

## Compare motion across a wake

A still frame hid the fact that foam across the wake was moving together.
Track several patches at the same screen height over the same frames to
control for perspective. Compare the center jet against the edges, then
repeat farther aft. Keep the simulated release time and position with
each sample so a camera change or seek preserves the flow.

## Verify analytics at the network boundary

A clean GA dataLayer did not guarantee a clean request. In a production-origin
browser test the Google loader included a synthetic query in the outgoing
page view despite explicit page_location. Intercept collection before it
leaves the browser, inspect the actual dl and dr fields and count hits across
client navigation. Repeat after stream configuration changes. For Sound Ferries
the tag gets a separate document with a clean URL and no referrer.

### Invisible select hit areas

The ferry model picker overlays a native select on a custom label. A global
mobile height made the transparent control taller than its label, intercepting
Retry 3D taps below it at 512 × 360. Keep the select inside the label and
verify the adjacent button with an actual click. A screenshot alone misses
this problem.

### First focus in a mobile dialog

A browser can focus the first native select as soon as a dialog opens.
Check actual focus on the first visit and on replay. Give introductory
dialogs a heading to focus, make choosing an option an explicit action,
and keep long lists scrollable inside the available screen height.

## Route coverage and production exports (2026-12-27)

The local static build alone missed a production failure when the directory
grew to 42 directions while only 38 had WSF HTML timetables. Exercise
scripts/timetable-changes.mjs against a dated build when changing routes.
Explicitly identify pages without WSF data and test that a missing WSF
timetable still fails. Skipping every missing document hides real outages.

## 2026-12-28 | Separate feed health from trip coverage

A successful snapshot can miss an entire scheduled rotation. Compare
the active timetable by block against both tracker feeds, including
minutes with zero assigned vehicles. Scope cancellations by GTFS
service date. A current GPS timestamp cannot refresh an old trip.

## 2026-12-29 | Two matching feeds can inherit one bad assignment

At 04:52 both feeds switched an in-progress Bremerton trip to a stationary
boat at its origin. Retain a moving claim through the trip window and
withhold a conflicting assignment. Replay real tracks near Seattle before
relaxing ambiguity limits. Multiple routes share the same approach.

## 2026-12-31 | Test the error a tool caller receives

The local schedule lookup raised a useful date range error, but MCP treated
a plain ValueError as a crash and hid its message. Use ToolError for deliberate,
safe explanations. Exercise the client response in tests so an exception that
looks correct in server logs cannot mask a generic failure for riders.

### 2026-12-31 - Verify the rendered palette

A solid card contrast check missed the translucent highlight behind the
rider’s reliability percentage. Test the composed background and computed
foreground together. Reserve vessel paint colors for artwork and use the
tested text tokens for warnings. When multiple checkouts run Playwright,
give each preview its own port. Reusing another checkout’s server can test
the previous palette even after a successful local build.

### January 1, 2027 - Calendar boundaries in collector tests

Pin the Pacific clock when asserting a sweep window. A year-to-date request
on January 1 has equal start and end dates. Cover that day, another monthly
refresh and a trailing week with exact expected dates.

## MCP failures need typed causes

Subsecond clusters can resemble automated probes, but duration and country
cannot identify why a request failed. Replaying missing arguments and invalid
pairs reproduced similar timings. Preserve a bounded cause at the point of
failure and verify it through the real transport. Leave older failures
unclassified instead of guessing from timings, message text or nearby alarms.
