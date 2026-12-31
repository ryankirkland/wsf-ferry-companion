import { Info } from "@/components/support/Info";
import { Connect } from "@/components/mcp/Connect";
import { Explorer } from "@/components/mcp/Explorer";
import { publicPage } from "@/lib/site-metadata";

export const metadata = publicPage(
  "/mcp/",
  "Sound Ferries MCP server for Washington State Ferries schedules and alerts",
  "Connect your AI assistant to Sound Ferries. Try public, read-only tools for WSF routes, scheduled departures and service alerts. No API key required.",
);

export default function McpPage() {
  return (
    <Info page="mcp">
      <p>Ask your assistant about Washington State Ferries routes, schedules and service alerts. Free and read-only, with no account or API key.</p>
      <Connect />
      <Explorer />
      <section>
        <h2>What can I ask?</h2>
        <p>“When’s the last ferry from Bremerton to Seattle on Saturday? Include any sailings after midnight and check for cancellations.”</p>
      </section>
      <section>
        <h2>What the tools cover</h2>
        <p><code>list_routes</code> finds direct crossings and available dates. <code>check_crossing</code> returns a Pacific service day, including its overnight departures. <code>get_alerts</code> checks current route and systemwide notices.</p>
        <br />
        <p>Read each notice for its date and direction. Scheduled times can change. Check <a href="https://wsdot.wa.gov/travel/washington-state-ferries">WSF</a> before traveling. This independent service doesn’t track live departures, book tickets, send notifications or cover Kitsap Fast Ferries.</p>
      </section>
    </Info>
  );
}
