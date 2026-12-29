import Link from "next/link";
import type { ReactNode } from "react";
import { soundDate, soundTimeShort } from "@/lib/time/sound-time";
import type { CapacitySailing } from "@/lib/stats/types";
import type { Sailing } from "@/lib/trip/types";
import { DriveUpChip, hasDriveUpCount } from "./DriveUp";
import type { RiderMode } from "./RiderMode";
import board from "./board.module.css";
import styles from "./trip.module.css";

export interface BoardOptions {
  featured?: Sailing;
  mixed?: boolean;
  fromSeattle?: boolean;
  mode: RiderMode;
  incomplete: boolean;
  stamp: string | null;
  stale: boolean;
  hasCounts: boolean;
  firstCount?: number;
  today: boolean;
  fareHint?: string | null;
  onFares?: React.MouseEventHandler<HTMLButtonElement>;
}

// Arrival is schedule time plus crossing duration. It is not a live ETA.
export function SailingBoardRow({ sailing, options, arrival, capacity, status, ticketStatus, live, notes }: {
  sailing: Sailing;
  options: BoardOptions;
  arrival: number | null;
  capacity: CapacitySailing | null;
  status: string;
  ticketStatus?: string;
  live: boolean;
  notes: ReactNode[];
}) {
  const ticket = sailing === options.featured;
  const label = options.incomplete ? "Next known boat" : options.today ? "Next boat" : "First sailing";
  const walking = options.mode === "walk";
  const space = capacity && (capacity.cancelled || (!walking && hasDriveUpCount(capacity)))
    ? <DriveUpChip sailing={capacity} compact={!ticket} /> : null;
  const showFares = ticket && options.onFares;
  const tomorrow = arrival !== null && soundDate(new Date(arrival)) !== soundDate(new Date(sailing.depart_ms));
  const stamp = space && (options.stale || !options.stamp || capacity?.cancelled || sailing.depart_ms === options.firstCount) && (
    <span className={options.stale || !options.stamp ? styles.driveUpStale : board.caption}>
      {options.stamp ? (options.stale ? "Stale · " : "As of ") : "Update time unknown"}{options.stamp}
    </span>
  );
  return (
    <li className={ticket ? board.ticket : board.later} data-operator={sailing.fast ? "kt" : "wsf"} data-state={status} data-warning={sailing.fast?.warning || undefined}
      data-testid={ticket ? "answer-line" : "board-row"}>
      <div className={board.body}>
        <div data-guide={ticket ? "times" : undefined} className={board.times}>
          <div>
            <span className={board.label}>{sailing.fast?.warning ?? (ticket ? label : "Departs")}</span>
            <strong data-guide={ticket ? "departure" : undefined}>{soundTimeShort(sailing.depart_ms)}</strong>
            {options.mixed && options.fromSeattle && !sailing.fast && <div className={board.caption}>Colman Dock</div>}
            {sailing.fast ? <span className={board.caption}>{sailing.fast.from}</span> :
            <Link className={board.vessel} href={`/?vessel=${sailing.vessel_id}`}>
              {live && <span className={styles.liveDot} aria-hidden />}{options.mixed && "WSF · "}{sailing.vessel || "Unassigned"}
            </Link>}
          </div>
          <div>
            <span className={board.label}>{sailing.fast ? "Scheduled arrival" : "Est. arrival"}</span>
            <strong>{arrival === null ? "Unknown" : soundTimeShort(arrival)}</strong>
            {sailing.fast && <span className={board.caption}>{sailing.fast.to}</span>}
            {options.mixed && !options.fromSeattle && !sailing.fast && <span className={board.caption}>Seattle · Colman Dock</span>}
            {tomorrow && <div className={board.caption}>Next day</div>}
          </div>
          {!ticket && (space || options.hasCounts) && (
            <div className={board.space}>
              {space && !capacity?.cancelled && <span className={board.label}>Drive-up</span>}
              {space}
              {stamp}
            </div>
          )}
          {ticketStatus && <span className={board.countdown} data-testid="departure-status">{ticketStatus}</span>}
        </div>
        {sailing.fast && <div className={board.fast}>
          <strong>Kitsap Fast Ferry (beta)</strong>
          {sailing.fast.fare && <span>{sailing.fast.fare} full fare</span>}
        </div>}
        {notes.length > 0 && <div className={board.notes}>{notes}</div>}
        {ticket && space && <div data-guide={capacity?.cancelled ? undefined : "space"} className={board.foot}>{space}{stamp}</div>}
        {showFares && (
          <button data-guide="fares" className={board.fares} aria-haspopup="dialog" onClick={options.onFares}>
            <span>{options.mixed ? "WSF fares" : walking ? "Passenger fares" : "Fares"}</span>
            <span className={board.caption}>{options.fareHint && `${options.fareHint} one-way`}</span>
            <span aria-hidden>›</span>
          </button>
        )}
      </div>
    </li>
  );
}
