import { PAIRS } from "@/lib/trip/pairs";
import { publicPage } from "@/lib/site-metadata";
import { PairPicker } from "@/components/trip/PairPicker";
import styles from "@/components/trip/trip.module.css";

export const metadata = publicPage(
  "/trip/",
  "WSF ferry schedules and fares | Sound Ferries",
  "Choose a departure terminal to see the next ferry, live status, vehicle space and fares.",
);

export default function TripIndexPage() {
  const routes = Object.entries(PAIRS);
  return (
    <main className={styles.page}>
      <div className={styles.column}>
        <h1 className={`display ${styles.pairTitle}`}>Where are you sailing?</h1>
        <PairPicker />
        <noscript>
          <nav aria-label="Ferry schedules">
            {routes.map(([slug, pair]) => (
              <p key={slug}><a href={`/trip/${slug}/`}>{pair.depName} → {pair.arrName}</a></p>
            ))}
          </nav>
        </noscript>
      </div>
    </main>
  );
}
