"use client";

import Link from "next/link";
import { OnTimeSummary } from "./OnTimeSummary";
import type { PairStats, SlotStat, StatBlock } from "@/lib/stats/types";
import {
  bestBlock,
  formatDelay,
  formatPct,
  formatSampleSize,
  formatSlotTime,
  hasAnyStats,
  onTimeBand,
  rotateToSlot,
  slotCaveat,
} from "@/lib/stats/reliability";
import styles from "./stats.module.css";

const SEASON_ORDER = ["winter", "spring", "summer", "fall"];

export function Reliability({
  stats,
  yourSlot,
  settled, operator,
}: {
  stats: PairStats | null;
  /** "HH:MM" of the sailing the rider is looking at, when there is one. */
  yourSlot: string | null;
  settled: boolean;
  operator?: string;
}) {
  if (!settled && !stats) return null;
  if (!stats || !hasAnyStats(stats)) {
    return (
      <p className={styles.absent} data-testid="reliability-empty">
        No departure history available for this {operator && `${operator} `}route.
      </p>
    );
  }

  const { block } = bestBlock(stats.overall);
  const ranked = rotateToSlot(stats.slots, yourSlot);
  const seasons = [...stats.seasons].sort(
    (a, b) => SEASON_ORDER.indexOf(a.season) - SEASON_ORDER.indexOf(b.season),
  );

  return (
    <details className={styles.reliability} data-testid="reliability">
      <summary className={styles.summary}>
        {operator && <strong>{operator}</strong>}
        <OnTimeSummary
          totals={stats.overall}
          label={stats.window.label}
          minutes={stats.ontime_definition_min}
        />
      </summary>
      <p className={styles.lede}>
        <Delays block={block} />
      </p>
      {ranked.length > 0 && (
        <>
          <h3 className={styles.sectionTitle}>By departure · {stats.window.label}</h3>
          {ranked.some((s) => s.basis === "hour") && (
            <p className={styles.caveat} data-testid="hour-legend">
              <span className={styles.slotHourMark}>hour</span> uses the surrounding hour for
              times with fewer than {stats.min_slot_sample} departures.
            </p>
          )}
          <div className={styles.slots} data-testid="slot-list">
            {ranked.map((slot) => (
              <SlotRow
                key={slot.hhmm}
                slot={slot}
                highlight={slot.hhmm === yourSlot}
                windowLabel={stats.window.label}
              />
            ))}
          </div>
        </>
      )}

      {seasons.length > 0 && (
        <>
          <h3 className={styles.sectionTitle}>By season · all years</h3>
          <div className={styles.seasons} data-testid="seasons">
            {seasons.map((s) => (
              <div key={s.season} className={styles.season}>
                <div className={styles.seasonName}>{s.season}</div>
                <div className={`${styles.seasonPct} ${styles[onTimeBand(s.ontime_pct)]}`}>
                  {formatPct(s.ontime_pct)}
                </div>
                <div className={styles.sample}>{formatSampleSize(s.n)}</div>
              </div>
            ))}
          </div>
        </>
      )}
      <p className={styles.foot}>
        Departure history through {stats.data_through}
        {stats.overall.primary.n > 0 && ` · ${formatSampleSize(stats.overall.all_time.n)} all time`}
      </p>
      <Cancellations doc={stats} />
      <Link href="/stats/" prefetch={false} className={styles.overview}>
        Compare on-time records across routes
      </Link>
    </details>
  );
}

function Delays({ block }: { block: StatBlock }) {
  return (
    <>
      {block.p50 == null ? "Median delay unavailable" : block.p50 < 1
        ? "Median delay under 1 min"
        : `Median delay ${formatDelay(block.p50)}`}
      {block.p90 != null && block.p90 >= 1 && ` · 1 in 10 at least ${formatDelay(block.p90)} late`}
    </>
  );
}

function SlotRow({ slot, highlight, windowLabel }: {
  slot: SlotStat;
  highlight: boolean;
  windowLabel: string;
}) {
  const caveat = highlight ? slotCaveat(slot, windowLabel) : null;
  const pct = slot.primary.ontime_pct;
  const band = onTimeBand(pct);
  return (
    <div
      className={`${styles.slotRow} ${highlight ? styles.slotRowHighlight : ""}`}
      data-testid="slot-row"
      data-basis={slot.basis}
    >
      <span className={styles.slotTime}>
        {highlight ? (
          <span data-testid="your-sailing">
            <span className={styles.sample}>Your sailing</span>
            {formatSlotTime(slot.hhmm)}
          </span>
        ) : formatSlotTime(slot.hhmm)}
        <span className={styles.sample}>{formatSampleSize(slot.primary.n)}</span>
      </span>
      <span className={`${styles.slotBar} ${styles[band]}`}>
        <span className={styles.slotBarFill} style={{ width: `${pct ?? 0}%` }} />
      </span>
      <span className={`${styles.slotPct} ${styles[band]}`}>
        {formatPct(pct)}
        {slot.basis === "hour" && (
          <span className={styles.slotHourMark}>hour</span>
        )}
      </span>
      {highlight && (
        <div className={styles.rowNote}>
          <Delays block={slot.primary} />
          {caveat && <p className={styles.caveat}>{caveat}</p>}
        </div>
      )}
    </div>
  );
}

function Cancellations({ doc }: { doc: PairStats }) {
  const c = doc.cancellations;
  // A rate over one or two days is noise; the count is still worth stating.
  const days = c.days ?? 0;
  if (!c.window || !c.scheduled) {
    return (
      <p className={styles.foot}>
        No cancellation data for this route since tracking began on {c.tracking_since}.
      </p>
    );
  }
  return (
    <p className={styles.foot} data-testid="cancellations">
      Tracking began {c.tracking_since}. Over {days} tracked day{days === 1 ? "" : "s"},{" "}
      <strong>{c.not_sailed} of {c.scheduled}</strong> scheduled sailings did not depart
      {days < 7 ? " (too early for a meaningful rate)" : ` (${formatPct(c.rate_pct)})`}.
      Early removals from the schedule are missed, so this is a floor.
    </p>
  );
}
