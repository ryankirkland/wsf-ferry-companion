import { PAIRS } from "@/lib/trip/pairs";
import { publicPage } from "@/lib/site-metadata";
import Link from "next/link";
import { PairPicker } from "@/components/trip/PairPicker";
import styles from "@/components/trip/trip.module.css";

export const metadata = publicPage(
  "/trip/",
  "Washington State Ferries schedules and fares | Sound Ferries",
  "Choose a departure terminal to see the next ferry, live status, vehicle space and fares.",
);

export default function TripIndexPage() {
  const routes = Object.entries(PAIRS);
  const terminals = [...new Set(routes.map(([, pair]) => pair.depName))].sort();
  return (
    <main className={styles.page}>
      <div className={styles.column}>
        <div className={styles.masthead}>
          <Link href="/" className={styles.swap}>
            ← Back to map
          </Link>
        </div>
        <h1 className={`display ${styles.pairTitle}`}>Where are you sailing?</h1>
        <PairPicker />
        <nav className={styles.directory} aria-labelledby="browse">
          <h2 id="browse">Browse by departure terminal</h2>
          {terminals.map((terminal) => (
            <div key={terminal}>
              <h3>{terminal}</h3>
              {routes.filter(([, pair]) => pair.depName === terminal).map(([slug, pair]) => (
                <Link key={slug} prefetch={false} href={`/trip/${slug}`}
                  aria-label={`${terminal} to ${pair.arrName} ferry schedule`}>
                  → {pair.arrName}
                </Link>
              ))}
            </div>
          ))}
        </nav>
        <p className={styles.footNote}>
          Every published crossing on the Washington State Ferries system - live vessel status,
          the next two weeks of departures, and current fares. Set up{" "}
          <Link href="/alerts">ferry alerts</Link> for your run to hear about cancellations the
          moment WSF publishes them.
        </p>
      </div>
    </main>
  );
}
