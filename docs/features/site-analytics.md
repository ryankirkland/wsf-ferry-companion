# Retired site analytics

On 2026-12-27 [GA4](google-analytics.md) became the sole visitor analytics
service. The dashboard, events API, scheduled jobs and dedicated AWS resources
were retired. [ADR-0007](../adr/0007-site-analytics.md) records the old design.

Historical objects remain private in the shared raw bucket under
`raw/site_events/`, `analytics/site_events_daily/` and
`analytics/site_events_monthly/`. They are no longer updated or cataloged
and were not imported into GA4. The shared bucket, Athena workgroup and
Glue database still serve ferry history and statistics.
