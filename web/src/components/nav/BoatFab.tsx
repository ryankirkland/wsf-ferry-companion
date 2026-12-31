"use client";
import { useKitsap } from "@/hooks/use-kitsap";

// The boat-button drawer: on the map it is the doorway to everything
// else; on every (site) page it is the narrow-screen navigation (wide
// screens get the SideNav rail). /ambient stays chromeless.

import { usePathname, useSearchParams } from "next/navigation";
import { NavIcon } from "./NavIcon";
import { useTripMemory } from "./TripMemory";
import Link from "next/link";
import { Suspense, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { COGNITO_CLIENT_ID } from "@/config";
import { readStorage } from "@/lib/storage";
import { ROUTES as PAIRS } from "@/lib/trip/routes";
import { useReplayTour, useTourAlertsNavigation } from "../chrome/RouteTour";
import { WelcomeSound } from "../chrome/WelcomeSound";
import styles from "./nav.module.css";

// Session presence WITHOUT the Cognito SDK: the SDK persists the signed-in
// username under this well-known key, and this drawer only needs to choose
// the account destination and sign-in hint. Importing useAuth here
// dragged 109 KB of SRP crypto into the map landing page (audit finding:
// bundle-conditional); the pages behind the link do real auth.
const AUTH_USER_KEY = `CognitoIdentityServiceProvider.${COGNITO_CLIENT_ID}.LastAuthUser`;

function subscribeStorage(cb: () => void) {
  window.addEventListener("storage", cb);
  return () => window.removeEventListener("storage", cb);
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

export function BoatFab() {
  const replay = useReplayTour();
  const trigger = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const authUser = useSyncExternalStore(subscribeStorage, readAuthUser, () => null);
  const beta = useKitsap();
  const dialog = useRef<HTMLDialogElement>(null);
  const path = usePathname();
  const [lastTrip] = useTripMemory();
  const close = () => dialog.current?.close();

  // The dock survives route changes. Back and Forward bypass the
  // destination links, so dismiss the modal on history traversal too.
  useEffect(() => {
    if (!open) return;
    function dismiss() {
      dialog.current?.close();
      setOpen(false);
    }
    window.addEventListener("popstate", dismiss);
    return () => window.removeEventListener("popstate", dismiss);
  }, [open]);

  if (path.startsWith("/ambient")) return null;
  const tab = open ? 3 : path === "/" ? 0 : path.startsWith("/trip") ? 1 : path.startsWith("/alerts") ? 2 : 3;
  return (
    <>
      <div className={styles.dock} data-tab={tab}>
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
          ref={trigger}
          className={styles.fab}
          aria-label="More destinations"
          aria-expanded={open}
          data-guide="more"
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
        aria-label="More destinations"
        className={styles.drawer}
        data-testid="nav-drawer"
        onClose={() => setOpen(false)}
        onClick={(e) => {
          if (e.target === e.currentTarget && e.clientX > e.currentTarget.getBoundingClientRect().right)
            close();
        }}
      >
        <div className={styles.drawerHead}>
          <button className={styles.close} aria-label="Close" onClick={close}>×</button>
          {open ? <WelcomeSound compact /> : null}
        </div>
        <div className={styles.drawerTitle}>Sound <span>Ferries</span></div>
        <nav className={styles.links} aria-label="Explore">
          {replay && (
            <button onClick={() => {
              close();
              if (trigger.current) replay(trigger.current);
            }}>
              <NavIcon name="tour" />Quick tour
            </button>
          )}
          <Link href="/crossing" prefetch={false} onClick={close}>
            <NavIcon name="scenic" />Scenic crossing
          </Link>
          <Link href="/ambient" onClick={close}>
            <NavIcon name="ambient" />Ambient mode
          </Link>
          <Link href="/mcp/" onClick={close}>
            <NavIcon name="mcp" />Sound Ferries MCP
          </Link>
        </nav>
        <nav className={styles.links} aria-label="About and support">
          <Link href="/about/" onClick={close}>
            <NavIcon name="about" />About Sound Ferries
          </Link>
          <Link href={"/feedback/?from=" + encodeURIComponent(path.replace(/\/?$/, "/"))} prefetch={false} onClick={close}>
            <NavIcon name="feedback" />Send feedback
          </Link>
          <Link href={authUser ? "/account" : "/account?next=/alerts"} onClick={close}>
            <NavIcon name="account" />
            <span>Account{authUser ? null : <small>Sign in or create an account</small>}</span>
          </Link>
        </nav>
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
  if (params.get("view") === "active") query.set("view", "active");
  return <AlertsLink current query={query.toString()} />;
}
