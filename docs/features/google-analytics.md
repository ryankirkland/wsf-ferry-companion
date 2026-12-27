# Optional Google Analytics 4

For the operator, GA4 adds page and engagement reporting for consenting
visitors. The first-party dashboard retains historical continuity, click counts,
and monitoring. Expect different totals. Replacing it would retire those reports
and require a separate decision about retained data, infrastructure and alarms.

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
   Verify Account, alerts, unsubscribe, admin and ambient are excluded and that
   Account's analytics control stops further collection.

## Data boundary

The Google script runs in the site's browser context after permission on the
production origin. It uses cookies and receives network and device information.
Each eligible navigation creates a hidden same-origin document for the map,
schedules, stats or simulation. Before loading the tag, it replaces that
document's URL with an allowlisted path, without query, fragment or referrer.
Google measures the document load. Removing the frame on navigation or opt-out
stops further activity there. No clicks or account fields are forwarded.
Very short visits can be missed and GA referral attribution is limited.
Keep the first-party dashboard for acquisition. Opting out does not erase cookies
or past records. Clear site data to reset the choice.

The loader can take the browser URL even when page_location is set explicitly.
Test the actual outgoing collect requests, including client navigation, with
a synthetic query. The separate document avoids exposing that URL and avoids
depending on automatic history tracking. Only its CloudFront policy permits
the loader and collection hosts. The main CSP allows framing only the measurement URL. Same-origin
JavaScript still requires trust in Google and the stream configuration.
There is no server proxy, new application table or secret.
