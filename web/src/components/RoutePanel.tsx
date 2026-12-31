"use client";
import { useKitsap } from "@/hooks/use-kitsap";

// Route filter control (owner's ask, 2026-08-20: checkboxes that hide
// routes, saved as a preference - "I care mostly about where Bremerton
// and Southworth routes are; the others become noise"). A circle above
// the boat FAB (owner's placement call, 2026-08-21: the top-right pill
// sat on the clock) whose icon is two boats joined by a dotted S-curve;
// it opens a checklist card. Unchecking a route hides its boats and
// exclusive terminals. Preference persists per device (localStorage);
// ambient applies it with no panel of its own.

import { useEffect, useRef, useState } from "react";
import {
  ROUTES,
  ALL_ROUTES,
  FAST_ROUTES,
  FAST_UNASSIGNED,
  routeForPair,
  readHiddenRoutes,
  readHideOutOfService,
  writeHiddenRoutes,
  writeHideOutOfService,
} from "@/lib/map/routes";
import { useRouteTour } from "@/components/chrome/RouteTour";
import type { VesselFix } from "@/lib/data/types";
import { PAIRS } from "@/lib/trip/pairs";
import styles from "./route-panel.module.css";

/** Two boats joined by a dotted S-curve - the route, as the map draws
 *  routes. Hulls match the FAB's silhouette language. */
function RouteGlyph() {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
      <path
        d="M6.2 16.4 C 13.4 15.4, 10.2 9.6, 17.6 8.6"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeDasharray="0.1 3"
      />
      <g fill="currentColor">
        <rect x="3.4" y="17.1" width="3.6" height="1.6" rx="0.5" />
        <path d="M1.4 19.1h8.2l-1.4 2.3H2.8z" />
        <rect x="16.4" y="2.9" width="3.6" height="1.6" rx="0.5" />
        <path d="M14.4 4.9h8.2l-1.4 2.3h-5.4z" />
      </g>
    </svg>
  );
}

function RouteHeading() {
  const [showHelp, setShowHelp] = useState(false);
  const help = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!showHelp) return;
    function dismiss(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      event.preventDefault();
      setShowHelp(false);
    }
    function outside(event: PointerEvent) {
      if (!help.current?.contains(event.target as Node)) setShowHelp(false);
    }
    document.addEventListener("keydown", dismiss);
    document.addEventListener("pointerdown", outside);
    return () => {
      document.removeEventListener("keydown", dismiss);
      document.removeEventListener("pointerdown", outside);
    };
  }, [showHelp]);

  return (
    <div className={styles.title}>
      <h2>Select visible routes</h2>
      <div ref={help}
        onPointerEnter={event => { if (event.pointerType === "mouse") setShowHelp(true); }}
        onPointerLeave={event => { if (event.pointerType === "mouse") setShowHelp(false); }}
      >
        <button type="button" className={styles.info} aria-label="About route visibility"
          aria-describedby="route-help" aria-expanded={showHelp}
          onFocus={event => { if (event.currentTarget.matches(":focus-visible")) setShowHelp(true); }}
          onBlur={() => setShowHelp(false)}
          onClick={event => {
            // A mouse click follows hover. Keep the explanation open.
            const mouse = "pointerType" in event.nativeEvent && event.nativeEvent.pointerType === "mouse";
            setShowHelp(value => mouse || !value);
          }}
        >
          <svg aria-hidden="true" width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6">
            <circle cx="10" cy="10" r="8.3" />
            <path d="M10 9v5M10 6v.3" strokeLinecap="round" />
          </svg>
        </button>
        <div id="route-help" role="tooltip" className={styles.help} hidden={!showHelp}>
          Checked routes appear on the map. Unchecked routes are hidden.
          <p><strong>Out-of-service boats</strong> aren’t available for passenger trips.</p>
        </div>
      </div>
    </div>
  );
}

