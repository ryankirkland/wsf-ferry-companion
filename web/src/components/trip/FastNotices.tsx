import type { useFastFerry } from "@/hooks/use-fast-ferry";
import styles from "./trip.module.css";

export function FastNotices({ day }: { day: ReturnType<typeof useFastFerry> }) {
  if (!day) return null;
  if (day.loading) return <p className={styles.rangeNote}>Checking Fast Ferry service…</p>;
  return (
    <div className={styles.fastNotices}>
      {!day.known ? <p>Fast Ferry schedule unavailable for this date.</p>
        : !day.items.length && <p>No Fast Ferry sailings scheduled this day.</p>}
      {!day.fresh && <p>Fast Ferry alerts unavailable. Confirm service before leaving.</p>}
      {day.notices.map((n, i) => (
        <details key={i}><summary>{n.title}</summary>{n.body && <p>{n.body}</p>}
          <a href="https://www.kitsaptransit.com/service/fast-ferry">Check Kitsap Transit ↗</a>
        </details>
      ))}
    </div>
  );
}
