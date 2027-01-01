# Observability: logs, cost, user activity

What exists in account 654654574183 today, how to read it, and - stated
plainly - what it cannot tell you. For CloudWatch diagnostics use

```bash
export AWS_PROFILE=wsf-read-only
export AWS_DEFAULT_REGION=us-west-2
```

The diagnostic account can read CloudWatch. Do not assume it can list
S3 buckets, inspect DynamoDB items or query billing. An access denial is
a permissions issue. See `infra/bootstrap/ops-user.tf` for the scope of
the separate operations role. Write operations use the owner's SSO session.

---

## 1. Application logs

Every Lambda writes to its own CloudWatch log group, **30-day retention**
on all `wsf-prod-*` groups (set in Terraform, so it survives a
redeploy).

| Group | What it tells you |
|---|---|
| `wsf-prod-ingest-vessels` | the 15 s fleet poller - the busiest log |
| `wsf-prod-ingest-schedule` | schedule refresh, token gating, horizon rolls |
| `wsf-prod-ingest-alerts` | alert watermark + change detection |
| `wsf-prod-ingest-dims` | dim republishes (and the `force-rebuild` lever) |
| `wsf-prod-notify-fanout` | alert matching and queueing |
| `wsf-prod-notify-api` | subscription CRUD |
| `wsf-prod-notify-suppress` | bounces and complaints |
| `wsf-prod-analytics-sync` | nightly vesselhistory sweep + backfills |
| `wsf-prod-analytics-transform` | raw -> Parquet |
| `wsf-prod-analytics-stats` | the nightly stats publish |
| `wsf-prod-analytics-capacity` | the 1-minute capacity poller |
| `wsf-prod-notify-delivery` | delivery attempts, caps and SES sends |
| `wsf-prod-weather-poller` | NWS and AirNow errors, skips and last-good fallback |


Search schedule logs for `SchedulePairFallback` or `ScheduleRouteRejected`
if rebuild duration rises. `NwsSkipped` and `AirNowSkipped` indicate that
the weather poller protected its publish budget. `PairRoutesUnavailable`
in transform logs and WSF/Analytics means route annotation failed.

Ingest suppresses zero-valued dimension and occasional error counters.
PollSuccess and EmptyFleet retain explicit zeros for consecutive-period
alarms. A missing sparse counter alone cannot establish poller health.

**Tail one live:**

```bash
aws logs tail /aws/lambda/wsf-prod-analytics-stats --follow --since 1h
```

**Find errors across everything in the last day** - the one command worth
memorising:

```bash
for g in $(aws logs describe-log-groups --log-group-name-prefix /aws/lambda/wsf-prod \
  --query 'logGroups[].logGroupName' --output text); do
  n=$(aws logs filter-log-events --log-group-name "$g" \
      --start-time $(( ($(date +%s) - 86400) * 1000 )) \
      --filter-pattern '?ERROR ?Traceback ?"Task timed out"' \
      --query 'length(events)' --output text)
  [ "$n" != "0" ] && echo "$g: $n"
done
```

**The structured lines.** Handlers print one JSON object per notable
event, so Logs Insights can read them as fields rather than text. Useful
starters:

```bash
# What did the nightly stats run actually publish?
aws logs filter-log-events --log-group-name /aws/lambda/wsf-prod-analytics-stats \
  --filter-pattern '"Stats"' --query 'events[-1].message' --output text

# Which vessels failed a history sweep, and why?
aws logs filter-log-events --log-group-name /aws/lambda/wsf-prod-analytics-sync \
  --filter-pattern '"HistoryFetchFailure"' --query 'events[].message' --output text
```

**Custom metrics** ride the same log lines via EMF (embedded metric
format), so a metric costs no extra API call. Four namespaces:
`WSF/Ingest`, `WSF/Notify`, `WSF/Analytics`, `WSF/Weather`. The ones
worth knowing:

