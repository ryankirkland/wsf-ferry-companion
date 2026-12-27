import Link from "next/link";
import { StructuredData } from "./StructuredData";
import LiveMap from "./LiveMap";
import { origin, publicPage } from "@/lib/site-metadata";

const home = publicPage(
  "/",
  "Washington State Ferries live map and schedules | Sound Ferries",
  "Track ferries on Puget Sound, check departure times and fares, and get service alerts. An independent guide for Washington State Ferries riders.",
);

export const metadata = {
  ...home,
  verification: { other: { "msvalidate.01": "803AE8188B90C27C6C7A970EB8CE67AD" } },
};

export default function Home() {
  return (
    <>
      <StructuredData data={{
        "@type": "WebSite",
        name: "Sound Ferries",
        url: origin + "/",
        description: metadata.description,
        inLanguage: "en-US",
      }} />
      <noscript>
        Sound Ferries is an independent Washington State Ferries guide. The live map
        requires JavaScript. Browse <Link href="/trip/">ferry schedules and fares</Link>
        {" "}or check <a href="https://wsdot.com/ferries/schedule/">official WSF schedules</a>.
      </noscript>
      <LiveMap />
    </>
  );
}
