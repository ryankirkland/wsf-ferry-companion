import { PAIRS } from "../trip/pairs";
import type { VesselFix } from "./types";

// Simulation lengths in minutes. The live clock always follows fixes.
const legs = [
  ["edmonds-kingston", "ed-king", 30, 36],
  ["mukilteo-clinton", "muk-cl", 20, 75],
  ["port-townsend-coupeville", "pt-cou", 35, 66],
  ["point-defiance-tahlequah", "pd-tal", 15, 65],
  ["fauntleroy-vashon-island", "f-v-s", 20, 18],
  ["fauntleroy-southworth", "f-v-s", 30, 1],
  ["southworth-vashon-island", "f-v-s", 15, 19],
  ["anacortes-friday-harbor", "ana-sj", 65, 69],
  ["anacortes-lopez-island", "ana-sj", 40, 2],
  ["anacortes-orcas-island", "ana-sj", 55, 38],
  ["anacortes-shaw-island", "ana-sj", 50, 28],
  ["friday-harbor-lopez-island", "ana-sj", 35, 33],
  ["friday-harbor-orcas-island", "ana-sj", 40, 33],
  ["friday-harbor-shaw-island", "ana-sj", 40, 33],
  ["lopez-island-orcas-island", "ana-sj", 20, 33],
  ["lopez-island-shaw-island", "ana-sj", 15, 33],
  ["orcas-island-shaw-island", "ana-sj", 10, 33],
] as const;
export const regionalLegs = legs.map(([slug, region, minutes, vessel]) => ({
  ...PAIRS[slug]!,
  slug,
  region,
  minutes,
  vessel,
  path: "/crossing/" + slug + "/",
}));
export type RegionalLeg = (typeof regionalLegs)[number];

export function matchesLeg(fix: VesselFix, leg: RegionalLeg) {
  if (!fix.insvc || (fix.state !== "docked" && fix.state !== "underway"))
    return false;
  if (fix.dep !== leg.dep && fix.dep !== leg.arr) return false;
  if (fix.arr !== null)
    return fix.arr === (fix.dep === leg.dep ? leg.arr : leg.dep);
  // A multi-stop boat at the dock has no confirmed next leg yet.
  return fix.state === "docked" && fix.routes?.includes(leg.region);
}
export function regionalLeg(fix: VesselFix) {
  return regionalLegs.find((leg) => matchesLeg(fix, leg));
}
