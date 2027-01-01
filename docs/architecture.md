# Architecture

Living document - updated every time deployed infrastructure changes
(CLAUDE.md mandate). Decisions behind the shapes: [ADR-0001](adr/0001-architecture-cost-bakeoff.md)
(serverless lakehouse), [ADR-0003](adr/0003-tile-hosting.md) (tiles),
[ADR-0004](adr/0004-state-backend-and-ci.md) (state + CI).

## Local development

The [local MCP server](features/local-mcp.md) uses the same read-only Python tools as the hosted endpoint. Only the hosted server records [operational usage](features/mcp-usage.md).

```mermaid
flowchart LR
    Host[Inspector or desktop host] <-->|stdio| Local[Local Python MCP server]
    Local -->|HTTPS GET| Public[Public CloudFront pairs, schedules and alerts]
```

## Deployed today (M0 skeleton + M1 map + M2 trip planner + M3 alerts + M4 analytics + site analytics)

```mermaid
flowchart LR
    KT[Kitsap GTFS] --> KTS[Hourly schedule Lambda] -- kitsap/schedule.json --> DATA
    KTA --> KLOG[CloudWatch poller logs]
    KCRON[Bounded EventBridge schedule] --> KREV[Daily beta review Lambda]
    KLOG --> KREV --> KOPS[Operations SNS email]
    KREV -->|Anonymous status checks| CF
    KREV -->|Anonymous status checks| SUBAPI
    KTA --> KID[Unresolved Fast Ferry identities] --> KAL[CloudWatch alarm and SNS]
    KTR[Kitsap positions, trips and alerts] --> KTA[Minute poller] -- Kitsap alerts and fleet snapshots --> DATA
    DATA -->|Read timetable, previous fleet and directional closure history| KTA
    KTBOATS[Fast Ferry catalog and profiles] --> WEB
    Assist[AI assistants and MCP explorer] -->|Streamable HTTP| MCPAPI[API Gateway /mcp]
    MCPAPI -->|Stage status and route templates| ApiStatus[14-day API status log]
    ApiStatus --> MCPDash[CloudWatch MCP dashboard and alarms]
    MCPKey[SSM network key] --> MCPLambda
    MCPLambda -->|Bounded labels and weekly network groups| MCPLog[14-day MCP usage log]
    MCPLog --> MCPDash
    MCPDash -->|Alarms| MCPOps[Operations SNS topic]
    MCPAPI --> MCPLambda[Stateless Sound Ferries Lambda]
    MCPLambda -->|Public schedule and alert snapshots| CF
    WSF[WSDOT Ferries API]
    U([Rider's browser])
    U --> TOUR[Local tour dismissal flag]
    PAIRS[Generated terminal pairs] --> DIRECTORY[Static route links and sitemap] --> WEB
    OSM[Local Washington OSM extract] --> EXTRACT[Offline route, building section and street extractors]
    EXTRACT --> CROSS[Regional terrain, terminal streets and 19 WSF and 3 Fast Ferry courses]
    KTBOATS --> CAT[Procedural passenger catamarans] --> SCENE
    DATA -->|Private Kitsap snapshots| SUBAPI
    SUBAPI -->|Verified owner only| FOLLOW
    SUBAPI -->|Beta schedules and alerts| U
    PAIRS --> LEGS[WSF terminal pair and vessel selection]
    LEGS --> SCENE
    CROSS --> SCENE[Browser WebGL 2 crossing or illustrated fallback] --> U
    CF -->|Optional fleet.json| FOLLOW[Browser route projection] --> SCENE
    CLOCK[Pacific time] --> SCENE
    MODEL[Local class profiles and vessel IDs] --> SCENE
    CARD[Map vessel card] -->|Route, vessel ID and preview or live mode| SCENE

    subgraph ingest [Ingestion - live]
        EB[EventBridge Scheduler<br/>1 min + 15 min] --> POLL[Lambda poller<br/>4x15s loop]
        EB --> DIMS[Lambda dims refresher<br/>cacheflushdate-gated]
        EB --> SCHED[Lambda schedule refresher<br/>token + horizon gated, 15 min]
        EBWX[EventBridge rate 30 min] --> WX[Lambda weather poller<br/>NWS 19 cells + AirNow 6 areas] -- weather.json --> DATA
        EB --> AL[Lambda alerts poller<br/>watermark-gated, 1 min]
        AL -- "on change: today-refresh" --> SCHED
        AL -- "on change: full slim feed" --> NOTIF[Lambda notifier<br/>diff + match]
        NOTIF --> NQ[SQS delivery queue<br/>retry + DLQ]
        NQ --> NDEL[Lambda delivery<br/>caps + post-SES SENT record]
        NDEL --> SES2[SES soundferries.com] --> SUBS([Alert subscribers])
        SES2 -- bounce/complaint --> SUP[Lambda suppress]
    end

    subgraph analytics [Analytics - live, M4]
        EB2[EventBridge Scheduler<br/>03:30 PT + 1 min + 05:15 PT] --> SYNC[Lambda history sync<br/>7-day window, per-vessel isolation]
        EB2 --> CAP[Lambda capacity poller<br/>terminalsailingspace, 24/7<br/>archives + publishes capacity.json]
        SYNC -- "touched years" --> XF[Lambda transform<br/>dedup + Pacific service year]
        XF -- "on success" --> ST[Lambda stats<br/>Athena suite + reconciliation]
        EB2 -. "05:15 catch-up" .-> ST
    end

    subgraph siteanalytics [Site analytics - live]
        PUBLIC([Public pages with consent]) -- "Opt-in campaign, page and rider events" --> GA4[Google Analytics 4]
        SC[Search Console] --> GA4
    end

    subgraph usw2 [AWS us-west-2]
        DDB[(DynamoDB wsf-prod-hot<br/>metadata + subscriptions + delivery state)]
        RAW[(S3 raw archive<br/>gzipped NDJSON by fetch-time<br/>+ analytics/history Parquet)]
        GLUE[Glue catalog<br/>partition projection 2002-2035] --> ATH[Athena<br/>workgroup, 2 GB cutoff]
        DATA[(S3 data bucket<br/>fleet.json + dims)]
        WEB[(S3 web bucket<br/>Next.js static export + fleet SVGs)]
        ASSETS[(S3 map-assets bucket<br/>style + glyphs + sprites<br/>+ WSDOT class drawings)]
        TILES[(S3 tiles bucket<br/>wa.pmtiles)]
        TLAMBDA[Protomaps Lambda<br/>tiles fallback]
        AGW[API Gateway HTTP<br/>api.soundferries.com]
    end

    subgraph edge [Global edge]
        CF[CloudFront soundferries.com]
        CF -->|Recognized crawler and public page| CRAWL[CloudWatch Logs us-east-1, 30 days]
    end

    WSF --> POLL
    WSF --> DIMS
    WSF --> SCHED
    WSF --> AL
    POLL --> DDB
    POLL --> RAW
    POLL -- every poll --> DATA
    DIMS --> DATA
    DIMS -. "force-rebuild lever" .-> DATA
    SCHED -- tokens and publish hashes --> DDB
    NOTIF --> DDB
    NDEL --> DDB
    SCHED --> RAW
    SCHED -- "pairs index + 532 day files + fares" --> DATA
    AL --> RAW
    AL -- alerts.json --> DATA
    WSF --> SYNC
    WSF --> CAP
    SYNC --> RAW
    CAP --> RAW
    CAP -- capacity.json --> DATA
    XF -- "year=YYYY/part-0.parquet" --> RAW
    RAW --> GLUE
    ATH --> ST
    ST -- "stats/summary.json + 38 pair files" --> DATA
    U -- HTTPS --> CF
    CF -- default --> WEB
    CF -- "/data/* (5-300s TTL)" --> DATA
    CF -- "/assets/*" --> ASSETS
    CF -. "/tiles/* (fallback)" .-> TLAMBDA --> TILES
    U -- HTTPS --> AGW
    U -->|Feedback, owner replies, account deletion| AGW
    SUBAPI -->|Delete identity| COG[Cognito]
    MAIL[hello and alerts] --> SESIN[SES receiving] --> INBOX[Private S3 seven days]
    SESIN --> FORWARD[Inbox Lambda]
    INBOX --> FORWARD --> DDB
    FORWARD --> OUTMAIL[SES support mail]
    SUBAPI --> OUTMAIL --> OPSMAIL[Operator or confirmed reply recipient]
    AGW --> SUBAPI[Lambda subscriptions] --> DDB
    U -.-> PUBLIC
    OFM[OpenFreeMap tiles] -.-> U
```

