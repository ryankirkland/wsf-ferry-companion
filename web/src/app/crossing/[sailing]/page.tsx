import { notFound } from "next/navigation";
import { publicPage } from "@/lib/site-metadata";
import { regionalLegs } from "@/lib/data/scenic";
import { readChart } from "../readChart";
import { Stage } from "../Stage";

export const dynamicParams = false;
export function generateStaticParams() {
  return regionalLegs.map((leg) => ({ sailing: leg.slug }));
}
type Props = { params: Promise<{ sailing: string }> };
async function resolve({ params }: Props) {
  const { sailing } = await params;
  return regionalLegs.find((l) => l.slug === sailing) ?? notFound();
}
export async function generateMetadata(props: Props) {
  const leg = await resolve(props);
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
  return <Stage key={leg.slug} {...readChart(leg)} />;
}