export function RoutePanel({
  fast,
  onChange,
  onOosChange,
  tourSlug,
  noBoat,
}: {
  fast: VesselFix[];
  tourSlug?: string;
  noBoat?: boolean;
  onChange: (hidden: ReadonlySet<string>) => void;
  onOosChange: (hide: boolean) => void;
}) {
  const tour = useRouteTour();
  const [open, setOpen] = useState(false);
  const pair = tourSlug && PAIRS[tourSlug];
  const preferred = pair && routeForPair(pair);
  const [hidden, setHidden] = useState<ReadonlySet<string>>(new Set());
  const [hideOos, setHideOos] = useState(false);
  const cardRef = useRef<HTMLDivElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Async read, same pattern as the notice cards: keeps the stored
    // preference out of the render-sync path.
    const t = window.setTimeout(() => {
      setHidden(readHiddenRoutes());
      setHideOos(readHideOutOfService());
    }, 0);
    return () => window.clearTimeout(t);
  }, []);

  useEffect(() => {
    if (!open) return;
    const close = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, [open]);

  const apply = (next: ReadonlySet<string>) => {
    setHidden(next);
    writeHiddenRoutes(next);
    onChange(next);
  };

  const toggle = (abbrev: string) => {
    const next = new Set(hidden);
    if (next.has(abbrev)) next.delete(abbrev);
    else next.add(abbrev);
    apply(next);
  };

  const toggleOos = () => {
    const next = !hideOos;
    setHideOos(next);
    writeHideOutOfService(next);
    onOosChange(next);
  };

  // Boat-only toggles affect the accent, never the route count.
  const beta = useKitsap();
  const routes = beta ? ALL_ROUTES : ROUTES;
  const hiddenCount = routes.filter(r => hidden.has(r.abbrev)).length;
  const filtering = hiddenCount > 0 || (beta && hidden.has(FAST_UNASSIGNED)) || hideOos;

  return (
    <div
      className={open ? `${styles.root} ${styles.rootOpen}` : styles.root}
      ref={rootRef}
      data-testid="route-panel"
    >
      <button
        type="button"
        className={filtering ? `${styles.circle} ${styles.circleActive}` : styles.circle}
        aria-label="Routes"
        data-guide={noBoat ? "noBoat" : "routes"}
        aria-expanded={open}
        onClick={() => {
          if (tour?.step === "map") tour.go("routes");
          if (tour?.step === "routes" && !open) tour.showResult();
          if (!open && cardRef.current) cardRef.current.scrollTop = 0;
          setOpen(!open);
        }}
      >
        <RouteGlyph />
        {hiddenCount > 0 && (
          <span className={styles.badge} data-testid="route-count" aria-hidden="true">
            {routes.length - hiddenCount}
          </span>
        )}
      </button>

      {/* Keep the card mounted so a quick second tap reverses the motion. */}
      <div ref={cardRef} inert={!open} className={styles.card} role="group" aria-label="Show routes">
        <RouteHeading />
        {preferred && (
          <button data-guide={open ? "only" : undefined} type="button" className={`${styles.all} ${styles.only}`}
            onClick={() => {
              apply(new Set([FAST_UNASSIGNED, ...ALL_ROUTES.filter((r) => r !== preferred).map((r) => r.abbrev)]));
              setOpen(false);
              if (tour?.step === "routes") tour.showResult("Only " + preferred.label + " boats are shown");
            }}>
            Show only {preferred.label}
          </button>
        )}
        <div className={styles.heading}>Washington State Ferries</div>
        {ROUTES.map((r) => (
          <label key={r.abbrev} className={styles.row}>
            <input
              type="checkbox"
              checked={!hidden.has(r.abbrev)}
              onChange={() => toggle(r.abbrev)}
            />
            {r.label}
          </label>
        ))}
        <label className={styles.row}>
          <input type="checkbox" checked={!hideOos} onChange={toggleOos} />
          Out-of-service boats
        </label>
        {beta && <div role="group" aria-label="Kitsap Fast Ferries (beta)" className={styles.fast}>
          <div className={styles.heading}>Kitsap Fast Ferries (beta)</div>
          {[...FAST_ROUTES, { abbrev: FAST_UNASSIGNED, label: "No confirmed route" }].map(({ abbrev, label }) => {
            const boats = fast.filter(boat => boat.routes.includes(abbrev));
            return (
              <label className={styles.row} key={abbrev}>
                <input type="checkbox" checked={!hidden.has(abbrev)}
                  onChange={() => toggle(abbrev)} aria-label={label + " (Fast Ferry)"} />
                <span>{label}
                  {boats.length > 0 && <small className={styles.names}>{boats.map(b => b.name).join(", ")}</small>}
                </span>
              </label>
            );
          })}
        </div>}
        <button
          type="button"
          className={styles.all}
          disabled={hidden.size === 0}
          onClick={() => apply(new Set())}
        >
          Show all routes
        </button>
      </div>
    </div>
  );
}