The web app (soundferries.com): Next.js static export, MapLibre GL on the
forked positron style (self-hosted at `/assets/style/positron-v1.json`),
fleet polled from `/data/fleet.json` every ~12 s, four vessel states,
`/ambient` wall mode with wake lock + daily reload, and the M2 trip
planner: `/trip` picker + 38 pre-rendered pair pages joining the fleet
snapshot to pair-day files client-side (ADR-0005 - no API in the hot
path). Deploys via `web-deploy.yml` two-pass sync + invalidation. Tiles
come from the OpenFreeMap public instance; the PMTiles fallback behind
`/tiles/*` is the tested escape hatch (ADR-0003 as amended).

Kitsap alarms cover schedule, alert and fleet publication gaps, short
schedule horizon and unresolved vehicle identities. They use the same
`wsf-prod-alarms` SNS topic as the other services. Core ingest (8):
poller-gap (the SLO alarm), auth-failure (400+Message canary),
empty-fleet, four Lambda-error alarms, and pairs-stale. Notify (4):
notifier-errors, delivery-errors, delivery-stale, and delivery-DLQ.
Analytics (7): stats-not-fresh (the F4 freshness SLO - missing data
breaches), stats-data-lag, unmapped-slip, history-failures, empty-night,
and Lambda-error alarms for transform and stats. Weather (2) covers publish-stale and degraded.
Account-level
(bootstrap stack): Terraform state bucket with native lockfile, GitHub
OIDC provider, plan/apply CI roles, $15 budget with three email
notifications.

