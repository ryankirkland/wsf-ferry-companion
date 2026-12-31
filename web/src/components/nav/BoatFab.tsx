"use client";
import { useKitsap } from "@/hooks/use-kitsap";

// The boat-button drawer: on the map it is the doorway to everything
// else; on every (site) page it is the narrow-screen navigation (wide
// screens get the SideNav rail). /ambient stays chromeless.

import { usePathname, useSearchParams } from "next/navigation";
import type { VesselFix } from "@/lib/data/types";
import { NavIcon } from "./NavIcon";
import { useTripMemory } from "./TripMemory";
import Link from "next/link";
import { Suspense, useRef, useState, useSyncExternalStore } from "react";
import { COGNITO_CLIENT_ID } from "@/config";
import { readStorage, YOUR_RUN_KEY } from "@/lib/storage";
import { ROUTES as PAIRS } from "@/lib/trip/routes";
import { useTourAlertsNavigation } from "../chrome/RouteTour";
import { brand } from "@/components/chrome/Brand";
import styles from "./nav.module.css";

// Session presence WITHOUT the Cognito SDK: the SDK persists the signed-in
// username under this well-known key, and this drawer only needs to choose
// between "Account" and "Sign in" for a link label. Importing useAuth here
// dragged 109 KB of SRP crypto into the map landing page (audit finding:
// bundle-conditional); the pages behind the link do real auth.
const AUTH_USER_KEY = `CognitoIdentityServiceProvider.${COGNITO_CLIENT_ID}.LastAuthUser`;

function subscribeStorage(cb: () => void) {
  window.addEventListener("storage", cb);
  return () => window.removeEventListener("storage", cb);
}

function readYourRun(): string | null {
  return readStorage(YOUR_RUN_KEY);
}

function readAuthUser(): string | null {
  return readStorage(AUTH_USER_KEY);
}

// Static SVG hoisted to module scope: BoatFab re-renders with every fleet
// poll, and this glyph never changes (rendering-hoist-jsx).
const boatGlyph = (
  <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden fill="none">
    <path d="M3.5 15.5h17l-1.6 3.2a2 2 0 0 1-1.8 1.1H6.9a2 2 0 0 1-1.8-1.1z" fill="currentColor" />
    <path d="M6.5 15V11a1 1 0 0 1 1-1h9a1 1 0 0 1 1 1v4" stroke="currentColor" strokeWidth="1.6" />
    <path d="M10 10V7.5a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1V10" stroke="currentColor" strokeWidth="1.6" />
  </svg>
);

