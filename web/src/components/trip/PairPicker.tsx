"use client";
import { useKitsap } from "@/hooks/use-kitsap";

// From/To picker over the 38 published pairs. "To" is filtered to real
// mates of the chosen departure - impossible trips are unselectable, not
// an error state. Remembers your last-viewed run.

import { googleEvent } from "@/lib/analytics/google";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTripMemory } from "@/components/nav/TripMemory";
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { readStorage, YOUR_RUN_KEY } from "@/lib/storage";
import { ROUTES } from "@/lib/trip/routes";
import { PAIRS as WSF } from "@/lib/trip/pairs";
import styles from "./trip.module.css";

// localStorage as an external store: hydration-safe (server snapshot is
// null, so the chip appears only after mount) and lint-clean.
function subscribeStorage(cb: () => void) {
  window.addEventListener("storage", cb);
  return () => window.removeEventListener("storage", cb);
}

function readYourRun(): string | null {
  return readStorage(YOUR_RUN_KEY);
}

export function PairPicker() {
  const beta = useKitsap();
  const routes = beta ? ROUTES : WSF;
  const router = useRouter();
  const [, remember] = useTripMemory();
  useEffect(() => remember("/trip"), [remember]);
  const yourRunSlug = useSyncExternalStore(subscribeStorage, readYourRun, () => null);
  const yourRun =
    yourRunSlug && routes[yourRunSlug] ? { slug: yourRunSlug, entry: routes[yourRunSlug] } : null;

  const go = (to: string) => {
    if (Object.hasOwn(routes, to)) {
      googleEvent("search", { search_term: to });
      router.push(`/trip/${to}`);
    }
  };

  return (
    <div>
      {yourRun && (
        <Link href={`/trip/${yourRun.slug}`} className={styles.yourRun}>
          <span>Your run: {yourRun.entry.depName} → {yourRun.entry.arrName}</span>
          <strong>View sailings ›</strong>
        </Link>
      )}
      <CrossingPicker key={beta ? "beta" : "public"} onChoose={go} />
    </div>
  );
}

export function useCrossingPicker(initialSlug = "", routes = WSF) {
  const [from, setFrom] = useState(initialSlug ? String(routes[initialSlug]!.dep) : "");
  const [to, setTo] = useState(initialSlug);
  const departures = useMemo(() => {
    const names = new Map<number, string>();
    for (const entry of Object.values(routes)) names.set(entry.dep, entry.depName);
    return [...names.entries()].sort((a, b) => a[1].localeCompare(b[1]));
  }, [routes]);

  const arrivals = useMemo(() => {
    if (from === "") return [];
    const dep = Number(from);
    return Object.entries(routes)
      .filter(([, e]) => e.dep === dep)
      .map(([slug, e]) => ({ slug, name: e.arrName }))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [from, routes]);

  function chooseFrom(id: string) {
    if (id === from) return;
    setFrom(id);
    setTo("");
  }
  return { departures, arrivals, from, to, chooseFrom, setTo };
}

function CrossingPicker({ onChoose }: { onChoose: (slug: string) => void }) {
  const { departures, arrivals, from, to, chooseFrom, setTo } = useCrossingPicker("", useKitsap() ? ROUTES : WSF);
  return (
      <div className={styles.picker} data-testid="pair-picker">
        <label>
          From
          <select
            aria-label="From"
            value={from}
            onChange={(e) => chooseFrom(e.target.value)}
          >
            <option value="">Choose a terminal…</option>
            {departures.map(([id, name]) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </select>
        </label>
        <label>
          To
          <select
            aria-label="To"
            value={to}
            onChange={(e) => setTo(e.target.value)}
            disabled={from === ""}
          >
            <option value="">{from === "" ? "Pick a departure first" : "Choose a destination…"}</option>
            {arrivals.map((a) => (
              <option key={a.slug} value={a.slug}>
                {a.name}{ROUTES[a.slug]?.fastOnly && " (beta)"}
              </option>
            ))}
          </select>
        </label>
        <button
          className={styles.go}
          onClick={() => onChoose(to)}
          disabled={to === ""}
        >
          Next sailings
        </button>
      </div>
  );
}

export function KitsapDirectory() {
  const enabled = useKitsap();
  if (!enabled) return null;
  return (
    <div>
      <h3>Kitsap Fast Ferries (beta)</h3>
      {Object.entries(ROUTES).filter(([, pair]) => pair.fast).map(([slug, pair]) =>
        <Link key={slug} prefetch={false} href={"/trip/" + slug + "/?mode=walk"}>
          {pair.depName} → {pair.arrName}
        </Link>)}
    </div>
  );
}
