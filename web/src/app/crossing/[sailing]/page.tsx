import { KitsapOnly } from "@/hooks/use-kitsap";
import { notFound } from "next/navigation";
import { publicPage } from "@/lib/site-metadata";
import { regionalLegs } from "@/lib/data/scenic";
import { readChart } from "../readChart";
import { Stage } from "../Stage";

import tracks from "../fastTracks.json";
import type { Point } from "../course";
import { passengerRoutes } from "../passengerRoutes";
const legs = [
  ...regionalLegs,
  ...passengerRoutes.map((r) => ({
    ...r,
    depName: r.name,
    arrName: "Seattle Pier 50 Fast Ferry",
  })),
];
export const dynamicParams = false;
export function generateStaticParams() {
  return legs.map((leg) => ({ sailing: leg.slug }));
}
type Props = { params: Promise<{ sailing: string }> };
async function resolve({ params }: Props) {
  const { sailing } = await params;
  return legs.find((l) => l.slug === sailing) ?? notFound();
}
export async function generateMetadata(props: Props) {
  const leg = await resolve(props);
  if ("fast" in leg) return { title: "Crossing", robots: { index: false, follow: false } };
  return publicPage(
    leg.path,
    leg.depName + " to " + leg.arrName + " in 3D | Sound Ferries",
    "Follow a reported ferry between " +
      leg.depName +
      " and " +
      leg.arrName +
      " or explore a simulated crossing.",
  );
}
export default async function Page(props: Props) {
  const leg = await resolve(props);
  if ("fast" in leg)
    return (
      <KitsapOnly page><Stage
        key={leg.slug}
        fast={leg.fast}
        points={tracks[leg.fast] as Point[]}
      /></KitsapOnly>
    );
  return <Stage key={leg.slug} {...readChart(leg)} />;
}
