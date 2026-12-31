"use client";

import { LiveLink } from "./LiveLink";
import { FastFerryDetails } from "./FastFerryDetails";
import { fastFerryById } from "@/lib/data/fast-ferries";
import { regionalLeg } from "@/lib/data/scenic";
import { modelFor, onScenicRoute } from "@/lib/data/ferry-models";
import { vesselProfile } from "@/lib/data/vessel-profile";
import { useEffect, useRef, useState } from "react";
import {
  getTerminalDims,
  getVesselDims,
  peekTerminalDims,
  peekVesselDims,
  type TerminalDim,
  type VesselDim,
} from "@/lib/data/dims";
import type { FleetUpdate } from "@/lib/data/fleet-poller";
import { PAIRS } from "@/lib/trip/pairs";
import type { VesselFix } from "@/lib/data/types";
import { asOf, soundClock } from "@/lib/time/sound-time";
import { departureLateMinutes } from "@/lib/vessel-timing";
import { ScheduleDisclosure } from "./ScheduleDisclosure";
import styles from "./vessel-card.module.css";

function runLine(fix: VesselFix, terms: Map<number, TerminalDim> | null): string {
  const dep = terms?.get(fix.dep)?.name ?? `terminal ${fix.dep}`;
  if (fix.state === "yard") return `Resting at ${dep}`;
  if (fix.arr != null) {
    const arr = terms?.get(fix.arr)?.name ?? `terminal ${fix.arr}`;
    return `${dep} → ${arr}`;
  }
  return fix.state === "docked" ? `At dock in ${dep}` : dep;
}

function statusLine(fix: VesselFix): string | null {
  switch (fix.state) {
    case "underway":
      return null;
    case "docked":
      return "At dock";
    case "yard":
      return "Out of service";
    case "stale":
      return `Position ${asOf(new Date(Date.now() - fix.age_s * 1000))}`;
  }
}

function ClassDrawing({ vessel }: { vessel: VesselDim }) {
  const [failed, setFailed] = useState(false);
  const profile = vesselProfile(vessel.drawing);
  if (failed || !profile) return null;
  return (
    <figure className={styles.drawing} data-testid="class-drawing">
      {/* eslint-disable-next-line @next/next/no-img-element -- a plain img
          with explicit dimensions; next/image adds nothing under
          images.unoptimized and this card renders client-side only */}
      <img
        {...profile}
        alt={`Side view of a ${vessel.class}-class ferry`}
        onError={() => setFailed(true)}
      />
    </figure>
  );
}

