import { KitsapOnly } from "@/hooks/use-kitsap";
import { StructuredData } from "@/app/StructuredData";
import { origin, publicPage } from "@/lib/site-metadata";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PublishedSchedule } from "@/components/trip/PublishedSchedule";
import { TripView } from "@/components/trip/TripView";
import { ROUTES as PAIRS } from "@/lib/trip/routes";
import styles from "@/components/trip/trip.module.css";

// All 42 pairs pre-rendered at build; anything else is a real 404 via the
// static export's not-found page (dynamicParams=false).
export const dynamicParams = false;

export function generateStaticParams() {
  return Object.keys(PAIRS).map((pair) => ({ pair }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ pair: string }>;
}): Promise<Metadata> {
  const { pair } = await params;
  const entry = PAIRS[pair];
  if (!entry) return {};
  if (entry.fastOnly) return { title: "Schedules", robots: { index: false, follow: false } };
  return publicPage(
    `/trip/${pair}/`,
    `${entry.depName} to ${entry.arrName} ferry schedule and fares | Sound Ferries`,
    `Check Washington State Ferries departures from ${entry.depName} to ${entry.arrName}, current service alerts, vehicle space and fares.`,
  );
}

export default async function TripPairPage({ params }: { params: Promise<{ pair: string }> }) {
  const { pair } = await params;
  const entry = PAIRS[pair];
  if (!entry) notFound();
  const heading = (
    <h1 className={`display ${styles.pairTitle}`}>
      <Link href="/trip" title="Change route">
        <span>{entry.depName} <span className={styles.pairArrow}>→</span> {entry.arrName}</span>
        <span aria-hidden>⌄</span>
      </Link>
    </h1>
  );
  if (entry.fastOnly) return (
    <KitsapOnly page>
      <main className={styles.page}><div className={`${styles.column} ${styles.sailingBoard}`}>
        <Suspense fallback={heading}><TripView slug={pair} heading={heading} /></Suspense>
      </div></main>
    </KitsapOnly>
  );
  return (
    <main className={styles.page}>
      <StructuredData data={{
        "@type": "BreadcrumbList",
        itemListElement: [
          { name: "Sound Ferries", item: origin + "/" },
          { name: "Ferry schedules", item: origin + "/trip/" },
          { name: `${entry.depName} to ${entry.arrName}`, item: `${origin}/trip/${pair}/` },
        ].map((item, index) => ({ "@type": "ListItem", position: index + 1, ...item })),
      }} />
      <div className={`${styles.column} ${styles.sailingBoard}`}>
        <noscript>
          Check the ferry schedule from {entry.depName} to {entry.arrName}.
          Live departures require JavaScript. {!entry.fastOnly && <a href="https://wsdot.com/ferries/schedule/">Open WSF schedules</a>}
        </noscript>
        {/* Keep the heading in the static export and in reading order once the trip hydrates. */}
        <Suspense fallback={heading}>
          <TripView slug={pair} heading={heading} />
        </Suspense>
        {!entry.fastOnly && <PublishedSchedule route={entry} mixed={!!entry.fast} />}
        <p className={styles.footNote}>
          Sound Ferries is an independent guide. Washington State Ferries departures from {entry.depName} to {entry.arrName} use
          Pacific time. Live positions update every few seconds. Schedule changes can take a few minutes to appear. Check <Link href="/alerts">service alerts</Link> before leaving.
          {entry.mate && (
            <> Returning? <Link href={`/trip/${entry.mate}/`} prefetch={false}>
              See the {entry.arrName} to {entry.depName} schedule
            </Link>.</>
          )}
        </p>
      </div>
    </main>
  );
}
