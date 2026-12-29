import { KitsapOnly } from "@/hooks/use-kitsap";
import { ROUTES as PAIRS } from "@/lib/trip/routes";
import { publicPage } from "@/lib/site-metadata";
import Link from "next/link";
import { PairPicker } from "@/components/trip/PairPicker";
import styles from "@/components/trip/trip.module.css";

export const metadata = publicPage(
  "/trip/",
  "WSF ferry schedules and fares | Sound Ferries",
  "Choose a departure terminal to see the next ferry, live status, vehicle space and fares.",
);

export default function TripIndexPage() {
  const routes = Object.entries(PAIRS).filter(([, pair]) => !pair.fastOnly);
  const terminals = [...new Set(routes.map(([, pair]) => pair.depName))].sort();
  return (
    <main className={styles.page}>
      <div className={styles.column}>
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
                  → {pair.arrName}{pair.fastOnly && " · Fast Ferry"}
                </Link>
              ))}
            </div>
          ))}
          <KitsapOnly>
            <h3>Kitsap Fast Ferries (beta)</h3>
            {Object.entries(PAIRS).filter(([, pair]) => pair.fast).map(([slug,pair]) =>
              <Link key={slug} prefetch={false} href={"/trip/" + slug + "/?mode=walk"}>
                {pair.depName} → {pair.arrName}
              </Link>)}
          </KitsapOnly>
        </nav>
        <p className={styles.footNote}>
          Washington State Ferries. Compare
          the next two weeks of departures, and current fares. Set up{" "}
          <Link href="/alerts">ferry alerts</Link> for your run to hear about cancellations the
          moment WSF publishes them.
        </p>
      </div>
    </main>
  );
}
