import { publicPage } from "@/lib/site-metadata";
import { StatsOverview } from "@/components/stats/StatsOverview";
import overview from "@/components/stats/overview.module.css";

export const metadata = publicPage(
  "/stats/",
  "Washington State Ferries on-time records | Sound Ferries",
  "Compare departure reliability by route, time of day and vessel using ferry history since 2002.",
);

export default function StatsPage() {
  return (
    <main className={overview.page}>
      <div className={overview.column}>
        <h1 className={`display ${overview.title}`}>The on-time record</h1>
        <StatsOverview />
      </div>
    </main>
  );
}