| Metric | Namespace | Means |
|---|---|---|
| `PollSuccess` | WSF/Ingest | fleet polls that worked (~5,760/day at 15 s) |
| `DimsTokenChurn` | WSF/Ingest | upstream flushed its cacheflushdate but the served dim content was identical - absorbed, nothing published or invalidated. Expect ~96/day (terminals churns constantly); a sustained 0 with DimsRefreshed also 0 means the token gate stopped seeing changes at all |
| `PairDatesUnchanged` / `FaresUnchanged` | WSF/Ingest | schedule/fares token moved but the rebuilt files were byte-identical (minus volatile fields) - absorbed by the content gate, no S3 PUTs. Expect ~530/run of PairDatesUnchanged on churn runs. `PairDatesPublished` still fires at least daily via the horizon roll, which is what keeps the pairs-stale alarm fed |
| `AuthFailure` | WSF/Ingest | the 400+Message signature - the API-key canary |
| `EmptyFleet` | WSF/Ingest | upstream returned `[]` |
| `DeliveriesQueued` / `EmailsSent` | WSF/Notify | matched users handed to SQS / messages accepted by SES |
| `AlertEmailLatency` | WSF/Notify | current bulletin text observation -> SES acceptance |
| `DeliveryDuplicates` / `DeliverySuppressed` / `DeliveryUnsubscribed` / `BulletinCapped` / `DailyCapped` | WSF/Notify | queue duplicates, hygiene skips, and intentional send limits |
| `ParseMisses` | WSF/Notify | prose the parser could not decode |
| `BodyOnlyEdits` | WSF/Notify | WSF edited a bulletin's body without touching its title/one-liner. These re-notify (the email says why); watch it if riders report alert emails feeling chatty |
| `BodyResendCapped` | WSF/Notify | a body re-notification withheld because this rider already had one for that bulletin. Working as intended - one of a bulletin's three sends is the most a body may take, so a later cancellation always has a slot |
| `StatsPublished` / `StatsDataLagDays` | WSF/Analytics | the F4 freshness SLO |
| `UnmappedSlip` | WSF/Analytics | vocabulary drift, sailings in quarantine |
| `CapacityTerminalsReporting` | WSF/Analytics | how many terminals report space |


```bash
aws cloudwatch get-metric-statistics --namespace WSF/Ingest --metric-name PollSuccess \
  --start-time "$(date -u -v-1d +%Y-%m-%dT%H:%M:%SZ)" --end-time "$(date -u +%Y-%m-%dT%H:%M:%SZ)" \
  --period 86400 --statistics Sum --query 'Datapoints[0].Sum' --output text
```

**You should not need to watch any of this.** 21 alarms cover the failure
modes and email the `wsf-prod-alarms` SNS topic; the logs are for
answering *why* after an alarm says *that*. Current state:

Every alarm description answers the same questions in a fixed format
(owner's call, 2026-08-31 - "function X threw an error" tells the reader
nothing):
**Why** it fires, in data terms ("WSDOT answered 200 with an empty vessel
list for 3 straight minutes"), the **Source** (which upstream feed or which
of our Lambdas), the **Feature** it protects (F1 map, F2 sailing schedule,
F3 Ferry Alerts, F4 stats or F6 weather), the
**Severity**, and a **First stop** log group. Severity means:

- **HIGH** - riders are affected right now (stale map, alert emails not
  flowing, a lost delivery). Act on receipt.
- **MEDIUM** - the site is serving stale-but-honestly-labeled data, or will
  degrade if the condition persists. Same day.
- **LOW** - self-healing or owner-facing only; read the trace when
  convenient, escalate only if it repeats or a HIGH alarm joins it.

Keep new alarms to this format; the descriptions live next to each alarm
resource in `infra/modules/*/`. A CloudWatch description is static - it can
name the failing feed and the log line to read, but never the specific
route or boat; that lives one "First stop" away in the log group.

```bash
aws cloudwatch describe-alarms --state-value ALARM \
  --query 'MetricAlarms[].AlarmName' --output text   # empty is good
```

### Known gap: six legacy log groups never expire

`rainforest-extractor-dev-*`, `rainforest-transformer-dev-*`,
`sp-reports-processor`, `/aws/rds/instance/rainforest-db/postgresql`
(3.9 MB) and `/aws/rds/proxy/rainforest-proxy` predate this project and
have **no retention policy**, so they grow forever. Pennies today, but
they are the only unbounded storage in the account. Deleting them is a
one-liner per group when you want it done.

---

## 2. Cost

**Two budgets exist**, which is why the alert you got did not match the
project's ceiling:

| Budget | Limit | Whose |
|---|---|---|
| `My Monthly Cost Budget` | $20 | pre-existing, account-wide - **this is the one that emailed you** |
| `wsf-monthly-ceiling` | $15 | this project's, created in the bootstrap stack |

Worth deciding whether to keep both. Two budgets watching one account
means alerts fire against whichever threshold trips first, which is what
made the $20.08 email look like a project overrun when it was not.