## Product data model (ERD start - grows with each milestone)

**DynamoDB `wsf-prod-hot`** (single table, generic PK/SK, on-demand):

| Item | PK | SK | Content |
|---|---|---|---|
| Poll health | `META` | `POLLER#vessellocations` | last_success/attempt, polls ok/failed, last_error |
| Refresh tokens | `META` | `CACHEFLUSH#vessels\|terminals\|schedule\|fares` | opaque cacheflushdate token |
| Pairs horizon | `META` | `HORIZON#pairs` | last published horizon window |
| Alerts watermark | `META` | `ALERTS#watermark` | `d:<digest>` over (id, published_ms, text_hash, body_hash) - moves on any appearance, edit (body included), or withdrawal |
| Publish hashes | `META` | `PUBLISHHASH#v1` | Current schedule, index, adjustments and fare content hashes. Expired schedule dates pruned on refresh. |
| Bulletin state (M3) | `ALERTS` | `BULLETIN#<id>` | first_seen_ms, text_hash (notification key: title+text, pinned), body_hash (metered; a change re-notifies with the email saying why, since 2026-09-04), gone_at; notifier-owned diff state |
| Subscriptions (M3) | `USER#<sub>` + `ROUTE#<rid>` mirror | `SUB#...` | pair, window, email; TransactWrite pairs |
| Send records / caps (M3) | `USER#<sub>` | `SENT#<bulletin>` / `NOTIF#<date>` | recorded after SES accepts; last_hash holds send_hash (text+body) for per-send-version dedup, body_sends bounds body re-notifications, + daily caps |
| Support | `REPLY#<id>` / `SUPPORT#<hour>` / `INBOUND#<hour>` | `TO` / scope | recipient ticket and abuse counters with TTL |
| Deletion | `USER#<sub>` | `DELETING` | short-lived subscription write barrier |
| Suppression (M3) | `EMAIL#<email>` | `SUPPRESS` / `USER` | complaint/bounce hygiene + email->user pointer |

