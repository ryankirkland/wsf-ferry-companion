import Link from "next/link";
import { Info } from "@/components/support/Info";
import { publicPage } from "@/lib/site-metadata";

export const metadata = publicPage("/terms/", "Terms of use | Sound Ferries", "Using Sound Ferries schedules, estimates, email alerts and accounts.");

export default function Terms() {
  return (
    <Info title="Terms of use">
      <p>Sound Ferries is an independent trip planning guide in beta. WSDOT operates Washington State Ferries. Sound Ferries cannot sell tickets, make reservations or guarantee boarding.</p>
      <h2>Before you travel</h2>
      <p>Schedules, fares and capacity can change. Positions and service notices can be delayed or missing. Arrival estimates and historical trends are guides. Check <a href="https://wsdot.com/ferries/schedule/">official schedules</a> and follow terminal staff instructions. The map and scenic simulations are unsuitable for navigation.</p>
      <h2>Alerts and availability</h2>
      <p>We may change or interrupt features. Email alerts may arrive late or miss a sailing change. Do not rely on them for emergencies. You can <Link href="/alerts/?view=mine">manage subscriptions</Link> or unsubscribe from an alert email.</p>
      <h2>Accounts and feedback</h2>
      <p>Use an email address you control. Keep your credentials private. Do not send spam, impersonate others, disrupt service or submit confidential material. You can delete your account in <Link href="/account/">Account</Link>.</p>
      <p>See how we <Link href="/privacy/">handle your information</Link>. Questions are welcome at <a href="mailto:hello@soundferries.com">hello@soundferries.com</a>.</p>
    </Info>
  );
}
