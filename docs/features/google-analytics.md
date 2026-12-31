# Optional Google Analytics 4

GA4 is the only visitor analytics service. It reports on consenting visitors.
Search Console is linked to the production web stream. The [former dashboard](site-analytics.md)
has been retired. Ferry reliability and capacity statistics run independently.

## Activation

1. Create a Sound Ferries web stream for https://soundferries.com. Turn off
   Enhanced Measurement, including browser history events, before activation.
   [Google's pageview guide](https://developers.google.com/analytics/devguides/collection/ga4/views)
   explains why disabling the initial automatic view alone does not prevent duplicates.
   Keep Signals, ads features and user-provided data collection off.
2. Verify the CloudFront policy on /measurement.html permits the Google tag and GA collection hosts. Set the public
   GitHub Actions repository variable NEXT_PUBLIC_GA_ID to the G- measurement ID
   and run web deploy on main. Removing the variable and rebuilding disables GA.
3. Verify in a fresh browser that no Google request fires before Allow Google.
   Check Realtime for a single view on the map and another on schedule navigation.
   Verify Account and unsubscribe are excluded and that
   Account's analytics control stops further collection.

## Acquisition and events

The first eligible view after permission gets the landing campaign. Accept
bounded UTM labels for source, medium, campaign, term, content and ID. Use
public campaign names only, never customer identifiers. Without a source,
classify common search hosts as organic and other external hostnames as
referrals. This is an approximation. Unavailable referrers cannot be recovered.
The GA page URL can contain these generated UTM parameters. No raw query,
referrer path or fragment is copied. Search Console separately measures Google
Search exposure including impressions that never become visits.

The map, schedules, stats, crossing, alerts and ambient display share one
measurement frame across client navigation. Its first load measures the initial
view. Later path changes send page_view with canonical paths. The shared frame
keeps navigation events queued during transitions. Entering Account or unsubscribe removes the frame and drops pending events. Exclude /ambient/ when
evaluating typical engagement because wall displays may stay open all day.

| Event | Meaning |
| --- | --- |
| search | Schedule picker submitted, search_term is the directional slug |
| select_content | Navigation section or vessel ID in content_id, grouped by content_type |
| select_rider_mode | Change to drive or walk |
| view_fares | Open fare details with rider_mode |
| change_date | Switch between dates, classified as today or future |
| alert_attempt | Submit a valid crossing for an alert subscription |
| alert_subscribe | The create request succeeded. Use this as a key event |
| click | Outbound HTTP link, domain only |
| scroll | First time reaching 90% of a scrollable document on a path |

For exploration, register event-scoped custom dimensions for ferry_route,
rider_mode, day_type and content_id. Search uses the built-in search term.
Directional schedule actions and subscription events include ferry_route.
No form values, email, account ID or subscription ID are sent.

## Data boundary

The Google script runs after consent and uses cookies and device information.
Only the measurement document allows Google script and collection hosts.
This same-origin document still requires trust in Google. It prevents the
loader from reading the full landing URL as its own document location.
Test actual outgoing collect requests, including batched POST bodies and
client navigation, with a synthetic query. A clean dataLayer alone is
insufficient. Blockers, short visits and withdrawal may drop events.
Opting out stops future collection. Clear site data to reset the choice.

## Guided first visit

On a crossing the prompt sits above navigation to keep the route and times visible. The consent prompt waits during the guided tour. Starting or completing a tour never grants consent. See [First visit](first-visit.md).

The public route allowlist includes the four additional Fast Ferry
directions from lib/trip/routes.ts. Consent and private-path exclusions
are unchanged.
