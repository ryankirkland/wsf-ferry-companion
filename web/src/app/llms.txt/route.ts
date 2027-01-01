import { origin } from "@/lib/site-metadata";
import { PAIRS } from "@/lib/trip/pairs";

export const dynamic = "force-static";

export function GET() {
  const routes = Object.entries(PAIRS).map(([slug, pair]) =>
    `- [${pair.depName} to ${pair.arrName}](${origin}/trip/${slug}/)`,
  );
  return new Response(`# Sound Ferries

> Independent rider guide to Washington State Ferries (WSF) on Puget Sound and in the San Juan Islands. Data comes from WSDOT. Times are local to Washington (America/Los_Angeles).

## Rider tools

- [Live vessel map](${origin}/): Vessel positions can be delayed.
- [Schedules and fares](${origin}/trip/): Choose a direction and travel date.
- [Service alerts](${origin}/alerts/): Check disruptions before traveling.
- [Reliability](${origin}/stats/): Historical departure performance, not arrival predictions.
- [Scenic crossing](${origin}/crossing/): Explore all Washington State Ferries crossings in 3D or follow an estimated position from fleet reports.
- [Official WSF schedules](https://wsdot.com/ferries/schedule/): Confirm travel details with the operator.

## AI assistants and Model Context Protocol (MCP)

- [Sound Ferries MCP](${origin}/mcp/) for Washington State Ferries (WSF) schedules and service alerts. Connect to the hosted, read-only server over Streamable HTTP at https://api.soundferries.com/mcp with no API key. Use list_routes for directions and service dates, check_crossing for the published WSF schedule and get_alerts for current bulletins. Check dates, direction and coverage. A scheduled time does not guarantee an on-time departure. POST /mcp shares 2 requests per second across clients and tools, with bursts up to 12. Avoid polling and back off exponentially on HTTP 429.

- [MCP server card](https://api.soundferries.com/mcp/server-card) and [official registry entry](https://registry.modelcontextprotocol.io/v0.1/servers/io.github.ryankirkland%2Fsound-ferries/versions/latest)
- For check_crossing supply origin and destination terminal names. Omit service_date for today in Pacific time or use YYYY-MM-DD. Report missing coverage explicitly. Live positions, reservations and Kitsap Fast Ferries are outside this server’s scope.

## Directional schedules

Use the dated HTML timetables only for the service dates shown. Times are Pacific and next-day departures are labeled. Live status, fares and vehicle space require JavaScript. Do not infer departures or availability from missing data. Vehicle space is not reported on every route.

${routes.join("\n")}
`, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
