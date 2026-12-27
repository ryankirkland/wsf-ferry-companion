"use client";

import { OnTimeSummary } from "./OnTimeSummary";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { makeStatsFetchers } from "@/lib/data/stats-data";
import type { PairSuperlative, StatsSummary } from "@/lib/stats/types";
import {
  formatDelay,
  formatPct,
  formatSampleSize,
  onTimeBand,
} from "@/lib/stats/reliability";
import styles from "./stats.module.css";
import overview from "./overview.module.css";

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

export function StatsOverview() {
  const fetchers = useMemo(() => makeStatsFetchers(), []);
  const [doc, setDoc] = useState<StatsSummary | null>(null);
  const [settled, setSettled] = useState(false);

  useEffect(() => {
    let alive = true;
    const timer = window.setTimeout(() => {
      void fetchers.summary().then((d) => {
        if (!alive) return;
        if (d) setDoc(d);
        setSettled(true);
      });
    }, 0);
    return () => {
      alive = false;
      window.clearTimeout(timer);
    };
  }, [fetchers]);

  if (!settled) {
    return <p className={styles.lede}>Loading departures…</p>;
  }
  if (!doc) {
    return (
      <p className={styles.absent}>
        Departure statistics are unavailable right now.
      </p>
    );
  }

  const { most_punctual_pair: best, toughest_pair: worst } = doc.superlatives;
  const vessels = doc.vessels
    .filter((v) => v.primary.n >= 200 && v.primary.ontime_pct !== null)
    .sort((a, b) => (b.primary.ontime_pct ?? 0) - (a.primary.ontime_pct ?? 0));

  return (
    <>
      <div className={overview.hero}>
        <OnTimeSummary
          totals={doc.system}
          label={doc.window.label}
          minutes={doc.ontime_definition_min}
        />
        <p className={styles.foot}>
          {doc.system.primary.p50 != null && (
            <>Median delay {doc.system.primary.p50 < 1 ? "under 1 min" : formatDelay(doc.system.primary.p50)} · </>
          )}
          Through {doc.data_through}
          {doc.coverage.thin_days.length > 0 && " · Possible gaps (see methodology)"}
        </p>
      </div>

      <section className={overview.routes}>
        <div className={overview.routeHead}>
          <h2 className={styles.sectionTitle}>Routes · {doc.window.label}</h2>
          <Link href="/trip" className={overview.link}>Find your route →</Link>
        </div>
        <div className={overview.cards}>
          {best && <RouteCard title="Highest on-time rate" pair={best} />}
          {worst && (worst.dep !== best?.dep || worst.arr !== best?.arr) && (
            <RouteCard title="Lowest on-time rate" pair={worst} />
          )}
        </div>
      </section>

      <div className={overview.breakdowns}>
        <details>
          <summary className={styles.summary}>On time by year</summary>
          <YearHistory doc={doc} />
        </details>
        <details>
          <summary className={styles.summary}>Seasonal trends by month</summary>
          <p className={styles.lede}>All departures from {doc.coverage.since} to {doc.data_through}</p>
          <div className={overview.monthGrid} data-testid="month-grid">
            {doc.by_month.map((m) => (
              <div key={m.month} className={styles.season}>
                <div className={styles.seasonName}>{MONTHS[m.month - 1]?.slice(0, 3)}</div>
                <div className={`${styles.seasonPct} ${styles[onTimeBand(m.ontime_pct)]}`}>
                  {formatPct(m.ontime_pct)}
                </div>
                <span className={styles.sample}>{m.n.toLocaleString()} trips</span>
              </div>
            ))}
          </div>
        </details>
        {vessels.length > 0 && (
          <details>
            <summary className={styles.summary}>Vessel performance</summary>
            <p className={styles.lede}>
              At least 200 sailings in the {doc.window.label}. Route assignments affect each boat’s record.
            </p>
            <div className={styles.slots} data-testid="vessel-list">
              {vessels.map((v) => (
                <div key={v.vessel_name} className={styles.slotRow}>
                  <span className={styles.slotTime}>
                    {v.vessel_name}
                    <span className={styles.sample}>{formatSampleSize(v.primary.n)}</span>
                  </span>
                  <span className={`${styles.slotBar} ${styles[onTimeBand(v.primary.ontime_pct)]}`}>
                    <span className={styles.slotBarFill} style={{ width: `${v.primary.ontime_pct ?? 0}%` }} />
                  </span>
                  <span className={`${styles.slotPct} ${styles[onTimeBand(v.primary.ontime_pct)]}`}>
                    {formatPct(v.primary.ontime_pct)}
                  </span>
                </div>
              ))}
            </div>
          </details>
        )}
        <details>
          <summary className={styles.summary}>Methodology and coverage</summary>
          <p className={styles.lede}>
            Only reported departures count. Route rankings require 100 sailings from{" "}
            {doc.window.from} to {doc.window.to}.
          </p>
          <p className={styles.lede}>
            {doc.coverage.thin_days.length > 0
              ? `Reports fell below half the recent median on ${doc.coverage.thin_days.map((d) => d.service_date).join(", ")}.`
              : "No recent days fell below half the median departure count."}
          </p>
          <p className={styles.lede}>
            Cancellation tracking began {doc.cancellations.tracking_since}. {doc.cancellations.note}
          </p>
          <p className={styles.foot}>Updated {doc.generated_at.slice(0, 10)}</p>
        </details>
      </div>
    </>
  );
}

