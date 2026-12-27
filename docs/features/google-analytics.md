# Optional Google Analytics 4

For the operator, GA4 adds acquisition and engagement reporting for consenting
visitors. The first-party dashboard retains historical continuity, click counts,
and monitoring. Expect different totals. Replacing it would retire those reports
and require a separate decision about retained data, infrastructure and alarms.

## Activation

1. Create a Sound Ferries web stream for https://soundferries.com. Turn off
   Enhanced Measurement, including browser history events, before activation.
   [Google's pageview guide](https://developers.google.com/analytics/devguides/collection/ga4/views)
   explains why disabling the initial automatic view alone does not prevent duplicates.
   Keep Signals, ads features and user-provided data collection off.
2. Verify CloudFront permits the Google tag and GA collection hosts. Set the public
   GitHub Actions repository variable NEXT_PUBLIC_GA_ID to the G- measurement ID
   and run web deploy on main. Removing the variable and rebuilding disables GA.
3. Verify in a fresh browser that no Google request fires before Allow Google.
   Check Realtime for a single view on the map and another on schedule navigation.
   Verify Account, alerts, unsubscribe, admin and ambient are excluded and that
   Account's analytics control stops further collection.

## Data boundary

The Google script runs in the site's browser context after permission on the
production origin. It uses cookies and receives network and device information.
The app sends manual page views for the map, schedules, stats and simulation,
using canonical paths and origin-only external referrers. It sends no custom
clicks or account identifiers. Disable collection on other paths. A loaded tag
remains in the document until reload. Opting out stops future tracking but
does not erase cookies or past records. Clear site data to reset the choice.

The Google tag adds third-party script trust and a dependency on stream settings.
The CSP names the loader path and collection hosts. No tag manager container,
server proxy, new application tables or credentials are needed.
