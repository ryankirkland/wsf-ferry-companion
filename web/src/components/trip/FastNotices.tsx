import type { useFastFerry } from "@/hooks/use-fast-ferry";
import styles from "./trip.module.css";

export function FastNotices({ day }: { day: ReturnType<typeof useFastFerry> }) {
  if (!day) return null;
  if (day.loading) return <p className={styles.rangeNote}>Checking Fast Ferry service…</p>;
  if (day.known && day.fresh && !day.notices.length && !day.alternate && !day.updatesMissing) return null;
  return (
    <div className={styles.fastNotices}>
      <strong>Kitsap Transit (beta)</strong>
      {!day.known && <p>Fast Ferry schedule unavailable for this date.</p>}
      {!day.fresh && <p>Fast Ferry alerts unavailable. <a href={day.source}>Confirm service with Kitsap Transit ↗</a></p>}
      {day.updatesMissing && <p>Individual sailing updates unavailable. <a href={day.source}>Check Kitsap Transit ↗</a></p>}
      {day.alternate && <p>When WSF runs two boats at Southworth, check Kitsap Transit’s <a href={day.alternate}>alternate timetable ↗</a>.</p>}
      {day.uncertain && <p>Service is suspended. Kitsap Transit has not confirmed a restart time. <a href={day.source}>Check for updates ↗</a></p>}
      {day.notices.map((n, i) => (
        <details key={i}><summary>{n.title}</summary>{n.body && <p>{n.body}</p>}
          <a href={day.source}>Check Kitsap Transit ↗</a>
        </details>
      ))}
    </div>
  );
}