**July 2026 actual: $20.51**, and it decomposes cleanly:

| Line | Amount | Note |
|---|---|---|
| Amazon Registrar | **$16.00** | ferrysound.com, **one-time** - will NOT recur: auto-renew disabled at retirement (2026-09-02), registration lapses 2027-07-28. soundferries.com renews ~$16 each August instead |
| Tax | $1.49 | on the above |
| S3 | $0.81 | raw archive + Parquet + serving |
| EC2-Other | $0.60 | legacy EBS, now terminated |
| Route 53 | $0.50 | hosted zone, fixed monthly |
| Secrets Manager | $0.38 | legacy `sp_api` secret, deletion scheduled |
| DynamoDB | $0.35 | |
| RDS | $0.30 | legacy, gone |
| Cost Explorer | $0.07 | the API calls behind these very commands |
| Athena | $0.01 | the whole nightly stats suite |

So **85% of the bill was the domain**, and roughly $1.28 more was legacy
cruft that is now cleaned up (the last three days show EC2-Other at
$0.006 and RDS at zero).

**The real run-rate**, which is what to watch:

```bash
aws ce get-cost-and-usage --region us-east-1 \
  --time-period Start=$(date -u -v-14d +%Y-%m-%d),End=$(date -u +%Y-%m-%d) \
  --granularity DAILY --metrics UnblendedCost \
  --query 'ResultsByTime[].[TimePeriod.Start,Total.UnblendedCost.Amount]' --output text
```

Baseline before M4 was **$0.04/day**. The 07-30 and 07-31 spikes ($1.03,
$0.53) were the 24-year backfill, ten full transform runs and repeated
Athena suites - one-time build cost, not run-rate.

**November 2026 baseline** was $5.00 for the account, including $2.24
CloudWatch and $1.83 S3. Check monthly spend after deployment before
claiming savings. The following August figures are historical.

**Expect August around $2.50-3.00** was this section's original estimate,
and August proved it wrong - actuals through Aug 14 ran ~$0.47/day, then
~$0.90/day, forecasting ~$21 for the month. Three findings (2026-08-15):

1. **CloudFront invalidations, ~$0.50/day from Aug 11.** The dims
   refresher trusted the terminals cacheflushdate token, which WSDOT
   flips on essentially every poll, so it republished and invalidated
   `/data/terminals.json` 96x/day since launch (~Jul 28). July hid it
   inside the 1,000 free invalidation paths; August burned through them
   on the 10th. Fixed by the content-hash gate in `dims.py` (see
   `DimsTokenChurn` above): invalidations now happen only on real
   content changes. Expected steady state: ~0.
2. **S3 Tier-1 requests, ~$0.33/day** (~66k PUT-class requests/day from
   the pollers) - roughly 23x this section's "$0.43/mo" estimate.
   The schedule content gate and batched fleet archive have since reduced writes.
3. **DynamoDB writes** were ~$0.145/day (~21 vessels x 5,760 polls) and were
   described here as "the realtime map's design cost, not a defect". That was
   wrong: the map never read them. The FLEET#/VESSEL# partition was retired
   on 2026-08-24 (ADR-0005, amended) after an audit found no production
   reader. Expect the DynamoDB line to fall by ~99%. **Also protect the raw
   archive from blanket expiry**: raw/vessellocations/ and
   raw/terminalsailingspace/ are the only position and capacity history that
   exists - upstream cannot serve past values - and they are the substrate
   for future wait-time modelling.

The estimate includes $0.50 for the hosted zone, ~$0.04 for Athena and
~$1.10 for 21 CloudWatch alarms assuming 10 free and $0.10 per additional alarm.

**Alarm cost is not the reason to delete an alarm.** At a dime each,
the question is always signal, never spend. An earlier version of this
section flagged `stats-data-lag` and `analytics-empty-night` as
"trimmable, partly covered by `stats-not-fresh`" - re-reading their
definitions on 2026-08-22 says otherwise, and they stay. `stats-not-fresh`
only asks "did we publish"; the other two catch the cases where
publishing SUCCEEDS on rotten evidence (transform behind by >2 days;
every vessel returning zero history rows). Those are silent-failure
detectors of exactly the class this project fears most, and neither has
ever fired falsely. What DOES justify surgery is noise: see
`weather-degraded` below.

**By service, this month:**

