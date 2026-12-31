import { Suspense } from "react";
import { Info } from "@/components/support/Info";
import { MessageForm } from "@/components/support/MessageForm";
import { publicPage } from "@/lib/site-metadata";

export const metadata = publicPage("/feedback/", "Send feedback | Sound Ferries", "Report incorrect ferry information, get account help or suggest an improvement.");

export default function Feedback() {
  return (
    <Info page="feedback">
      <p>I’m a rider who loves the ferries, and Sound Ferries is my personal project. I’d love to hear what works, what doesn’t, and what would make it better for you. Reach out about anything.</p>
      <Suspense><MessageForm /></Suspense>
      <p>For urgent service questions or reservations, contact <a href="https://wsdot.wa.gov/travel/washington-state-ferries">Washington State Ferries</a> directly.</p>
      <p>Prefer email? <a href="mailto:hello@soundferries.com">hello@soundferries.com</a></p>
    </Info>
  );
}
