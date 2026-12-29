# Next sailing ticket and departure board

Drivers and walk-on riders should be able to find the next boat and
compare later departures without matching duplicated times. The ticket
is one row in the [sailing schedule](trip-planner.md). It uses the same
ordering, signals and cancellations as the compact rows below it.
The map's inline vessel schedule keeps its smaller format.

## Reading the board

The crossing illustration comes first, followed by service notices,
the rider switch and the route. Departure and arrival times follow the date.
Tap the route heading to change crossings. Swap beside the heading reverses
the crossing and keeps the selected date. Tap the Pacific date below the
route to open the calendar. The route, Swap and date stay visible while scrolling. The first operating departure on
the chosen day gets the ticket. Earlier departures are collapsed. Upcoming
cancellations still appear in sequence, even ahead of the ticket. Boarding
restrictions stay on individual rows. Arrival estimates add the published
crossing duration to the scheduled departure and flag a date change.

Driving is the initial setting. The switch saves only drive or walk under
fs.rider-mode:v1 in localStorage, shared across routes in the same browser.
Storage failure leaves the switch usable on the current page. No account,
server storage or analytics field is needed. Walking on replaces space
counts with a shortcut to the published fare table when available.
It hides vehicle reservations and retains terminal cancellation warnings
with the feed timestamp or a missing-time warning. If the terminal reports
a cancellation, fares remain available below the board.
WSF sailings remain visible in either mode. On Bremerton-Seattle, walking also
includes Kitsap Fast Ferries. Passenger-only pages preserve the saved preference.
See [Kitsap Fast Ferries](kitsap-fast-ferries.md) for the dock and fare rules.
Both modes open [fares](trip-planner.md#fare-lookup-and-estimates) over
the schedule. Drivers see vehicle prices first. Walk-ons see passenger
prices first. A single collapsed route summary offers the full reliability
record, including breakdowns by sailing and season.

## Illustration

The illustration above the controls uses the [weather forecast](weather.md) at the scheduled
Pacific departure hour and the existing day, dusk and night palette
boundaries. A missing forecast leaves a neutral landscape for that hour.
Both terminal labels open weather details. The scheduled vessel ID and
name must agree with the cached roster before the illustration uses the same
transparent [SVG profile](realtime-map.md#reusable-fleet-profiles) as the map. Missing artwork leaves the
water empty. The illustration represents the class and does not report
a live location. The [capacity](stats.md) timestamp and stale warning
travel with visible readings. No new data contracts are needed.

## Guided first visit

The guided visit compares passenger and vehicle fares without changing the saved mode. It explains drive-up counts where available and then points to the calendar. A date change reveals the first departure if it would otherwise be obscured. See [First visit](first-visit.md).

Fast Ferry map links open routes that support Kitsap with `?mode=walk`.
This initializes the board for passengers, including mixed Bremerton
departures. Only an explicit rider choice writes the saved preference.

Fast Ferry arrivals are scheduled. Missing alerts and departures beyond
an active indefinite closure's advisory cutoff remain visible as
Unconfirmed. They cannot become the next or first sailing. Only times
inside the suspension interval are cancelled. See the [Kitsap field audit](kitsap-fast-ferries.md#field-audit-dec-28-2026-pacific).
The two-minute Kitsap boarding cutoff also excludes a Fast Ferry from
the next ticket. Affected rows show the reason until departure.

See [Fast Ferry trip evidence](kitsap-fast-ferries.md#trip-evidence-and-coverage) for assignment checks, dated cancellations and Southworth timetable guidance.

Kitsap Transit is an [owner-only beta](kitsap-fast-ferries.md#private-beta).
Public navigation and discovery remain WSF-only. GPS inferences describe
movement and cannot establish a passenger sailing.
