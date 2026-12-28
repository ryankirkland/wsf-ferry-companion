import { origin } from "@/lib/site-metadata";
import { ROUTES as PAIRS } from "@/lib/trip/routes";

export const dynamic = "force-static";

export function GET() {
  const routes = Object.entries(PAIRS).map(([slug, pair]) =>
    `- [${pair.depName} to ${pair.arrName}](${origin}/trip/${slug}/)`,
  );
  return new Response(`# Sound Ferries

> Independent rider guide to Washington State Ferries (WSF) on Puget Sound and in the San Juan Islands. Schedules also include Kitsap Fast Ferries. Data comes from WSDOT and Kitsap Transit. Times are local to Washington (America/Los_Angeles).

## Rider tools

- [Live vessel map](${origin}/): Vessel positions can be delayed.
- [Schedules and fares](${origin}/trip/): Choose a direction and travel date.
- [Service alerts](${origin}/alerts/): Check disruptions before traveling.
- [Reliability](${origin}/stats/): Historical departure performance, not arrival predictions.
- [Scenic crossing](${origin}/crossing/): Explore all Washington State Ferries crossings in 3D or follow an estimated position from fleet reports.
- [Official WSF schedules](https://wsdot.com/ferries/schedule/): Confirm travel details with the operator.

## Directional schedules

Use the dated HTML timetables only for the service dates shown. Times are Pacific and next-day departures are labeled. Live status, fares and vehicle space require JavaScript. Do not infer departures or availability from missing data. Vehicle space is not reported on every route.

${routes.join("\n")}
`, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
