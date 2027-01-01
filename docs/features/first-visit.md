# First visit and route discovery

The Sound Ferries MCP link in More, the desktop rail and About opens [the public MCP guide](local-mcp.md) at `/mcp/`. Both the sitemap and `llms.txt` point to the guide. The static guide answers whether a Washington State Ferries (WSF) scheduling MCP is available and gives the hosted URL, transport and authentication settings before the interactive controls.

A first-time rider should be able to check a departure immediately, including
from a shared link. Map, Schedule and Alerts are visible without opening a
menu. Below 1120 CSS pixels the same bottom bar holds Map, Schedule,
Alerts and More across the map, scenic crossing and reading pages. Its height includes
the bottom safe area. Content and scroll padding reserve that space.
More opens the destination drawer. The map keeps appearance settings
in a popover. Wide screens retain the rail or boat menu. The schedule
directory offers View sailings for the remembered route above the picker.
Schedule and Stats use the existing navigation for map access.

Alerts opens All alerts on every screen size. Riders can read public
notices immediately or switch to Your alerts to manage subscriptions.
The tour links straight to that public list.

A single highlight slides between full-width tabs, snapping into place with reduced motion.
More uses full-width rows for Quick tour, Scenic crossing, Ambient mode and Sound Ferries MCP above About,
feedback and account. Quick tour is also in the desktop sidebar. The three
primary tabs and schedule shortcuts stay out of the drawer. A compact Quick
tour shoreline and ferry appear above the links.

The live map heading and desktop sidebar share a bow-on
ferry and a two-line Fraunces wordmark. The name stays readable as text
and the sidebar logo links home. The decorative SVG uses the active
palette so the car and deck remain distinct in night mode.
Browser tabs use a simplified bow on a pale sky tile for contrast on light and dark tab bars. Keep `web/src/app/icon.svg` and its `favicon.ico` fallback (16, 32, 48 and 64 pixels) in sync.

## Quick tour

A fresh visit to the map opens a full-screen welcome focused on the title.
The illustrated shoreline stays in place as the terminal list opens.
The type-on greeting plays once on entry, with the full heading available
to screen readers immediately. Controls work during the animation.
Reduced motion skips the typing, ferry motion and animated handoffs.
Both fields start closed. The next field has a colored outline. Tapping
From or To opens an in-dialog list of terminals using the same valid
pairs as the schedule. Back or Escape returns to the field. Changing
the departure clears the previous destination. A vessel deep link or entry on another page goes
straight to the destination. Skip tour, Escape or choosing a crossing
records the existing flag `fs.tour-seen:v1`. Returning visitors can use
Quick tour to start again. When storage is unavailable the guide can
reappear on a later visit.

The root layout keeps the current step and crossing in memory. The guide
opens real pages so riders can act on live information as they learn.
The progress line tracks six stages. A tip points directly at each control.
A 10% shade surrounds the active target. Dialogs highlight their own controls,
and highlights on edge-to-edge navigation tabs sit inside the screen.
On wide screens the driving tip sits beside Fares so opening and closing prices preserves the schedule position.
If the route has no live boats or 3D is unavailable, highlight Alerts to continue.
Back and End tour stay available. When the current action is possible,
use the highlighted control to proceed. A short landscape layout keeps the
switch and route filter tappable. Late notices and rotation can reposition
the schedule guide without pulling a rider back after manual scrolling.

1. Read the next departure and arrival. When fares are published, preview
   Walking on, compare one-way and round-trip passenger prices, then try
   Driving. Explain any reported drive-up count while highlighting the Fares button for the next tap.
   Practice leaves the prior rider preference intact.
2. Pick a day in the shared 14-day calendar. The tour suggests another date without selecting it. The first operating departure is highlighted when available.
   Scroll through the list or use the down arrow to reach its end. Live map
   opens after the list, with separate wording for missing or partial data.
3. One animated finger demonstrates dragging directly over the map.
   Two fingers demonstrate spreading and pinching. The same cue appears
   in both 3D views. It ignores pointer input and stays still with reduced
   motion. Drag the GPS map and zoom in and out, tap a ferry, expand Next
   sailings if it has a known crossing, then close the vessel card. If a
   gesture takes the ferry offscreen the map recenters at the chosen zoom.
