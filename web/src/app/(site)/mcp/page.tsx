import Link from "next/link";
import { Info } from "@/components/support/Info";
import { Connect } from "@/components/mcp/Connect";
import { Explorer } from "@/components/mcp/Explorer";
import { endpoint } from "@/components/mcp/client";
import { origin, publicPage } from "@/lib/site-metadata";

const title = "Washington State Ferries MCP Server | Sound Ferries";
const description = "Connect your AI assistant to Washington State Ferries schedules, routes and service alerts. Try the free, read-only Sound Ferries MCP server without an API key.";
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
      <p>Look up Washington State Ferries (WSF) schedules and service alerts in your AI assistant.
        Sound Ferries is an independent, read-only Model Context Protocol (MCP) server.
        It’s free and requires no account or API key.</p>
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
        <p>Connect over Streamable HTTP at <code>{endpoint}</code>.</p>
        <p>View the <a href={card} type="application/mcp-server-card+json">MCP server card</a> or the <a href={registry}>official MCP Registry entry</a> in JSON.</p>
      </section>
    </Info>
  );
}
