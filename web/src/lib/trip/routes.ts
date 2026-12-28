import { PAIRS, type PairEntry } from "./pairs";

// Destination IDs also index terminal-area weather. They are never sent
// to WSF for a Kitsap-only crossing.
export interface Route extends PairEntry { fast?: string; fastOnly?: boolean }
export const ROUTES: Record<string, Route> = { ...PAIRS };
for (const [west, id, eastbound, westbound] of [
  ["Bremerton", 4, "400", "403"],
  ["Kingston", 12, "401", "404"],
  ["Southworth", 20, "402", "405"],
] as const) {
  const east = west.toLowerCase() + "-seattle";
  const back = "seattle-" + west.toLowerCase();
  ROUTES[east] = { dep: id, arr: 7, depName: west, arrName: "Seattle", mate: back,
    fast: eastbound, fastOnly: !PAIRS[east] };
  ROUTES[back] = { dep: 7, arr: id, depName: "Seattle", arrName: west, mate: east,
    fast: westbound, fastOnly: !PAIRS[back] };
}
