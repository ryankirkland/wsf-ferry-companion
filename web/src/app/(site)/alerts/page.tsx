import { publicPage } from "@/lib/site-metadata";
import { Suspense } from "react";
import { AlertsTabs } from "@/components/account/AlertsTabs";
import tripStyles from "@/components/trip/trip.module.css";

export const metadata = publicPage(
  "/alerts/",
  "Washington State Ferries alerts | Sound Ferries",
  "Read current service changes or get email alerts for delays and cancellations on your crossing.",
);

// The shell is server-rendered so the static export carries a real body;
// AlertsTabs (subscriptions + all-active bulletins) renders inside the boundary.
export default function AlertsPage() {
  return (
    <main className={tripStyles.page}>
      <div className={tripStyles.column}>
        <h1 className={`display ${tripStyles.pairTitle}`}>Ferry alerts</h1>
        <Suspense fallback={<p className={tripStyles.rangeNote}>Checking session…</p>}>
          <AlertsTabs />
        </Suspense>
      </div>
    </main>
  );
}