```bash
aws ce get-cost-and-usage --region us-east-1 \
  --time-period Start=$(date -u +%Y-%m-01),End=$(date -u -v+1d +%Y-%m-%d) \
  --granularity MONTHLY --metrics UnblendedCost \
  --group-by Type=DIMENSION,Key=SERVICE \
  --query 'ResultsByTime[0].Groups[].[Keys[0],Metrics.UnblendedCost.Amount]' --output text
```

---

## 3. User activity

Use Sound Ferries GA4 Realtime for consenting visits and events. Use the
linked Search Console for search impressions and clicks. For missing events,
check the deployed measurement ID, consent and outgoing collection requests
using the [GA4 verification steps](../features/google-analytics.md).
CloudFront access logging remains off. The [old private event archive](../features/site-analytics.md)
is historical only.

### What you can see today

**Aggregate CloudFront metrics** (free, no logging required, ~5 min
delay). Request volume is a real usage signal even without identities:

```bash
DIST=E1ZEOCBXLOJE3Z
aws cloudwatch get-metric-statistics --region us-east-1 --namespace AWS/CloudFront \
  --metric-name Requests --dimensions Name=DistributionId,Value=$DIST Name=Region,Value=Global \
  --start-time "$(date -u -v-7d +%Y-%m-%dT%H:%M:%SZ)" --end-time "$(date -u +%Y-%m-%dT%H:%M:%SZ)" \
  --period 86400 --statistics Sum \
  --query 'sort_by(Datapoints,&Timestamp)[].[Timestamp,Sum]' --output text
```

Recent: 1,168 requests on 07-28, 3,428 on 07-29, 10,599 on 07-30 - though
much of that is me testing, and an ambient tab polling `/data/fleet.json`
every 12 s generates ~7,200 requests/day on its own. **Request counts are
not people.** Other useful metrics on the same dimension:
`BytesDownloaded`, `4xxErrorRate`, `5xxErrorRate`, `CacheHitRate`.

**Accounts and subscriptions** are countable because they are ours:

```bash
aws cognito-idp describe-user-pool --user-pool-id us-west-2_Rvw5RQOP0 \
  --query 'UserPool.EstimatedNumberOfUsers' --output text          # currently 1 (you)

aws dynamodb scan --table-name wsf-prod-hot \
  --filter-expression "begins_with(SK, :s)" \
  --expression-attribute-values '{":s":{"S":"SUB#"}}' \
  --select COUNT --query 'Count' --output text                      # currently 2
```

**Delivery health** stands in for engagement on the alerts side:
`DeliveriesQueued`, `EmailsSent`, `AlertEmailLatency`, the delivery
queue's oldest-message and DLQ alarms, and the SES bounce/complaint path
via `wsf-prod-notify-suppress`. A DLQ message contains the complete
matched-delivery contract and remains available for 14 days; inspect the
delivery Lambda error first, then use SQS DLQ redrive to return it to the
source queue after fixing the cause.

---

## History

- 2026-12-27: Retired the custom visitor pipeline, dashboard and two alarms.

- 2026-08-01: written after the July budget alert, with the two-budget
  discrepancy and the disabled access logging both surfaced as findings.
- 2026-08-03: section 3 rewritten - homegrown site analytics shipped
  (`docs/features/site-analytics.md`, ADR-0007), so "almost no user
  activity is measurable" is no longer true.

### Kitsap

EventBridge Scheduler invokes `wsf-prod-ingest-kitsap-review` at 09:05
Pacific Dec 30, 2026 through Jan 5, 2027 inclusive. Each SNS digest to
`wsf-prod-alarms` covers 24 hours ending at 09:00 Pacific with five
minutes for log delivery. The Jan 5 digest also scans all seven days.
The schedule expires automatically. No laptop, storage bucket, new
subscriptions or extra tracker calls are required. Review output is in
`/aws/lambda/wsf-prod-ingest-kitsap-review` for 30 days. Check Scheduler
delivery errors if there is no invocation. Lambda retries twice and
routes exhausted async failures to the same topic. Delivery is at least once.

Fleet and alerts count minutes with successful publications. Trip feed
counts successful reads. Coverage checks include idle minutes. Compare
distinct Pacific date, route and trip within each block, and count a
trip-minute once when either poll in that minute confirms. The final
week deduplicates sailings crossing a daily cutoff. Missing logs can
hide sailings. A cancellation descriptor can repeat outside the active
window. KitsapExcluded records the windows suppressed at poll time by
a notice or dated cancellation, including Kingston. Its minute count
shows partial coverage on deployment day. The anonymous checks expect
404 for all three CDN keys and 401 for access and all three API files.
These checks do not exercise authenticated UI or infer whether a boat ran.

