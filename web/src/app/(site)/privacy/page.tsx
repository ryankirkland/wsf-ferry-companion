import Link from "next/link";
import { Info } from "@/components/support/Info";
import { AnalyticsSettings } from "@/components/analytics/ConsentBanner";
import { publicPage } from "@/lib/site-metadata";

export const metadata = publicPage("/privacy/", "Privacy | Sound Ferries", "How Sound Ferries handles accounts, email alerts, feedback, browser storage and optional analytics.");

export default function Privacy() {
  return (
    <Info page="privacy">
      <p>You can check sailings and use the map without an account. We don’t sell personal information or display ads.</p>
      <h2>Accounts and ferry alerts</h2>
      <p>Amazon Web Services hosts the site. Amazon Cognito manages sign-in and password verification. We use your email, account identifier, selected routes and travel windows to send and manage alerts. We keep delivery records to limit repeated emails and handle bounces.</p>
      <p><Link href="/alerts/?view=mine">Unsubscribe</Link> to stop alerts or <Link href="/account/">delete your account</Link> to remove your sign-in and saved subscriptions. Messages already in transit may still arrive. Short-lived delivery records and backups may remain until they expire. We keep addresses that bounced or reported spam to prevent further mail.</p>
      <h2>When you contact us</h2>
      <p>Feedback includes your topic, message, page path and any reply address you provide. We use a hash of your network address for temporary abuse limits. AWS processes mail and forwards text to the site operator’s Gmail inbox for follow-up. Raw incoming email is scheduled for deletion after seven days. Reply addresses in our support system expire after 30 days. Correspondence in the inbox is separate from your account and can remain after account deletion.</p>
      <h2>Ferry tools for AI assistants</h2>
      <p>When you use the <Link href="/mcp/">hosted MCP tools</Link>, including the website explorer, we measure which apps and tools are used, common crossings, request types and errors. We process your network address to estimate the connection country and create a code for a group of nearby network addresses. The code changes weekly. An assistant’s server may be in a different country from you.</p>
      <p>These operational logs expire after 14 days. We don’t log your raw IP address, prompt, exact travel date or conversation in these reports. The shared API logs request IDs, route templates, status codes and error categories for the same period. Your assistant provider has its own privacy practices.</p>
      <h2>On your device</h2>
      <p>Browser storage remembers choices such as your last route, rider mode, tour and analytics preference, and keeps you signed in. Clearing site data removes those local settings. Map providers such as OpenFreeMap receive network requests including your IP address when loading map tiles.</p>
      <h2>Optional analytics</h2>
      <p>We ask before enabling Google Analytics. Your choice applies to this browser. <AnalyticsSettings /></p>
      <h2>Questions or deletion requests</h2>
      <p>Contact <a href="mailto:hello@soundferries.com">hello@soundferries.com</a> about your information, including correspondence. Please leave passwords and verification codes out of your message.</p>
    </Info>
  );
}
