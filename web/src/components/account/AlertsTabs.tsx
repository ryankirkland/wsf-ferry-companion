"use client";

// Ferry Alerts wears two hats: YOUR subscriptions (email when your
// crossing is disrupted) and the whole system's active bulletins. The
// tabs keep the personal surface primary while giving the "what's
// happening out there" question a home that needs no account.

import { useRouter, useSearchParams } from "next/navigation";
import { AlertsManager } from "./AlertsManager";
import { AllActiveAlerts } from "./AllActiveAlerts";
import styles from "./account.module.css";

export function AlertsTabs() {
  const params = useSearchParams();
  const router = useRouter();
  const tab = params.get("view") === "active" ? "all" : "mine";
  function setTab(next: "mine" | "all") {
    const query = new URLSearchParams(params);
    if (next === "all") query.set("view", "active");
    else query.delete("view");
    router.replace(query.size ? `/alerts/?${query}` : "/alerts/", { scroll: false });
  }
  return (
    <>
      <div className={styles.windowChips} role="tablist" aria-label="Alert views">
        <button
          type="button"
          role="tab"
          aria-selected={tab === "mine"}
          className={tab === "mine" ? styles.chipActive : ""}
          onClick={() => setTab("mine")}
        >
          Your alerts
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === "all"}
          className={tab === "all" ? styles.chipActive : ""}
          onClick={() => setTab("all")}
          data-testid="tab-all-alerts"
        >
          All active alerts
        </button>
      </div>
      {tab === "mine" ? <AlertsManager /> : <AllActiveAlerts />}
    </>
  );
}
