import Link from "next/link";
import type { ReactNode } from "react";
import type { CapacitySailing } from "@/lib/stats/types";
import type { Signal } from "@/lib/trip/signal";
import type { Sailing } from "@/lib/trip/types";
import { soundTimeShort } from "@/lib/time/sound-time";
import { DriveUpChip } from "./DriveUp";
import { SailingBoardRow, type BoardOptions } from "./SailingBoard";
import { SignalPill } from "./SignalPill";
import styles from "./trip.module.css";

const MIN = 60_000;

export interface DepartureRowProps {
  board?: BoardOptions;
  sailing: Sailing;
  signal: Signal;
  cancelledReason: string | null;
  /** A cancel the builder could not pin to this pair names this row's
   *  time (multi-terminal route): the row stays live and says so. */
  cancelNote?: string | null;
  crossingMin: number | null;
  /** WSF's live drive-up reading for THIS departure, joined on depart_ms;
   *  null whenever the terminal, the sailing, or the hour has none. */
  capacity?: CapacitySailing | null;
  /** routedetails.PassengerOnlyFlag for the whole route (quirk-filtered
   *  upstream); the row's own LoadingRule says the same per sailing. */
  routePassengerOnly?: boolean;
}

// schedule.Times.LoadingRule: 1 passengers only, 2 vehicles only, 3 both
// (wsdot-ferries.md). Who can board is a property of the sailing, so it
// is said on the row - never as a badge floating over the whole day.
const LOADING_NOTE: Record<number, string> = { 1: "Passengers only", 2: "Vehicles only" };

export function DepartureRow({
  board,
  sailing,
  signal,
  cancelledReason,
  cancelNote = null,
  crossingMin,
  capacity = null,
  routePassengerOnly = false,
}: DepartureRowProps) {
  const cancelled = cancelledReason !== null;
  const past = signal.state === "departed" || signal.state === "gone";
  const arriveMs = crossingMin !== null ? sailing.depart_ms + crossingMin * MIN : null;

  const onBoard = board && !cancelled && !past;
  const meta: ReactNode[] = [];
  if (cancelled) {
    meta.push(
      <span key="reason" className={styles.reason}>
        {cancelledReason}
      </span>,
    );
  } else {
    // The clock-form headline ("Leaves at 7:30 PM") just repeats the row's
    // own time cell, and gone rows already say it all by fading - show
    // only what adds information.
    const clockForm = signal.headline === `Leaves at ${soundTimeShort(sailing.depart_ms)}`;
    const later = onBoard && board.featured !== sailing;
    const status =
      signal.state === "gone"
        ? null
        : clockForm || (later && signal.state === "comfortable")
          ? signal.detail
          : `${signal.headline}${signal.detail ? ` · ${signal.detail}` : ""}`;
    if (onBoard && signal.state === "no-signal") meta.push(<span key="status">No live signal</span>);
    else if (status) meta.push(<span key="status">{status}</span>);
    if (!board && arriveMs !== null && !past) {
      meta.push(<span key="arr">~ arrives {soundTimeShort(arriveMs)}</span>);
    }
  }
  // Drive-up space rides with the sailing it describes. A row already struck
  // as cancelled says that once, in the pill; a boat that has left cannot be
  // boarded, and the feed keeps publishing its count for a few minutes after
  // departure (capacityFor's now-5min window).
  if (!board && capacity && !cancelled && !past) {
    meta.push(<DriveUpChip key="driveup" sailing={capacity} />);
  }
  if (cancelNote) {
    meta.push(
      <span key="cancelNote" className={styles.reason}>
        {cancelNote}
      </span>,
    );
  }
  const loading = routePassengerOnly ? LOADING_NOTE[1] : LOADING_NOTE[sailing.loading_rule ?? 3];
  if (loading) meta.push(<span key="loading">{loading}</span>);
  if (sailing.added) meta.push(<span key="added">Added sailing</span>);
  if (sailing.after_midnight) meta.push(<span key="am">Late night</span>);
  for (const [i, note] of sailing.notes.entries()) meta.push(<span key={`n${i}`}>{note}</span>);

  if (onBoard) {
    return (
      <SailingBoardRow sailing={sailing} options={board} arrival={arriveMs}
        capacity={(routePassengerOnly || sailing.loading_rule === 1) && !capacity?.cancelled ? null : capacity}
        status={signal.state} live={signal.live} notes={meta} />
    );
  }

  const rowClass = [
    styles.row,
    past ? styles.rowPast : "",
    cancelled ? styles.rowCancelled : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <li className={rowClass} data-state={cancelled ? "cancelled" : signal.state}>
      <span className={styles.time}>{soundTimeShort(sailing.depart_ms)}</span>
      <span className={styles.vesselCell}>
        <Link className={styles.vessel} href={`/?vessel=${sailing.vessel_id}`}>
          {signal.live && <span className={styles.liveDot} aria-hidden />}
          {sailing.vessel}
        </Link>
      </span>
      {cancelled ? (
        <span className={`${styles.pill} ${styles.pillMuted}`}>Cancelled</span>
      ) : (
        <SignalPill signal={signal} />
      )}
      {meta.length > 0 && <span className={styles.rowMeta}>{meta}</span>}
    </li>
  );
}
