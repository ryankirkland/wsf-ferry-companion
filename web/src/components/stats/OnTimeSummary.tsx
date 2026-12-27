import { bestBlock, formatPct, formatSampleSize, onTimeBand } from "@/lib/stats/reliability";
import type { StatBlock } from "@/lib/stats/types";
import styles from "./stats.module.css";

export function OnTimeSummary({
  totals,
  label,
  minutes,
}: {
  totals: { primary: StatBlock; all_time: StatBlock };
  label: string;
  minutes: number;
}) {
  const { block, window } = bestBlock(totals);
  if (!block.n || block.ontime_pct == null) {
    return <span>On-time data unavailable</span>;
  }

  return (
    <span className={styles.headline}>
      <span className={styles.result}>
        <strong className={styles[onTimeBand(block.ontime_pct)]} data-testid="reliability-headline">
          {formatPct(block.ontime_pct)}
        </strong>{" "}
        left on time
      </span>
      <span>
        {formatSampleSize(block.n)} · {window === "primary" ? label : "all time"}
      </span>
      <span>On time means leaving within {minutes} minutes of schedule.</span>
      {window === "all_time" && <span>No departures recorded in the {label}.</span>}
    </span>
  );
}
