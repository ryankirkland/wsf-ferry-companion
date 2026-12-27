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
  scene: ReactNode;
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
export function SailingBoardRow({ sailing, options, arrival, capacity, status, live, notes }: {
  sailing: Sailing;
  options: BoardOptions;
  arrival: number | null;
  capacity: CapacitySailing | null;
  status: string;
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
    <li className={ticket ? board.ticket : board.later} data-state={status}
      data-testid={ticket ? "answer-line" : "board-row"}>
      {ticket && options.scene}
      <div className={board.body}>
        <div className={board.times}>
          <div>
            <span className={board.label}>{ticket ? label : "Departs"}</span>
            <strong>{soundTimeShort(sailing.depart_ms)}</strong>
            <Link className={board.vessel} href={`/?vessel=${sailing.vessel_id}`}>
              {live && <span className={styles.liveDot} aria-hidden />}{sailing.vessel || "Unassigned"}
            </Link>
          </div>
          <div>
            <span className={board.label}>Est. arrival</span>
            <strong>{arrival === null ? "Unknown" : soundTimeShort(arrival)}</strong>
            {tomorrow && <span className={board.caption}>Next day</span>}
          </div>
          {!ticket && (space || options.hasCounts) && (
            <div className={board.space}>
              {space && !capacity?.cancelled && <span className={board.label}>Drive-up</span>}
              {space}
              {stamp}
            </div>
          )}
        </div>
        {notes.length > 0 && <div className={board.notes}>{notes}</div>}
        {ticket && space && <div className={board.foot}>{space}{stamp}</div>}
        {showFares && (
          <button className={board.fares} aria-haspopup="dialog" onClick={options.onFares}>
            <span>{walking ? "Passenger fares" : "Fares"}</span>
            <span className={board.caption}>{options.fareHint && `${options.fareHint} one-way`}</span>
            <span aria-hidden>›</span>
          </button>
        )}
      </div>
    </li>
  );
}