The daily Lambda evaluates the same CloudWatch records before sending the
digest. No local agent or inbox access is involved. Unexpected anonymous
HTTP results take subject priority (Check access). Review needed flags
five or more missing minute records per stream over the day, any failed
assignment or continuity lookup, unresolved tracker, rejected vessel
change or geography, or at least 5% stale GPS with 20+ samples. For each
rotation flag below 80% confirmation across 20+ observed trip-minutes or
a trip with zero confirmations across at least five observed minutes.
These are beta triage thresholds. Investigate the matching KitsapCoverage,
KitsapIdentity and KitsapRejected logs before drawing service conclusions.
The final email evaluates that day and includes the full weekly totals.

To preview without sending SNS, invoke the review synchronously with
`{"preview":true,"scheduled":"2027-01-05T17:05:00Z"}` for the final
period or supply an earlier scheduled instant for a daily report.

WSF/Ingest KitsapScheduleOK is emitted after the hourly S3 publication.
Three missed hours alarm. Inspect /aws/lambda/wsf-prod-ingest-kitsap-schedule
and run the [local validation](../features/kitsap-fast-ferries.md).
KitsapShortHorizon warns when fewer than 14 days remain. Check upstream
feed_info before assuming a holiday or service gap.

KitsapAlertsOK monitors publication of fresh GTFS-RT service alerts. Ten
missed minutes alarm. In /aws/lambda/wsf-prod-ingest-kitsap-realtime,
KitsapSample logs list Fast Ferry route, trip, vehicle ID, timestamp and
speed in m/s (vehicles only). Compare operating weekdays to GTFS and
check unmatched trips and freshness before enabling any map features.

KitsapFleetOK tracks publication of /data/kitsap/fleet.json. Five missed
minutes alarm independently of alerts. Check the minute poller's
KitsapSample vehicles log for new tracker codes before expanding the
allowlist. Zero matched vessels can be normal outside operating hours.

On first deployment, check the previous CloudWatch state and compare
the transition time with the first successful S3 write. New gap alarms
can count periods before creation as misses. Confirm the corresponding
OK metric and a fresh object before treating a startup email as resolved.

For fresh vehicle reports on routes 400 through 405, the minute poller
emits two WSF/Ingest counts before location checks and deduplication.
KitsapUnresolvedIdentity counts unknown or conflicting identities.
KitsapLabelRecovery counts unfamiliar or absent IDs resolved by label.
Both emit zero on clean reads. Counts are records, not unique vessels.
Unassigned vehicles and trip updates do not establish Fast Ferry identity.

The wsf-prod-kitsap-unresolved-identity alarm sends SNS on entry to
ALARM when unresolved reports occur in three of five minutes. Missing
samples do not trigger this alarm. The fleet gap alarm covers silence.
Search the realtime Lambda logs for KitsapIdentity. Inspect ID, label,
result, route, trip and fix time. Verify aliases against the fleet,
never by terminal alone. Add a regression for each confirmed code,
then check fresh fleet.json and both metrics after deployment.

KitsapAssignmentLookupFailed checks the timetable read every minute. Three failed minutes in five trigger
wsf-prod-kitsap-assignment-lookup. Check schedule.json checked time,
Pacific date coverage and s3:GetObject for this key. KitsapUnverifiedTrip logs rejected claims
with route, trip, start date, vehicle and GPS time. Expect old trips
during layovers. KitsapSample appends vehicle label, start date and
numeric schedule relationship after speed. Null speed means unavailable.
KitsapTripConflict reports multiple distinct vessels claiming one trip in
a snapshot. Inspect their latest fixes before attributing service.

KitsapTripsOK measures the trip read separately. KitsapActiveTrips and
KitsapUnconfirmedTrips count scheduled crossings at each poll excluding
confirmed suspensions and dated cancellations. During a renewal gap,
one fresh undated cancellation matching a previously suspended direction
and the active trip logs KitsapPending separately and omits just those
minutes from the assignment denominator. Check KitsapResumed for the
direction, trip and fix time that cleared the warning. If alerts stop
publishing, check s3:GetObject on data/kitsap/alerts.json before retrying.
A failed history read preserves the previous snapshot. Zero active trips can
also mean the timetable lookup failed. Check that metric first. Known
coverage gaps do not page operators. Use CloudWatch Logs Insights over
one Pacific service day to find completely uncovered rotations.

