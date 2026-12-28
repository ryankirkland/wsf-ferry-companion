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
  return publicPage(
    `/trip/${pair}/`,
    `${entry.depName} to ${entry.arrName} ferry schedule and fares | Sound Ferries`,
    entry.fast ? `Compare departures, fares and service notices for ${entry.depName} to ${entry.arrName} including Kitsap Fast Ferries.` : `Check Washington State Ferries departures from ${entry.depName} to ${entry.arrName}, current service alerts, vehicle space and fares.`,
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
  return (
    <main className={styles.page} data-fast-ferry-only={entry.fastOnly || undefined}>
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
          {entry.fast && <a href="https://www.kitsaptransit.com/service/fast-ferry"> Kitsap schedules</a>}
        </noscript>
        {/* Keep the heading in the static export and in reading order once the trip hydrates. */}
        <Suspense fallback={heading}>
          <TripView slug={pair} heading={heading} />
        </Suspense>
        {!entry.fastOnly && <PublishedSchedule route={entry} mixed={!!entry.fast} />}
        <p className={styles.footNote}>
          {entry.fast ? <>All times are Pacific time. Fast Ferries use Seattle’s Pier 50.
            {" "}Arrive at least 10 minutes early and be aboard 2 minutes before departure.{" "}
            {entry.dep === 20 || entry.arr === 20
              ? <>Southworth times can change when WSF switches to two boats. <a href="https://www.kitsaptransit.com/service/fast-ferry/southworth-fast-ferry">Check the Southworth schedule</a>.</>
              : <>Check <a href="https://www.kitsaptransit.com/service/fast-ferry">Kitsap Transit</a> for changes.</>}</> : <>
          Washington State Ferries departures from {entry.depName} to {entry.arrName} use
          Pacific time. Live positions update every few seconds. Schedule changes can take a few minutes to appear. Check <Link href="/alerts">service alerts</Link> before leaving.</>}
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
