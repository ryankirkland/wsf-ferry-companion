"use client";

// Everything WSF is saying right now, across every route (owner's walk,
// 2026-08-19). Public data - no sign-in needed. Route names resolve from
// the pairs index; a bulletin whose text merely repeats its title shows
// the title once, not twice (WSF does this constantly - the rule lives
// in alertDetails, shared with the trip page's banner and the alert
// email), and the long-form body renders under it when it adds detail.

import { useEffect, useMemo, useState } from "react";
import { makeTripFetchers } from "@/lib/data/trip-data";
import { soundStamp } from "@/lib/time/sound-time";
import { alertDetails } from "@/lib/trip/alert-text";
import type { AlertsDoc, PairsIndex } from "@/lib/trip/types";
import tripStyles from "@/components/trip/trip.module.css";
import styles from "./account.module.css";

export function AllActiveAlerts() {
  const fetchers = useMemo(() => makeTripFetchers(), []);
  const [alerts, setAlerts] = useState<AlertsDoc | null>(null);
  const [index, setIndex] = useState<PairsIndex | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [settled, setSettled] = useState(false);

  useEffect(() => {
    let alive = true;
    const t = window.setTimeout(() => {
      void fetchers.alerts().then((doc) => {
        if (!alive) return;
        if (doc) setAlerts(doc);
        setSettled(true);
      });
      void fetchers.index().then((doc) => alive && doc && setIndex(doc));
    }, 0);
    return () => {
      alive = false;
      window.clearTimeout(t);
    };
  }, [fetchers, attempt]);

  // route_id -> "Seattle ↔ Bainbridge Island" from the first pair on it.
  const routeNames = useMemo(() => {
    const names = new Map<number, string>();
    for (const p of index?.pairs ?? []) {
      if (p.route_id != null && !names.has(p.route_id)) {
        names.set(p.route_id, `${p.dep_name} ↔ ${p.arr_name}`);
      }
    }
    return names;
  }, [index]);

  function routeLabel(ids: number[]) {
    if (!ids.length) return "All routes";
    const named = ids.flatMap((id) => routeNames.get(id) ?? []);
    const unknown = ids.length - named.length;
    if (!unknown) return named.join(" · ");
    if (!named.length) return ids.length === 1 ? "1 route" : `${ids.length} routes`;
    return `${named.join(" · ")} and ${unknown} other route${unknown === 1 ? "" : "s"}`;
  }

  if (!settled) return <p className={tripStyles.rangeNote}>Checking service alerts…</p>;

  if (!alerts) {
    return (
      <div className={styles.links}>
        <p role="alert">We couldn’t load service alerts. Check again before traveling.</p>
        <button type="button" onClick={() => {
          setSettled(false);
          setAttempt((n) => n + 1);
        }}>Try again</button>
      </div>
    );
  }

  const items = alerts.alerts;
  if (items.length === 0) {
    return (
      <p className={tripStyles.rangeNote} data-testid="all-alerts-empty">
        No active bulletins right now - a quiet Sound.
      </p>
    );
  }

  return (
    <div className={styles.allAlerts} data-testid="all-alerts">
      {items.map((a) => {
        const details = alertDetails(a);
        return (
          <article key={a.id} className={styles.alertCard}>
            <h3>
              {a.title}
              {a.published && (
                <time dateTime={a.published}>{soundStamp(a.published)}</time>
              )}
            </h3>
            {details.map((detail) => (
              <p key={detail}>{detail}</p>
            ))}
            <p className={styles.alertRoutes}>
              {a.all_routes ? "All routes" : routeLabel(a.route_ids)}
            </p>
          </article>
        );
      })}
    </div>
  );
}
