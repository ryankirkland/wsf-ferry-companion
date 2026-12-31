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
      <p>An MCP server designed to give your AI agents access to Washington State Ferries routes, schedules and service alerts. Free and read-only, with no account or API key.</p>
      <Connect />
      <Explorer />
    </Info>
  );
}
