import { publicPage } from "@/lib/site-metadata";
import Link from "next/link";
import { StatsOverview } from "@/components/stats/StatsOverview";
import overview from "@/components/stats/overview.module.css";
import styles from "@/components/trip/trip.module.css";

export const metadata = publicPage(
  "/stats/",
  "Washington State Ferries on-time records | Sound Ferries",
  "Compare departure reliability by route, time of day and vessel using ferry history since 2002.",
);

export default function StatsPage() {
  return (
    <main className={overview.page}>
      <div className={overview.column}>
        <div className={styles.masthead}>
          <Link href="/" className={styles.swap}>
            ← Back to map
          </Link>
          <Link href="/trip" className={styles.swap}>
            Sailing schedule
          </Link>
        </div>

        <h1 className={`display ${overview.title}`}>The on-time record</h1>
        <p className={overview.subtitle}>
          Every departure Washington State Ferries has reported since 2002, and what it says about
          how often the boats leave when they say they will.
        </p>

        <StatsOverview />
      </div>
    </main>
  );
}