export function BoatFab({
  vessels,
  selectVessel,
}: {
  vessels?: readonly VesselFix[];
  selectVessel?: (id: number) => void;
}) {
  const [open, setOpen] = useState(false);
  const authUser = useSyncExternalStore(subscribeStorage, readAuthUser, () => null);
  const yourRunSlug = useSyncExternalStore(subscribeStorage, readYourRun, () => null);
  const beta = useKitsap();
  const yourRun = yourRunSlug && (beta || !PAIRS[yourRunSlug]?.fastOnly) && PAIRS[yourRunSlug] ? PAIRS[yourRunSlug] : null;

  const dialog = useRef<HTMLDialogElement>(null);
  const path = usePathname();
  const tourAlerts = useTourAlertsNavigation();
  const [lastTrip] = useTripMemory();
  const close = () => dialog.current?.close();

  return (
    <>
      <div className={styles.dock}>
        <nav aria-label="Quick links" className={styles.quick}>
          <Link href="/" data-guide="home" aria-current={path === "/" ? "page" : undefined}>
            <NavIcon name="map" />Map
          </Link>
          <Link
            href={path.startsWith("/trip") || (!beta && PAIRS[lastTrip.split("/")[2]!]?.fastOnly) ? "/trip" : lastTrip}
            aria-current={path.startsWith("/trip") ? "page" : undefined}
          >
            <NavIcon name="schedule" />Schedule
          </Link>
          {path.startsWith("/alerts") ? (
            <Suspense fallback={<AlertsLink current />}>
              <CurrentAlertsLink />
            </Suspense>
          ) : <AlertsLink />}
        </nav>
        <button
          className={styles.fab}
          aria-label="More destinations"
          aria-expanded={open}
          data-testid="boat-fab"
          onClick={() => {
            dialog.current?.showModal();
            setOpen(true);
          }}
        >
          {boatGlyph}
          <span className={styles.more}><NavIcon name="more" />More</span>
        </button>
      </div>

      <dialog
        ref={dialog}
        aria-label="All destinations"
        className={styles.drawer}
        data-testid="nav-drawer"
        onClose={() => setOpen(false)}
        onClick={(e) => {
          if (e.target === e.currentTarget && e.clientX > e.currentTarget.getBoundingClientRect().right)
            close();
        }}
      >
        <div className={styles.drawerHead}>
          {brand}
          <button className={styles.close} aria-label="Close" onClick={close}>
            ×
          </button>
        </div>
        {open && vessels?.length && selectVessel ? (
          <details className={styles.fleet}>
            <summary>Find a ferry by name</summary>
            {[...vessels]
              .sort((a, b) => a.name.localeCompare(b.name))
              .map((boat) => (
                <button
                  key={boat.id}
                  onClick={() => {
                    close();
                    selectVessel(boat.id);
                  }}
                >
                  {boat.name}
                  {boat.fast ? " · Fast Ferry (beta)" : boat.insvc ? "" : " (out of service)"}
                </button>
              ))}
          </details>
        ) : null}
        <nav className={styles.links}>
          <Link href="/" onClick={close}>
            Live map
            <span>The Sound, right now</span>
          </Link>
          <Link href="/trip" onClick={close}>
            Sailing schedule
            <span>Next sailings, live status, fares</span>
          </Link>
          {yourRun && yourRunSlug && (
            <Link href={`/trip/${yourRunSlug}`} onClick={close}>
              Your run: {yourRun.depName} → {yourRun.arrName}
              <span>Straight to your crossing</span>
            </Link>
          )}
          <Link href="/stats" onClick={close}>
            On-time record
            <span>24 years of departures, by route and boat</span>
          </Link>
          <Link href="/alerts" onClick={close} onNavigate={tourAlerts}>
            Ferry Alerts
            <span>Your crossing, your window, one email</span>
          </Link>
          <Link href="/ambient" onClick={close}>
            Ambient mode
            <span>The Sound on a wall, all day</span>
          </Link>
          <Link href="/crossing" prefetch={false} onClick={close}>
            Scenic crossing
            <span>Bremerton and Seattle in 3D</span>
          </Link>
          <Link href="/crossing/bainbridge/" prefetch={false} onClick={close}>
            Bainbridge crossing
            <span>Follow a live Seattle ferry in 3D</span>
          </Link>
          <Link href={"/feedback/?from=" + encodeURIComponent(path.replace(/\/?$/, "/"))} prefetch={false} onClick={close}>
            Send feedback
            <span>Report a problem or suggest a change</span>
          </Link>
          {authUser ? (
            <Link href="/account" onClick={close}>
              Account
              <span>{authUser.includes("@") ? authUser : "Email and password"}</span>
            </Link>
          ) : (
            <Link href="/account?next=/alerts" onClick={close}>
              Sign in
              <span>Create an account for ferry alerts</span>
            </Link>
          )}
        </nav>
        {!yourRun && (
          <nav className={styles.links} aria-label="Popular schedules">
            <strong>Popular schedules</strong>
            <Link href="/trip/seattle-bainbridge-island" prefetch={false} onClick={close}>
              Seattle → Bainbridge Island
            </Link>
            <Link href="/trip/edmonds-kingston" prefetch={false} onClick={close}>
              Edmonds → Kingston
            </Link>
            <Link href="/trip/mukilteo-clinton" prefetch={false} onClick={close}>
              Mukilteo → Clinton
            </Link>
          </nav>
        )}
      </dialog>
    </>
  );
}

function AlertsLink({ current, query = "" }: { current?: boolean; query?: string }) {
  const tourAlerts = useTourAlertsNavigation();
  const href = query ? `/alerts/?${query}` : "/alerts/";
  return (
    <Link href={href} data-guide="service" onNavigate={tourAlerts ?? (current ? (event) => {
      event.preventDefault();
      window.history.replaceState(null, "", href);
      window.scrollTo(0, 0);
    } : undefined)} aria-current={current ? "page" : undefined}>
      <NavIcon name="alerts" />Alerts
    </Link>
  );
}

// Keep the crossing from Get alerts when returning to Your alerts.
// Only this link needs a search-parameter boundary in the static export.
function CurrentAlertsLink() {
  const params = useSearchParams();
  const query = new URLSearchParams();
  for (const key of ["dep", "arr"]) {
    const value = params.get(key);
    if (value) query.set(key, value);
  }
  return <AlertsLink current query={query.toString()} />;
}