**Public snapshot contract** (`/data/fleet.json`, versioned `"v": 1`, ADR-0005):
`generated_at` + per vessel `{id, name, lat, lon, speed, heading, state[underway|docked|yard|stale], insvc, age_s, dep, arr, left, eta, eta_basis, sched, routes, pos}`.
Dims: `/data/vessels.json` (class/capacity/years, plus `drawing` -> the
mirrored WSDOT class profile at `/assets/vessels/<class-slug>.png`),
`/data/terminals.json` (20 real + synthetic Eagle Harbor 122). The map
draws terminals from this dim, filtered to the pairs index's live network,
so a retired terminal (Sidney B.C.) stays in the record without appearing
on a map of where you can catch a boat today.

Class slugs come from `ClassName`, never `PublicDisplayName`: `Issaquah`
and `Issaquah 130` share a display name and have different drawings, so a
display-name key merges two classes. The frontend uses the slug in the
legacy drawing URL to select a reusable `/fleet-art/<class-slug>.svg`
from the web export. The mirror remains available to older clients.

The dims refresher is token-gated on `cacheflushdate`; `{"mode":
"force-rebuild"}` is the lever for shipping a CONTRACT change when
upstream has no reason to flush.

**M2 trip contracts** (all `"v": 1`, ADR-0005 extension; details in
[trip-planner.md](features/trip-planner.md)): `/data/pairs/index.json`
(38 pairs + horizon), `/data/pairs/{dep}-{arr}/{date}.json` (14-day
window, `depart_ms` = the verified fleet join key),
`/data/fares/{dep}-{arr}.json` (LineItemLookup-resolved),
`/data/alerts.json` (watermarked), `/data/adjustments.json` (per-date
timeadj expansion; its /calendar page was removed 2026-08-19, pair-day
notes still consume the upstream). Pair-day files expire from the bucket
after 30 days.

**Raw archive** (`wsf-prod-raw-*`): `raw/<dataset>/dt=YYYY-MM-DD/HHMM.ndjson.gz`
partitioned by fetch-time UTC; the replayable ground truth for M4.

**M4 analytics store** (same bucket, `analytics/` prefix - derived, always
rebuildable from raw). Details and honesty rules in
[stats.md](features/stats.md).

`analytics/history/year=YYYY/part-0.parquet` - zstd, ONE file per year,
same-key overwrite (S3 PUTs are atomic and strongly consistent; a second
versioned file would double-count under partition projection). Year is the
**Pacific wall-clock service year**, so a 23:00 New Year's Eve sailing
belongs to the year the rider sailed it.

| Column | Type | Notes |
|---|---|---|
| `vessel_name` | string | the join key; VesselId in vesselhistory is corrupt |
| `departing_terminal_id` / `arriving_terminal_id` | int32 | via `wsf_core.slips`; the PRIMARY stats dimension |
| `route_id` | int32, nullable | best-effort annotation from the live pairs index |
| `service_date` | date32 | Pacific |
| `depart_hhmm_local` | string | Pacific; slot identity is (dep, arr, HH:MM) |
| `scheduled_depart` / `actual_depart` | timestamp ms | UTC-naive; null actual keeps the row with null delay |
| `delay_min` | float32 | actual - scheduled; negative means early |

No `cancelled` column: vesselhistory has no such flag, so the column could
only ever hold a hardcoded `false` published as fact. Cancellation is a
scheduled-vs-sailed reconciliation instead (`reconcile.py`, from
2026-07-29).

`analytics/quarantine/dt=.../HHMMSS.ndjson.gz` - rows that could not join,
with a reason. Current residue: 119,579 `null_slip` (2.95%, a COVID-era
cluster), **zero** `unmapped_slip`.