export function VesselCard({
  fix,
  fleet,
  onClose,
}: {
  fix: VesselFix;
  fleet: FleetUpdate;
  onClose: () => void;
}) {
  // The whole maps, not this boat's row: switching boats then derives the
  // new class/drawing in the same render as the new name, with no frame
  // showing the previous boat's class under the new one's name. Seeded from
  // the caches so a card that opens after the idle warm-up (page.tsx)
  // renders complete on its first frame - the entry animation must not run
  // over a card still growing as fetches land.
  const [vesselDims, setVesselDims] = useState<Map<number, VesselDim> | null>(peekVesselDims);
  const [terms, setTerms] = useState<Map<number, TerminalDim> | null>(peekTerminalDims);
  const dim = vesselDims?.get(fix.id) ?? null;

  useEffect(() => {
    let alive = true;
    if (!vesselDims) {
      getVesselDims()
        .then((m) => alive && setVesselDims(m))
        .catch(() => {});
    }
    if (!terms) {
      getTerminalDims()
        .then((m) => alive && setTerms(m))
        .catch(() => {});
    }
    return () => {
      alive = false;
    };
  }, [vesselDims, terms]);

  useEffect(() => {
    // Warm the schedule chunk (ScheduleDisclosure loads it on demand): the
    // disclosure tap must not wait on it.
    void import("./VesselSchedule");
  }, []);

  const fast = fix.fast && fastFerryById.get(fix.id);
  const status = statusLine(fix);
  const island = onScenicRoute(fix, 3);
  const leg = regionalLeg(fix);
  const liveCrossing = leg || island || onScenicRoute(fix);
  const path = leg?.path ?? (island ? "/crossing/bainbridge/" : "/crossing/");
  const leftAt = fix.left ? soundClock(new Date(fix.left)) : null;
  const departureLateMin = departureLateMinutes(fix);
  const eta = fix.eta && fix.state === "underway" ? soundClock(new Date(fix.eta)) : null;
  const depName = terms?.get(fix.dep)?.name ?? `terminal ${fix.dep}`;
  const arrName =
    fix.arr != null ? (terms?.get(fix.arr)?.name ?? `terminal ${fix.arr}`) : null;

  const closeButton = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const previous = document.activeElement;
    closeButton.current?.focus({ preventScroll: true });
    return () => {
      if (previous instanceof HTMLElement && previous.isConnected) previous.focus({ preventScroll: true });
    };
  }, [fix.id]);

  return (
    <aside data-vessel-sheet="" className={styles.card} data-testid="vessel-card" aria-label={fix.name}
      onKeyDown={(event) => { if (event.key === "Escape") onClose(); }}>
      <div className={styles.sheetHeader}>
      <button data-guide="closeBoat" ref={closeButton} className={styles.close} onClick={onClose} aria-label="Close vessel details">
        ×
      </button>
      <h2 className={`display ${styles.name}`}>{fix.name}</h2>
      </div>
      {fast ? <FastFerryDetails boat={fast} fix={fix} /> : <>
      {dim && <p className={styles.klass}>{dim.class} class
        {modelFor(fix.id)?.name === fix.name && <> · {liveCrossing ? <LiveLink href={`${path}?vessel=${fix.id}&v=3&live=1`} /> :
          <a href={`${path}?vessel=${fix.id}&v=3&t=830`}>Preview in 3D</a>}</>}
      </p>}
      {arrName ? (
        <div className={styles.route} data-testid="route-timing">
          <div className={styles.endpoint} data-testid="route-origin">
            <span className={styles.endpointTime} aria-hidden={!leftAt}>
              {leftAt ? `Left at ${leftAt}` : "\u00a0"}
              {departureLateMin !== null && (
                <span className={styles.endpointLate}> {departureLateMin} min late</span>
              )}
            </span>
            <span className={styles.terminal}>{depName}</span>
          </div>
          <span className={styles.arrow} aria-hidden>
            →
          </span>
          <div
            className={`${styles.endpoint} ${styles.destination}`}
            data-testid="route-destination"
          >
            <span className={styles.endpointTime} aria-hidden={!eta}>
              {eta ? `Est. arrival ${eta}` : "\u00a0"}
            </span>
            <span className={styles.terminal}>{arrName}</span>
          </div>
        </div>
      ) : (
        <p className={styles.run}>{runLine(fix, terms)}</p>
      )}
      {status && <p className={styles.status}>{status}</p>}
      {dim && (
        <div className={styles.profile}>
          <div>
            <ClassDrawing key={dim.drawing} vessel={dim} />
            <p className={styles.facts}>
              {dim.max_passengers.toLocaleString()} passengers · {dim.reg_deck_space} vehicles ·
              built {dim.year_built}
              {dim.year_rebuilt ? `, rebuilt ${dim.year_rebuilt}` : ""}
            </p>
          </div>
        </div>
      )}
      {(() => {
        // The card must never be a dead end: an inline look at this run's
        // schedule, expanded in place rather than navigating away. Keyed on
        // the vessel so a different boat always gets a fresh, closed
        // disclosure (see ScheduleDisclosure).
        const entry = Object.entries(PAIRS).find(
          ([, e]) => e.dep === fix.dep && e.arr === fix.arr,
        );
        if (!entry) return null;
        const [, pair] = entry;
        return <ScheduleDisclosure key={fix.id} pair={pair} fleet={fleet} />;
      })()}
      </>}
    </aside>
  );
}
