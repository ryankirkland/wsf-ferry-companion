"use client";

import { useSearchParams } from "next/navigation";
import { AlertsManager } from "./AlertsManager";
import { AllActiveAlerts } from "./AllActiveAlerts";
import styles from "./alerts.module.css";

export function AlertsTabs() {
  const params = useSearchParams();
  const active = params.get("view") === "active" ? "all" : "mine";

  function select(next: "mine" | "all") {
    const query = new URLSearchParams(params);
    if (next === "all") query.set("view", "active");
    else query.delete("view");
    window.history.replaceState(null, "", query.size ? `/alerts/?${query}` : "/alerts/");
    document.getElementById(`tab-${next}-alerts`)?.focus({ preventScroll: true });
  }

  return (
    <>
      <div className={styles.tabs} role="tablist" aria-label="Alert views">
        {(["mine", "all"] as const).map((tab) => (
          <button key={tab} role="tab" id={`tab-${tab}-alerts`} data-testid={`tab-${tab}-alerts`}
            aria-selected={active === tab} aria-controls="alert-panel" tabIndex={active === tab ? 0 : -1}
            onClick={() => select(tab)}
            onKeyDown={(event) => {
              if (event.key === "ArrowLeft" || event.key === "ArrowRight") select(tab === "mine" ? "all" : "mine");
              else if (event.key === "Home") select("mine");
              else if (event.key === "End") select("all");
              else return;
              event.preventDefault();
            }}>
            {tab === "mine" ? "Your alerts" : "All alerts"}
          </button>
        ))}
      </div>
      <div id="alert-panel" role="tabpanel" aria-labelledby={`tab-${active}-alerts`}>
        {active === "mine" ? <AlertsManager browse={() => select("all")} /> : <AllActiveAlerts />}
      </div>
    </>
  );
}
