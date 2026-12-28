"use client";

import { useRouteTour } from "../chrome/RouteTour";
import { useLayoutEffect, useRef, useState } from "react";
import type { CapacitySailing } from "@/lib/stats/types";
import type { GhostCancel } from "@/lib/trip/day";
import type { Signal } from "@/lib/trip/signal";
import type { AlertItem, Sailing } from "@/lib/trip/types";
import { CancelledSlotRow } from "./CancelledSlotRow";
import type { BoardOptions } from "./SailingBoard";
import { DepartureRow } from "./DepartureRow";
import styles from "./trip.module.css";

export interface DepartureItem {
  sailing: Sailing;
  signal: Signal;
  cancelledReason: string | null;
  /** An unmatched cancel names this row's time - see DayView.rowNotes. */
  cancelNote?: string | null;
}

type Row = { kind: "sailing"; item: DepartureItem } | { kind: "ghost"; ghost: GhostCancel };

function rowMs(r: Row): number {
  return r.kind === "sailing" ? r.item.sailing.depart_ms : r.ghost.depart_ms;
}

/** The day's departures with everything before the next boat collapsed -
 * the answer should be the first thing on screen, not a scroll hunt. */
export function DepartureList({
  items,
  nextIndex,
  crossingMin,
  capacity,
  ghosts = [],
  alertForGhost,
  nowMs,
  routePassengerOnly = false,
  board,
}: {
  board?: BoardOptions;
  items: DepartureItem[];
  nextIndex: number;
  crossingMin: number | null;
  /** Live drive-up readings keyed by depart_ms - the same instant WSF puts
   *  on both the schedule and the space feed. */
  capacity?: Map<number, CapacitySailing>;
  /** Cancelled slots with no row of their own, interleaved by time. Past
   *  ones collapse with the earlier sailings; a future one always shows,
   *  even ahead of the next real boat - that is the slot a rider is
   *  looking for. The count on the button is sailings only. */
  ghosts?: GhostCancel[];
  alertForGhost?: (ghost: GhostCancel) => AlertItem | null;
  /** The page clock; a ghost slot behind it fades like a departed row. */
  nowMs?: number;
  /** routedetails' whole-route flag; each row also reads its own LoadingRule. */
  routePassengerOnly?: boolean;
}) {
  const list = useRef<HTMLUListElement>(null);
  const tour = useRouteTour();
  const result = tour?.step === "dates" ? tour.result : undefined;
  useLayoutEffect(() => {
    // A short screen or a service notice can push the new day's first
    // departure behind the tour. Reveal it once, even if data arrived late.
    const first = list.current?.firstElementChild;
    if (!result || !first) return;
    const panel = document.querySelector('[data-tour="dates"]');
    if (!panel) return;
    const row = first.getBoundingClientRect();
    const overlap = row.bottom + 12 - panel.getBoundingClientRect().top;
    if (overlap > 0) window.scrollBy({ top: Math.min(overlap, Math.max(0, row.top - 12)) });
  }, [result]);
  const [showEarlier, setShowEarlier] = useState(false);
  // An upcoming cancellation may precede the next operating sailing.
  // Collapse only the past so a rider can still find their cancelled boat.
  const firstCancellation = nowMs === undefined ? -1 : items.findIndex(
    (item) => (item.cancelledReason !== null || item.sailing.fast?.unconfirmed) && item.sailing.depart_ms >= nowMs,
  );
  const start = firstCancellation < 0 ? nextIndex : Math.min(nextIndex, firstCancellation);
  const cut = showEarlier ? 0 : Math.max(0, start);
  const visible = items.slice(cut);
  const firstVisibleMs = visible[0]?.sailing.depart_ms ?? Infinity;
  const ghostShown = (g: GhostCancel) =>
    cut === 0 || (nowMs !== undefined ? g.depart_ms >= nowMs : g.depart_ms > firstVisibleMs);
  const rows: Row[] = [
    ...visible.map((item): Row => ({ kind: "sailing", item })),
    ...ghosts.filter(ghostShown).map((ghost): Row => ({ kind: "ghost", ghost })),
  ].sort((a, b) => rowMs(a) - rowMs(b));

  const earlier = start > 0 && (
    <button className={styles.earlier} onClick={() => {
        setShowEarlier(!showEarlier);
        if (board) {
          requestAnimationFrame(() => {
            list.current?.focus({ preventScroll: true });
            list.current?.scrollIntoView({ block: "start" });
          });
        }
      }}>
      {showEarlier ? "Hide earlier sailings" : `Show ${start} earlier sailing${start === 1 ? "" : "s"}`}
    </button>
  );
  return (
    <div>
      {(!board || showEarlier) && earlier}
      <ul ref={list} tabIndex={board ? -1 : undefined} className={styles.list} data-testid="departures">
        {rows.map((row) =>
          row.kind === "sailing" ? (
            <DepartureRow
              key={`${row.item.sailing.vessel_id}-${row.item.sailing.depart_ms}`}
              board={board}
              sailing={row.item.sailing}
              signal={row.item.signal}
              cancelledReason={row.item.cancelledReason}
              cancelNote={row.item.cancelNote ?? null}
              crossingMin={crossingMin}
              capacity={row.item.sailing.fast ? null : capacity?.get(row.item.sailing.depart_ms) ?? null}
              routePassengerOnly={routePassengerOnly}
            />
          ) : (
            <CancelledSlotRow
              key={`ghost-${row.ghost.depart_ms}`}
              ghost={row.ghost}
              alert={alertForGhost?.(row.ghost) ?? null}
              past={nowMs !== undefined && row.ghost.depart_ms < nowMs}
            />
          ),
        )}
      </ul>
      {board && !showEarlier && earlier}
    </div>
  );
}
