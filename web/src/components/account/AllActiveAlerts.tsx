"use client";

import { useRouteTour } from "../chrome/RouteTour";
import { PAIRS } from "@/lib/trip/pairs";
import { useEffect, useMemo, useState } from "react";
import { makeTripFetchers } from "@/lib/data/trip-data";
import { soundStamp } from "@/lib/time/sound-time";
import { alertDetails } from "@/lib/trip/alert-text";
import type { AlertItem, AlertsDoc, PairsIndex } from "@/lib/trip/types";
import tripStyles from "@/components/trip/trip.module.css";
import { alertRoutes, groupAlerts, type AlertRoute } from "@/lib/trip/alert-groups";
import { AlertRoutePicker } from "./AlertRoutePicker";
import styles from "./alerts.module.css";

export function AllActiveAlerts() {
  const tour = useRouteTour();
  const fetchers = useMemo(() => makeTripFetchers(), []);
  const [alerts, setAlerts] = useState<AlertsDoc | null>(null);
  const [index, setIndex] = useState<PairsIndex | null>();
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
      void fetchers.index().then((doc) => alive && setIndex(doc ?? null));
    }, 0);
    return () => {
      alive = false;
      window.clearTimeout(t);
    };
  }, [fetchers, attempt]);

  if (!settled || (tour?.step === "alerts" && alerts && index === undefined)) return <p className={tripStyles.rangeNote}>Checking service alerts…</p>;

  if (!alerts) {
    return (
      <div className={styles.error}>
        <p role="alert">We couldn’t load service alerts. Check again before traveling.</p>
        <button data-guide="retry" type="button" onClick={() => {
          setSettled(false);
          setAttempt((n) => n + 1);
        }}>Try again</button>
      </div>
    );
  }

  const items = alerts.alerts;
  if (items.length === 0 && !(tour?.step === "alerts" && index)) {
    return (
      <p className={tripStyles.rangeNote} data-guide="empty" data-testid="all-alerts-empty">
        No active service alerts right now.
      </p>
    );
  }

  return <Bulletins items={items} index={index ?? null} />;
}

function Bulletins({ items, index }: { items: AlertItem[]; index: PairsIndex | null }) {
  const tour = useRouteTour();
  const pair = tour && PAIRS[tour.slug];
  const preferred = pair && index?.pairs.find(p => p.dep === pair.dep && p.arr === pair.arr)?.route_id;
  const [route, setRoute] = useState("");
  const [search, setSearch] = useState("");
  const routes = useMemo(() => alertRoutes(index, items), [index, items]);
  function choose(value: string) {
    setRoute(value);
    if (tour?.step === "alerts") {
      tour.showResult(preferred != null && String(preferred) === value ? value : undefined);
    }
  }
  const groups = groupAlerts(items, routes, route, search);
  const count = groups.reduce((sum, [, rows]) => sum + rows.length, 0);

  return (
    <div data-testid="all-alerts" data-guide={tour && (preferred == null || !routes.has(preferred)) ? "empty" : undefined}>
      <div className={styles.filters}>
        <AlertRoutePicker routes={routes} value={route} preferred={preferred ?? undefined} onSelect={choose} />
        <label>
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="10" cy="10" r="7" /><path d="m15 15 6 6" />
          </svg>
          <input type="search" aria-label="Search alerts" placeholder="Search alerts" value={search}
            onChange={(event) => setSearch(event.target.value)} />
        </label>
      </div>
      <div className={styles.results}>
        <span role="status">{count} {count === 1 ? "alert" : "alerts"}</span>
        {(route || search) && (
          <button data-guide="clearFilters" onClick={() => { choose(""); setSearch(""); }}>Clear filters</button>
        )}
      </div>
      {!count && <p className={styles.empty}>No alerts match these filters.</p>}
      {groups.map(([label, rows]) => (
        <section className={styles.group} key={label} aria-label={label}>
          <h2>{label}</h2>
          <div>
            {rows.map((item) => (
              <Bulletin key={item.id} item={item} routes={routes} />
            ))}
          </div>
        </section>
      ))}
      <p className={styles.credit}>Washington State Ferries · Pacific time</p>
    </div>
  );
}

function Bulletin({ item, routes }: {
  item: AlertItem; routes: Map<number, AlertRoute>;
}) {
  const paragraphs = alertDetails(item);
  const ids = [...new Set(item.route_ids)];
  const scopes = ids.flatMap((id) => routes.get(id)?.terminals.length ? [routes.get(id)!.label] : []);
  const missing = ids.filter((id) => !routes.get(id)?.terminals.length);
  const showScope = !item.all_routes && ids.length > 1;
  const headline = (
    <span className={styles.headline}>
      <span>{item.title}</span>
      {item.published && Number.isFinite(Date.parse(item.published)) && (
        <time dateTime={item.published}>{soundStamp(item.published)}</time>
      )}
    </span>
  );
  if (!paragraphs.length && !showScope) return <article>{headline}</article>;
  return (
    <details>
      <summary>{headline}</summary>
      <div className={styles.body}>
        {showScope && scopes.length > 0 && <p className={styles.scope}>{scopes.join(" · ")}</p>}
        {paragraphs.map((text) => <p key={text}>{text}</p>)}
        {showScope && missing.length > 0 && (
          <p className={styles.scope}>WSF route codes {missing.join(", ")}</p>
        )}
      </div>
    </details>
  );
}