4. Open Routes. Show only persists that filter and frames the crossing.
   Choose a highlighted ferry and follow the vessel card’s live 3D link.
   Unavailable data or rendering offers a way to continue to Alerts.
5. Drag and zoom in and out in the aerial view. Choose Forward deck
   in Camera and repeat the gestures before following Alerts.
6. Choose the highlighted crossing, open a notice when available and use
   its bell to reach Your alerts. The final tip highlights Map and leaves
   the account or subscription controls available. No account
   or subscription is created automatically. If the route directory fails,
   point directly to Your alerts without assuming a route match.

Back revisits a step. End tour leaves the current page usable. A reload
ends the walkthrough. The consent prompt waits until the walkthrough ends
and its choice stays independent. The guide adds no service, tracking event
or new storage key. About still opens the project statement and data credits.

## Discovery

The static export builds the schedule directory and sitemap from PAIRS.
The More drawer has a single Scenic crossing link. The **Choose crossing** menu and sitemap list all 19 WSF crossings and three Kitsap Fast Ferry crossings to Pier 50.
The schedule page uses the terminal picker. A noscript fallback links
all public WSF directions without prefetching route pages. Canonical and sharing URLs use the public HTTPS
origin, a trailing slash and no date. Riders can still share dated links.
CloudFront permanently redirects slashless schedule pages and explicit
schedule index.html URLs to the slash form. Dates and campaign parameters
survive the redirect. Static files and Next navigation payloads bypass it.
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

## Dated timetable discovery

Riders without JavaScript and search tools can read up to three dated service
days on each directional URL. See [the schedule contract](trip-planner.md#published-html).
The production web workflow runs on web changes, manual dispatch and at 08:23 UTC
daily. Normal local builds stay offline. To exercise publication locally, set
`TIMETABLE_DATE` and `TIMETABLE_END` to the current Pacific date and the
published horizon end (YYYY-MM-DD) for both build and Playwright.
Only directional sitemap entries get the rolled service date as lastmod.

Preserve the homepage Bing verification tag and Google ownership file.
Submit /sitemap.xml for the HTTPS site in Google Search Console and Bing
Webmaster Tools. Discovery, indexing and ranking are separate outcomes.

The web build compares rendered timetable hashes with /timetable-hashes.json.
IndexNow receives changed canonical route URLs and the MCP guide when its text or links change. The MCP guide uses the same permanent canonical redirects as schedules. Missing prior manifests
trigger a full route submission. The deploy job publishes the public ownership
file from the INDEXNOW_KEY Actions secret. Use 32 lowercase hex characters.
After cache invalidation a separate job without AWS access checks the public
manifest digest and key file before sending one batch. HTTP 200 or 202 records
receipt only. Retry a failed notification by rerunning just the failed job
before the next deployment. A later deploy compares against the live HTML
manifest, not the last acknowledged submission.

The public picker lists 38 WSF directions. Beta access adds four more directions. The four
Fast Ferry-only directions use client snapshots and an official timetable
link without JavaScript. Only WSF routes have dated HTML timetables and
sitemap modification dates. The guided tour still uses the WSF picker
because it walks through WSF map and subscription screens.
The export marks the four passenger-only Kitsap pages with
`data-fast-ferry-only` so timetable-changes.mjs excludes those pages
from the WSF manifest while still checking every WSF timetable.

Kitsap Transit is an [owner-only beta](kitsap-fast-ferries.md#private-beta).
Public navigation and discovery remain WSF-only. GPS inferences describe
movement and cannot establish a passenger sailing.

The map keeps About, Feedback and Quick tour inside More. About goes directly to the About page with links to [rider support](support.md). The feedback form records only a page path from navigation. About, feedback, privacy and terms have canonical static pages in the sitemap.

## Light across the app

Quick tour, More, About, MCP and Feedback share one shoreline. The daytime sun
gives way to a low sun and orange water at dusk, then stars, a crescent moon
and blue water at night. Each fades into the same background used for the
rest of the app. Buttons, links, active tabs and the tour focus ring use
the current accent. See [ADR-0009](../adr/0009-sound-light.md).