**Catalog**: Glue database `wsf_prod_analytics`, EXTERNAL_TABLE `history`,
partition projection `year` 2002-2035 (no crawler, no partition metadata to
drift). The location template must match the prefix byte for byte - a
mismatch returns zero rows silently. Athena workgroup
`wsf-prod-analytics` enforces the result location and a 2 GB scan cutoff.

**M4 stats contracts** (`"v": 1`): `/data/stats/summary.json` (system
windows, 24-year `by_year`, `by_month`, per-vessel table, superlatives,
coverage + thin days, cancellations) and `/data/stats/pairs/{dep}-{arr}.json`
(pair headline, `slots[]` with `basis`/`primary`/`slot_window`/`all_time`,
`seasons[]`, cancellations). Keyed by terminal ID so a rename never breaks a
file name. `/data/capacity.json` (minute-fresh, pair-keyed drive-up space +
`reporting_terminals`, so absence is distinguishable from fullness).

Scale as of 2026-07-30: **3,493,725 sailings, 2002-03-01 to 2026-07-30, 30
vessels, 25 partitions, ~46 MB Parquet**; a full nightly Athena suite scans
~237 MB (~$0.0012).

**Visitor analytics** uses [GA4](features/google-analytics.md) directly.
The [retired event archive](features/site-analytics.md) has no active writers.

## Deploy pipeline

```mermaid
flowchart LR
    DEV([PR branch]) -- "pull_request" --> PLAN[GitHub Actions<br/>fmt / validate / tflint<br/>+ read-only plan]
    PLAN -- "OIDC: wsf-github-plan<br/>(ReadOnlyAccess)" --> AWS1[(AWS)]
    DEV -- merge --> MAIN([main])
    MAIN -- web changes --> BUILD[Static export and tests]
    DAILY[Daily 08:23 UTC] --> BUILD
    PAIRDOC[Public schedule JSON] --> BUILD
    BUILD --> DEPLOY[S3 web and CloudFront invalidation]
    DEPLOY --> VERIFY[Verify public timetable hashes and key]
    VERIFY -- changed route URLs --> INDEXNOW[IndexNow]
    MAIN -- push --> APPLY[GitHub Actions<br/>re-plan + apply, serialized]
    APPLY -- "OIDC: wsf-github-apply<br/>(pinned to refs/heads/main)" --> AWS2[(AWS envs/prod)]
```

Bootstrap is applied only locally by a human - CI never manages its own
credentials or state bucket.

## Target state (decided in ADR-0001, lands M1-M4)

```mermaid
flowchart TB
    WSF[WSDOT Ferries API]

    subgraph ingest [Ingestion - M1]
        EB[EventBridge Scheduler] --> POLL[Lambda pollers]
    end

    subgraph hot [Hot path]
        DDB[(DynamoDB<br/>single-table hot state)]
    end

    subgraph cold [Analytics path]
        RAW[(S3 raw archive)]
        PQ[(S3 partitioned Parquet)]
        GLUE[Glue catalog] --> ATH[Athena]
        MAT[Nightly materialization<br/>Lambda]
    end

    subgraph serve [Serving]
        AGW2[API Gateway HTTP] --> API[Lambda API]
        CF2[CloudFront] --> WEB2[(S3 web - Next.js static)]
    end

    WSF --> POLL
    POLL --> DDB
    POLL --> RAW
    RAW --> PQ --> GLUE
    ATH --> MAT --> DDB
    API --> DDB
    COG[Cognito - M3] -.auth.-> API
    SES[SES email alerts - M3] -.-> USERS([Subscribers])
    DDB -.alert eval.-> SES
```

## ERD

The tour adds only a browser-local preference. It has no database entity
or relationship to an account. The sitemap and directory
reuse the existing directional pairs.


**Source data ERD** (WSDOT API, as-is): `api-exploration-wsdot-ferries/report.html`, ERD tab.

**Product data model.** The logical entities, independent of where each is
stored (DynamoDB items, Parquet columns and published JSON all appear here;
the storage map follows the diagram).

