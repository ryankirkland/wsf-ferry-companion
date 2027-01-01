import Link from "next/link";
import { Info } from "@/components/support/Info";
import { Connect } from "@/components/mcp/Connect";
import { Explorer } from "@/components/mcp/Explorer";
import { endpoint } from "@/components/mcp/client";
import { origin, publicPage } from "@/lib/site-metadata";

const title = "Washington State Ferries MCP Server | Sound Ferries";
const description = "Use the free, hosted Sound Ferries MCP server for Washington State Ferries (WSF) schedules and service alerts. Connect over Streamable HTTP with no API key.";
const registry = "https://registry.modelcontextprotocol.io/v0.1/servers/io.github.ryankirkland%2Fsound-ferries/versions/latest";
const card = endpoint + "/server-card";
export const metadata = publicPage("/mcp/", title, description);

const guide = {
  "@context": "https://schema.org",
  "@type": "TechArticle",
  headline: title,
  description,
  url: origin + "/mcp/",
  inLanguage: "en-US",
  isAccessibleForFree: true,
  about: {
    "@type": "Service",
    name: "Sound Ferries MCP",
    serviceType: "Model Context Protocol server for Washington State Ferries schedules and alerts",
    sameAs: registry,
    subjectOf: { "@type": "DigitalDocument", url: card, encodingFormat: "application/mcp-server-card+json" },
    availableChannel: { "@type": "ServiceChannel", serviceUrl: endpoint },
  },
};

export default function McpPage() {
  return (
    <Info page="mcp">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(guide).replace(/</g, "\\u003c") }} />
      <h2>Is there a Washington State Ferries scheduling MCP?</h2>
      <p>Yes. Sound Ferries is a free, hosted Model Context Protocol (MCP) server for
        Washington State Ferries (WSF) routes, ferry schedules and current service alerts.
        It’s independent and read-only.</p>
      <p>Add <code>{endpoint}</code> as a remote server using Streamable HTTP.
        Choose no authentication. No Sound Ferries account or API key is required.</p>
      <Connect />
      <Explorer />
      <section>
        <h2>Which ferry can I take?</h2>
        <p>Try asking “When is the last ferry from Bremerton to Seattle today, and are there any service alerts?”</p>
        <p>Use <code>check_crossing</code> with <code>origin</code> set to Bremerton and <code>destination</code> set to Seattle.
          Omit <code>service_date</code> for today in Pacific time or supply a date in YYYY-MM-DD format.</p>
        <p>Compare the <Link href="/trip/bremerton-seattle/" prefetch={false}>published schedule</Link> with <Link href="/alerts/" prefetch={false}>current alerts</Link>.
          Check the direction and effective dates before applying a notice to a sailing.</p>
      </section>
      <section>
        <h2>Server details</h2>
        <p>View the <a href={card} type="application/mcp-server-card+json">MCP server card</a> or the <a href={registry}>official MCP Registry entry</a> in JSON.</p>
      </section>
    </Info>
  );
}
