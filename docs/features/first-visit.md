# First visit and route discovery

A first-time rider should be able to check a departure immediately, including
from a shared link. Map, Schedule and Alerts are visible without opening a
menu. Below 1120 CSS pixels the same bottom bar holds Map, Schedule,
Alerts and More across the map, scenic crossing and reading pages. Its height includes
the bottom safe area. Content and scroll padding reserve that space.
More opens the destination drawer. The map keeps appearance settings
in a popover. Wide screens retain the rail or boat menu. The schedule
directory offers View sailings for the remembered route above the picker.
Schedule and Stats use the existing navigation for map access.

Alerts opens Your alerts on every screen size. Signed-out riders can
choose All alerts to browse and filter public notices without an account.
The tour links straight to that public list.

The live map heading, More drawer and desktop sidebar share a bow-on
ferry and a two-line Fraunces wordmark. The name stays readable as text
and the sidebar logo links home. The decorative SVG uses the active
palette so the car and deck remain distinct in night mode.

## Quick tour

A fresh visit to the map opens a welcome dialog with the schedule's
From and To picker. A vessel deep link or entry on another page goes
straight to the destination. Skip tour, Escape or choosing a crossing
records the existing flag `fs.tour-seen:v1`. Returning visitors can use
Quick tour to start again. When storage is unavailable the guide can
reappear on a later visit.

The root layout keeps the current step and crossing in memory. The guide
opens real pages so riders can act on live information as they learn.

1. Check the selected schedule and try driving or walking on.
2. Use the open date picker to compare days and scroll for later sailings.
3. Tap a boat on the live map or use the shortcuts for the selected route.
4. Change the actual Routes checklist. Only an explicit action saves filters.
5. Try the Seattle to Bainbridge simulation for that route or the Bremerton
   to Seattle example elsewhere. Skip 3D avoids the download.
6. Browse all alerts, search and filter them.
7. Optionally sign up or sign in, verify the email if needed and choose a
   travel window for the prefilled crossing. Only Subscribe creates an alert.
   My schedule returns to the chosen day and route.

Back revisits a step. End tour leaves the current page usable. A reload
ends the walkthrough. The consent prompt waits until the walkthrough ends
and its choice stays independent. The guide adds no service, tracking event
or new storage key. About still opens the project statement and data credits.

## Discovery

The static export builds the schedule directory and sitemap from PAIRS.
The More drawer and sitemap also list both scenic pages at `/crossing/` and `/crossing/bainbridge/`.
Keep shortcuts in the boat drawer valid if routes change. Route links
in the directory disable prefetch to avoid downloading dozens of pages
when the picker opens. Canonical and sharing URLs use the public HTTPS
origin, a trailing slash and no date. Riders can still share dated links.
Robots advertises the sitemap. Unsubscribe and account pages stay out
of it. Search engines decide which pages appear.

## Launch checks

Run the first-visit, smoke, trip and vessel schedule Playwright tests
against the export. Test a fresh phone session with notices visible,
keyboard navigation, a missing schedule and a return trip for tomorrow.
For a moderated check, ask five first-time riders to find the next Seattle
departure to Bainbridge, check a vehicle fare, reverse tomorrow's trip
and read current alerts without signing in. Give no hints about controls.
Record time to schedule, date errors, dead ends and recovery. Aim for
four of five to reach the schedule unaided within 15 seconds and all
five to identify the correct return day. These are targets only.

## Search and AI readers

The home page identifies Sound Ferries as an independent site with WebSite JSON-LD.
Each schedule exports its direction, Pacific time convention, alert and reverse
links and BreadcrumbList before JavaScript runs. The same PAIRS list builds
`/llms.txt`, a supplemental Markdown directory for tools that read plain text.
Keep time-sensitive facts out of it. The crossing is simulated and the data
for live pages may be unavailable. Account and unsubscribe pages carry
noindex. This is a discovery preference, never access control.

The first-visit export test checks the sitemap, guide and HTML for every
crossing. Keep the Google ownership file in web/public across deploys. Submit
https://soundferries.com/sitemap.xml in the verified Search
Console property and inspect the home page and one directional URL after deploy.