```mermaid
erDiagram
    MCP_USAGE {
        datetime observed_at
        string operation
        string channel
        string app
        string countryCode
        string weekUtc
        string networkToken
        string tool
        string intent
        string crossing
        string outcome
        string errorCode
        int elapsedMs
    }
    API_STATUS {
        string requestId
        string route
        string status
        string reason
    }
    PUBLIC_PAGE ||--o{ CRAWLER_REQUEST : requested
    CRAWLER_REQUEST {
        datetime observed_at
        string agent
        string page
    }
    SUPPORT_MESSAGE ||--o| REPLY_TICKET : allows
    REPLY_TICKET {
        string ticket PK
        string recipient
        int expires_at
    }
    SUPPORT_COUNTER {
        string hour PK
        string scope SK
        int attempts
        int expires_at
    }
    ACCOUNT_DELETION {
        string subject PK
        int expires_at
    }
    KITSAP_DESIGN ||--o{ KITSAP_VESSEL : describes
    KITSAP_VESSEL ||--o| KITSAP_POSITION : reports
    KITSAP_SERVICE |o--o{ KITSAP_POSITION : assigned
    KITSAP_TRIP |o--o{ KITSAP_POSITION : validates
    SCENIC_COURSE |o..o{ KITSAP_SERVICE : depicts
    KITSAP_DESIGN ||..|| CATAMARAN_PLAN : shapes
    KITSAP_TRIP ||--o| KITSAP_MOVING_CLAIM : retains
    KITSAP_VESSEL ||--o{ KITSAP_MOVING_CLAIM : identifies
    KITSAP_POSITION ||--o| KITSAP_INFERRED_DIRECTION : suggests
    KITSAP_TRIP ||--o{ KITSAP_COVERAGE_SAMPLE : observed
    KITSAP_COVERAGE_SAMPLE }o..o{ KITSAP_REVIEW : summarizes
    KITSAP_BLOCK |o--o{ KITSAP_TRIP : groups
    KITSAP_TRIP |o--o{ KITSAP_UPDATE : corroborates
    KITSAP_SERVICE ||--o{ KITSAP_TRIP : schedules
    KITSAP_SERVICE ||--o| KITSAP_SUSPENSION : retains
    KITSAP_SUSPENSION {
        string route PK
        string title
        string body
        int lastReported
        int alertExpiresAt
        int estimatedRestoration
    }
    KITSAP_SERVICE }o--|| KITSAP_DOCK : departs
    KITSAP_SERVICE }o--|| KITSAP_DOCK : arrives
    KITSAP_SERVICE ||--|| KITSAP_FARE : charges
    SCENIC_COURSE ||--|{ COURSE_POINT : follows
    SCENIC_COURSE ||--|| COAST_FIELD : samples
    SCENIC_COURSE ||--o{ WATERFRONT_FOOTPRINT : depicts
    VESSEL_CLASS ||--o{ VESSEL : "groups"
    VESSEL ||--o{ FLEET_FIX : "reports"
    CLASS_PROFILE |o..o{ VESSEL : "selects by drawing slug"
    SCENIC_COURSE |o..o{ FLEET_FIX : "projects in memory"
    VESSEL ||--o{ SAILING_ACTUAL : "sailed (joined BY NAME)"
    TERMINAL ||--o{ PAIR : "departs"
    TERMINAL ||--o{ PAIR : "arrives"
    PAIR ||--o{ SAILING_SCHEDULED : "publishes"
    PAIR ||--o{ SAILING_ACTUAL : "accumulates"
    PAIR ||--o{ CAPACITY_READING : "reports space"
    PAIR ||--o{ SUBSCRIPTION : "watched by"
    PAIR ||--o{ PAIR_STATS : "summarises"
    ROUTE ||--o{ PAIR : "contains"
    ROUTE ||--o{ ALERT : "disrupted by"
    SAILING_SCHEDULED ||--o| SAILING_ACTUAL : "reconciles to (or did not sail)"

    VESSEL_CLASS {
        string slug PK "from ClassName, NOT PublicDisplayName"
        string display_name "Issaquah 130 and Issaquah both show Issaquah"
        string drawing_url "mirrored WSDOT profile"
    }
    VESSEL {
        int id PK "VesselID - correct here, corrupt in vesselhistory"
        string name "the join key for history"
        string class_slug FK
        int max_passengers
        int year_built
    }
    TERMINAL {
        int id PK
        string name
        float lat
        float lon
        bool synthetic "Eagle Harbor 122; Sidney B.C. 19 retired 2019"
    }
    PAIR {
        int dep PK,FK
        int arr PK,FK
        int route_id FK "nullable - pair is the primary dimension"
        string slug
    }
    ROUTE {
        int id PK
        string abbrev
    }
    FLEET_FIX {
        int vessel_id FK
        float lat
        float lon
        string state "underway|docked|yard|stale"
        int age_s "staleness computed at ingest"
    }
    SAILING_SCHEDULED {
        int dep FK
        int arr FK
        date service_date
        int depart_ms "the verified fleet join key"
        string vessel
    }
    SAILING_ACTUAL {
        string vessel_name FK
        int departing_terminal_id FK "from slip NAMES via wsf_core.slips"
        int arriving_terminal_id FK
        date service_date "Pacific wall clock"
        string depart_hhmm_local
        timestamp scheduled_depart
        timestamp actual_depart "null keeps the row, never inferred cancelled"
        float delay_min
    }
    PAIR_STATS {
        int dep FK
        int arr FK
        string hhmm "slot identity"
        string basis "slot|hour - degraded below 30 sailings"
        int n "every figure carries its sample"
        float ontime_pct
    }
    CAPACITY_READING {
        int dep FK
        int arr FK
        int depart_ms
        int drive_up "spaces left; no percent - reservable is unseen"
        string level "WSDOT's own green/yellow/red"
        bool cancelled "live flag, distinct from reconciliation"
    }
    ALERT {
        int id PK
        string title "AlertFullTitle"
        string text "RouteAlertText - parser input, notification key"
        string body "BulletinText, HTML stripped - the substance"
        int route_ids FK
        bool all_routes
    }
    SUBSCRIPTION {
        string user_sub PK
        int dep FK
        int arr FK
        string window_start
        string window_end
    }
```