function YearHistory({ doc }: { doc: StatsSummary }) {
  const years = doc.by_year.filter((y) => y.ontime_pct !== null);
  const baseline = years.some((y) => (y.ontime_pct ?? 0) <= 50) ? 0 : 50;
  return (
    <>
      {doc.system.primary.n > 0 && (
        <p className={styles.lede}>
          {formatPct(doc.system.all_time.ontime_pct)} on time across{" "}
          {formatSampleSize(doc.system.all_time.n)} since {doc.coverage.since}.
        </p>
      )}
      <p className={styles.lede}>
        Each bar shows one year’s on-time share. The scale starts at {baseline}% and ends at 100%.
      </p>
      <div className={overview.yearChart} data-testid="year-chart" aria-hidden="true">
        {years.map((y) => (
          <div key={y.year} className={overview.yearCol} title={`${y.year}: ${formatPct(y.ontime_pct)} of ${formatSampleSize(y.n)}`}>
            <div className={overview.yearBarTrack}>
              <div
                className={`${overview.yearBar} ${styles[onTimeBand(y.ontime_pct)]}`}
                style={{ height: `${(((y.ontime_pct ?? 0) - baseline) / (100 - baseline)) * 100}%` }}
              />
            </div>
            <div className={overview.yearLabel}>
              {y.year % 5 === 0 ? `'${String(y.year).slice(2)}` : "\u00a0"}
            </div>
          </div>
        ))}
      </div>
      <details className={overview.values}>
        <summary className={styles.summary}>Yearly figures</summary>
        <table>
          <thead><tr><th>Year</th><th>On time</th><th>Sailings</th></tr></thead>
          <tbody>
            {years.map((y) => (
              <tr key={y.year}>
                <th scope="row">{y.year}</th>
                <td>{formatPct(y.ontime_pct)}</td>
                <td>{y.n.toLocaleString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </>
  );
}

function RouteCard({
  title,
  pair,
}: {
  title: string;
  pair: PairSuperlative;
}) {
  const body = (
    <>
      <span>
        <span className={styles.seasonName}>{title}</span>
        <span className={overview.cardName}>{pair.name}{pair.slug && " →"}</span>
        <span className={styles.sample}>{formatSampleSize(pair.n)}</span>
      </span>
      <span className={`${overview.cardPct} ${styles[onTimeBand(pair.ontime_pct)]}`}>
        {formatPct(pair.ontime_pct)}
      </span>
    </>
  );
  return pair.slug ? (
    <Link href={`/trip/${pair.slug}`} className={overview.card}>
      {body}
    </Link>
  ) : (
    <div className={overview.card}>{body}</div>
  );
}