```
fields @message
| filter @message like /KitsapCoverage/
| parse @message /KitsapCoverage (?<payload>.*)/
| fields jsonParse(payload) as report
| stats count(*) as minutes by report.block, report.route, report.trip, report.confirmed
```

KitsapObservation logs decoded ferry entities including stop updates and
unassigned known boats. Compare source timestamps and descriptors before
attributing an assignment. Unrecognized unassigned vehicles without a
ferry trip cannot be distinguished reliably from buses.

### Kitsap beta quality

The realtime poller reads the previous fleet snapshot once per minute.
KitsapContinuityLookupFailed counts lost reads. Check the bucket policy
and the latest fleet object before attributing those gaps to the operator.
KitsapVesselChange counts rejected switches and KitsapGeographyRejected
counts implausible position or direction. Search KitsapRejected for the
service date, route, trip, tracker name, reason and previous boat.
KitsapInferredRoute counts estimates, logged as KitsapInferred with the
boat, direction and GPS timestamp. Count distinct trips separately from
minute samples. An inferred movement may be a repositioning run.

Monitor WSF/Ingest via wsf-read-only. Compare KitsapCoverage confirmed
minutes per block with KitsapObservation and both upstream timestamps.
Exclude holidays and confirmed closures. Use the private API to check
the signed-in display. Anonymous requests to the old data URLs must
fail. No extra SNS notifications for routine uncertainty.

## Support inbox

For wsf-prod-inbox-errors, check /aws/lambda/wsf-prod-inbox and SES sending health. Raw mail in the dedicated private bucket expires after seven days. Investigate failures before expiry and check the operator inbox for duplicates before retrying. Never log message bodies, contact addresses or reply links. See [rider support](../features/support.md).

## Crawler requests

[Monitoring scope](../features/crawler-monitoring.md). CloudFront Functions write exclusively in us-east-1. The owner authorized wsf-read-only in that region specifically for these logs. Select the last seven complete Pacific days in CloudWatch Logs Insights for /aws/cloudfront/function/wsf-prod-index-rewrite and run

```
parse @message /sf-crawler (?<agent>[a-z-]+) (?<page>[^\s]+)/
| filter ispresent(page) and agent != "soundferriesprobe"
| stats count(*) as requests by agent, page
| sort requests desc
```

For a delivery check, request /robots.txt with user agent SoundFerriesProbe/1.0. Allow several minutes. Exclude probes from reporting. If access fails report unknown.

## Public ferry MCP

Check AWS/Lambda Errors, Throttles, Duration and ConcurrentExecutions for
`wsf-prod-mcp` and its 14-day log group `/aws/lambda/wsf-prod-mcp`. API Gateway
429s can precede a Lambda invocation. A protocol response may be HTTP 200
with isError set. Verify tools/list, then list_routes and check_crossing
through Inspector. A missing alert snapshot should report unavailable coverage.
Revert the MCP route change through the infrastructure pipeline to withdraw it
without changing the underlying public snapshots.

Open the [Sound Ferries MCP dashboard](https://us-west-2.console.aws.amazon.com/cloudwatch/home?region=us-west-2#dashboards/dashboard/Sound-Ferries-MCP)
with a CloudWatch console login. Default range is seven days. See
[usage definitions](../features/mcp-usage.md) before interpreting agent share
or network counts. Both application and gateway logs retain 14 days.
Queries run on each refresh. No history is backfilled.

- Use the explorer and a separate MCP client to run one lookup each. Check
  channel, app and tool in the dashboard, allowing for log delivery. Test
  traffic counts. Do not flood production to trigger throttling.
- Gateway429 counts MCP HTTP 429s in /aws/apigateway/wsf-prod-status. Check
  reason and route before changing shared limits. ToolErrors includes
  protocol and validation failures even when HTTP succeeds. Use the dashboard's
  tool error tables to separate invalid requests from upstream_data and
  internal_error before diagnosing a service incident. Older events appear
  as unclassified. Protocol failures remain in the tool usage table. Neither metric
  emits samples when there are no matches.
- The four wsf-prod-mcp alarms use two of three five-minute intervals, with
  at least one gateway 429, Lambda error or Lambda throttle per interval, or
  at least five tool errors per interval. Check upstream snapshots and
  validation before increasing capacity. Missing periods are not breaches.
- For collection gaps check the packaged country archive and the function's
  GetParameter grant on /wsf/prod/mcp/network-key. Never print the key.
  A malformed request can also produce an unclassified event.
