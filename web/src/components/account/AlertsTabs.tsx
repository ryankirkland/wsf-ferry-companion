"use client";

import { useSearchParams } from "next/navigation";
import { useRouteTour } from "../chrome/RouteTour";
import { AlertsManager } from "./AlertsManager";
import { AllActiveAlerts } from "./AllActiveAlerts";
import styles from "./alerts.module.css";

export function AlertsTabs() {
  const tour = useRouteTour();
  const params = useSearchParams();
  const prefilled = params.has("dep") && params.has("arr");
  const view = params.get("view");
  const active = view === "mine" || (prefilled && !view) ? "mine" : "all";

  function select(next: "mine" | "all", pair?: { dep: number; arr: number } | null) {
    if (tour && next !== active) {
      tour.go(next === "all" ? "alerts" : "email");
      return;
    }
    const query = new URLSearchParams(params);
    if (pair) {
      query.set("dep", String(pair.dep));
      query.set("arr", String(pair.arr));
    } else if (pair === null) {
      query.delete("dep");
      query.delete("arr");
    }
    if (next === "all") query.set("view", "active");
    else if (query.has("dep") && query.has("arr")) query.delete("view");
    else query.set("view", "mine");
    window.history.replaceState(null, "", query.size ? `/alerts/?${query}` : "/alerts/");
    if (next === "mine") window.scrollTo({ top: 0, behavior: "instant" });
    document.getElementById(`tab-${next}-alerts`)?.focus({ preventScroll: true });
  }

  return (
    <>
      <div className={styles.tabs} role="tablist" aria-label="Alert views">
        {(["all", "mine"] as const).map((tab) => (
          <button key={tab} role="tab" data-guide={tab === "mine" ? "mine" : undefined} id={`tab-${tab}-alerts`} data-testid={`tab-${tab}-alerts`}
            aria-selected={active === tab} aria-controls="alert-panel" tabIndex={active === tab ? 0 : -1}
            onClick={() => select(tab)}
            onKeyDown={(event) => {
              if (event.key === "ArrowLeft" || event.key === "ArrowRight") select(tab === "mine" ? "all" : "mine");
              else if (event.key === "Home") select("all");
              else if (event.key === "End") select("mine");
              else return;
              event.preventDefault();
            }}>
            {tab === "mine" ? "Your alerts" : "All alerts"}
          </button>
        ))}
      </div>
      <div id="alert-panel" role="tabpanel" aria-labelledby={`tab-${active}-alerts`}>
        {active === "mine" ? <AlertsManager browse={() => select("all")} /> : <AllActiveAlerts subscribe={pair => select("mine", pair)} />}
      </div>
    </>
  );
}