Two joins in that diagram are the project's hard-won ones, and both are
documented where they are implemented rather than assumed:

- **SAILING_ACTUAL joins VESSEL by NAME**, because `vesselhistory`'s
  VesselId is corrupt. The feed also answers only to space-stripped names
  (`WallaWalla`), which is why `wsf_core.vessel_names` exists to put the
  space back for display.
- **SAILING_ACTUAL carries slip names, not terminal names** ("Colman" is
  Seattle). `wsf_core.slips` is the only join path, curated from a scan of
  all 4,058,477 backfilled rows.

**Where each entity lives**

| Entity | Store |
|---|---|
| VESSEL, VESSEL_CLASS, TERMINAL | `/data/vessels.json`, `/data/terminals.json` (dims, token-gated) |
| PAIR, ROUTE | `/data/pairs/index.json` |
| CLASS_PROFILE | Compiled scenic model plans and vessel roster in the static export |
| FLEET_FIX | `/data/fleet.json` and `raw/vessellocations/` |
| SAILING_SCHEDULED | `/data/pairs/{dep}-{arr}/{date}.json`, archived in `raw/schedule_refresh/`, projected into dated route HTML with per-route hashes in `/timetable-hashes.json` |
| SAILING_ACTUAL | `analytics/history/year=YYYY/part-0.parquet` |
| PAIR_STATS | `/data/stats/pairs/{dep}-{arr}.json` + `/data/stats/summary.json` |
| CAPACITY_READING | `/data/capacity.json` (1 min) + `raw/terminalsailingspace/` |
| ALERT | `/data/alerts.json`, DynamoDB `ALERTS` items |
| SUBSCRIPTION | DynamoDB `USER#` + `ROUTE#` mirror items |
