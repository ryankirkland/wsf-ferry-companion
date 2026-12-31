import { AnalyticsSettings } from "@/components/analytics/ConsentBanner";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AccountHome } from "@/components/account/AccountHome";
import tripStyles from "@/components/trip/trip.module.css";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
  title: "Account · Sound Ferries",
  description: "Manage your Sound Ferries account: email and password.",
};

// The shell is server-rendered so the static export carries a real body;
// AccountHome (auth state + useSearchParams in the sign-in machine) renders
// inside the boundary.
export default function AccountPage() {
  return (
    <main className={tripStyles.page}>
      <div className={tripStyles.column}>
        <div className={tripStyles.masthead}>
          <Link href="/" className={tripStyles.swap}>
            ← Back to map
          </Link>
        </div>

        <Suspense>
          <AccountHome />
        </Suspense>

        <p className={tripStyles.footNote}>
          We use your email for ferry alerts. No ads. <AnalyticsSettings />{" "}
          <Link href="/privacy/">Privacy</Link> · <Link href="/terms/">Terms</Link> · <Link href="/feedback/?from=/account/">Account help</Link>
        </p>
      </div>
    </main>
  );
}
