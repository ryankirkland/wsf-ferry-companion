import Link from "next/link";
import { Info } from "@/components/support/Info";
import { publicPage } from "@/lib/site-metadata";

export const metadata = publicPage("/about/", "About Sound Ferries", "An independent guide built by a Puget Sound ferry rider. Learn where the data comes from and how to report a mistake.");

export default function About() {
  return (
    <Info page="about">
      <p>I’m a Puget Sound rider. I built Sound Ferries to check the next sailing, find my boat and spot delays before I leave home.</p>
      <p>This is an independent project in beta. It has no affiliation with Washington State Ferries or WSDOT.</p>
      <section>
        <h2>Where the data comes from</h2>
        <p><a href="https://wsdot.wa.gov/travel/washington-state-ferries">Washington State Ferries</a> supplies schedules, vessel positions, fares and service bulletins. Sound Ferries uses those records to estimate delays and summarize past departures. Weather comes from the National Weather Service and air quality from AirNow.</p>
      </section>
      <section>
        <h2>Need help with a sailing?</h2>
        <p>For reservations, refunds, lost property or urgent service changes, contact <a href="https://wsdot.wa.gov/travel/washington-state-ferries">Washington State Ferries</a> directly. I can’t change bookings or dispatch boats.</p>
      </section>
      <section>
        <h2>Use your AI assistant</h2>
        <p><Link href="/mcp/">Connect to Sound Ferries with MCP</Link> to look up WSF schedules and service alerts in a conversation.</p>
      </section>
      <section>
        <h2>Help improve the site</h2>
        <p><Link href="/feedback/">Report a mistake or share an idea</Link> or email <a href="mailto:hello@soundferries.com">hello@soundferries.com</a>. A route, sailing time and date help me check the details.</p>
      </section>
    </Info>
  );
}
