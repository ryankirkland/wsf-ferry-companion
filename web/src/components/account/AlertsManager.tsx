"use client";

// The subscription manager: your crossings, your windows. Signed-out
// visitors get the pitch and a door; signed-in riders manage
// subscriptions against the JWT API. ?dep=&arr= prefills the picker
// (pair pages link here with their own crossing).

import { googleEvent } from "@/lib/analytics/google";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouteTour } from "../chrome/RouteTour";
import { AccountView } from "./AccountView";
import { useAuth } from "@/hooks/use-auth";
import {
  ApiError,
  createSubscription,
  deleteSubscription,
  listSubscriptions,
  type Subscription,
} from "@/lib/data/alerts-api";
import { PAIRS } from "@/lib/trip/pairs";
import tripStyles from "@/components/trip/trip.module.css";
import styles from "./account.module.css";
import notices from "./alerts.module.css";
import { NavIcon } from "../nav/NavIcon";

const PRESETS: [string, string, string][] = [
  ["Morning", "05:00", "09:00"],
  ["Midday", "09:00", "15:00"],
  ["Evening", "15:00", "19:00"],
  ["Late", "19:00", "23:30"],
];

export function AlertsManager({ browse }: { browse: () => void }) {
  const { state, signOut, refresh } = useAuth();
  const signup = useRouteTour()?.step === "email";
  const params = useSearchParams();
  const pathname = usePathname();
  const crossing = Object.values(PAIRS).find(
    (p) => String(p.dep) === params.get("dep") && String(p.arr) === params.get("arr"),
  );
  // Send sign-in back to EXACTLY here - a "Get alerts for this run" deep
  // link must keep its ?dep&arr through the account flow.
  const nextHere = encodeURIComponent(
    `${pathname}${params.size ? `?${params.toString()}` : ""}`,
  );

  // The page shell (masthead, h1, foot note) is server-rendered by
  // app/alerts/page.tsx; this component owns only the session-dependent
  // middle, which cannot exist in static HTML.
  return (
    <>
      {state.status === "loading" && <p className={tripStyles.rangeNote}>Checking session…</p>}

      {state.status === "out" && signup && (
        <>
          <p>Verify your email, then choose when to receive delay and cancellation alerts. You can add more routes later.</p>
          <AccountView onAuthenticated={refresh} />
        </>
      )}
      {state.status === "out" && !signup && (
        <div className={notices.welcome} data-testid="signed-out">
          <span className={notices.bell}><NavIcon name="alerts" /></span>
          <h2>{crossing ? `${crossing.depName} → ${crossing.arrName}` : "Get alerts for your crossing"}</h2>
          <p>Choose {crossing ? "a travel window" : "a route and travel window"}.
            We’ll email you when WSF reports a delay or cancellation that may affect your trip.</p>
          <Link className={tripStyles.go} href={`/account?next=${nextHere}`}>
            Sign in or create an account
          </Link>
          <button onClick={browse}>Browse all alerts without signing in →</button>
        </div>
      )}

      {state.status === "in" && (
        <Manager
          idToken={state.idToken}
          email={state.email}
          onSignOut={signOut}
          prefill={{ dep: params.get("dep"), arr: params.get("arr") }}
        />
      )}
    </>
  );
}

function Manager({
  idToken,
  email,
  onSignOut,
  prefill,
}: {
  idToken: string;
  email: string;
  onSignOut: () => void;
  prefill: { dep: string | null; arr: string | null };
}) {
  const [subs, setSubs] = useState<Subscription[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const prefillSlug = useMemo(() => {
    if (!prefill.dep || !prefill.arr) return "";
    return (
      Object.entries(PAIRS).find(
        ([, e]) => e.dep === Number(prefill.dep) && e.arr === Number(prefill.arr),
      )?.[0] ?? ""
    );
  }, [prefill.dep, prefill.arr]);
  const [slug, setSlug] = useState(prefillSlug);
  const [start, setStart] = useState("15:00");
  const [end, setEnd] = useState("19:00");

  const load = useCallback(() => {
    listSubscriptions(idToken)
      .then(setSubs)
      .catch((e: unknown) => setError((e as Error).message));
  }, [idToken]);

  useEffect(() => {
    const t = window.setTimeout(load, 0);
    return () => window.clearTimeout(t);
  }, [load]);

  const add = async () => {
    const entry = PAIRS[slug];
    if (!entry || !Object.hasOwn(PAIRS, slug)) return;
    googleEvent("alert_attempt", { ferry_route: slug });
    setBusy(true);
    setError(null);
    try {
      await createSubscription(idToken, {
        dep: entry.dep,
        arr: entry.arr,
        window_start: start,
        window_end: end,
      });
      googleEvent("alert_subscribe", { ferry_route: slug });
      load();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Could not save - try again");
    } finally {
      setBusy(false);
    }
  };

  const remove = async (id: string) => {
    setBusy(true);
    try {
      await deleteSubscription(idToken, id);
      load();
    } finally {
      setBusy(false);
    }
  };

  const crossings = useMemo(
    () =>
      Object.entries(PAIRS)
        .map(([s, e]) => ({ slug: s, label: `${e.depName} → ${e.arrName}` }))
        .sort((a, b) => a.label.localeCompare(b.label)),
    [],
  );

  return (
    <>
      <div className={styles.signedInBar}>
        <span>{email}</span>
        <button onClick={onSignOut}>Sign out</button>
      </div>

      {subs === null && !error && <p className={tripStyles.rangeNote}>Loading subscriptions…</p>}
      {error && <p className={styles.error}>{error}</p>}

      {subs !== null && subs.length > 0 && (
        <ul className={styles.list} data-testid="sub-list">
          {subs.map((s) => (
            <li key={s.id} className={styles.subRow}>
              <span>
                <span className={styles.subRoute}>
                  {s.dep_name} → {s.arr_name}
                </span>{" "}
                <span className={styles.subWindow}>
                  {s.window_start}-{s.window_end}
                </span>
              </span>
              <button onClick={() => void remove(s.id)} disabled={busy}>
                Remove
              </button>
            </li>
          ))}
        </ul>
      )}
      {subs !== null && subs.length === 0 && (
        <p className={tripStyles.rangeNote}>No subscriptions yet - add your run below.</p>
      )}

      <div className={styles.card} data-testid="add-subscription">
        <label>
          Crossing
          <select data-guide="crossing" aria-label="Crossing" value={slug} onChange={(e) => setSlug(e.target.value)}>
            <option value="">Choose a crossing…</option>
            {crossings.map((c) => (
              <option key={c.slug} value={c.slug}>
                {c.label}
              </option>
            ))}
          </select>
        </label>

        <div className={styles.windowChips} role="group" aria-label="Time window">
          {PRESETS.map(([label, s, e]) => (
            <button
              key={label}
              type="button"
              className={start === s && end === e ? styles.chipActive : ""}
              onClick={() => {
                setStart(s);
                setEnd(e);
              }}
            >
              {label} {s}-{e}
            </button>
          ))}
        </div>

        <div className={styles.timeRow}>
          <label>
            From
            <input type="time" aria-label="Window start" value={start} onChange={(e) => setStart(e.target.value)} />
          </label>
          <label>
            To
            <input type="time" aria-label="Window end" value={end} onChange={(e) => setEnd(e.target.value)} />
          </label>
        </div>

        <button
          className={tripStyles.go}
          onClick={() => void add()}
          disabled={busy || !slug || start >= end}
        >
          {busy ? "Saving…" : "Subscribe"}
        </button>
        {start >= end && <span className={styles.hint}>The window must start before it ends.</span>}
      </div>
    </>
  );
}
