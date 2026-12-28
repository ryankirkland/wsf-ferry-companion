import {
  fastFerries,
  fastFerryById,
  type FastFerry,
} from "@/lib/data/fast-ferries";
import {
  modelFor as wsfModel,
  type Model as WsfModel,
} from "@/lib/data/ferry-models";
export type Model = WsfModel | FastFerry;
export const modelFor = (id: number): Model | undefined =>
  id < 0 ? fastFerryById.get(id) : wsfModel(id);
export const passengerRoutes = (
  [
    ["bremerton", 4, "Bremerton", 30, -402],
    ["kingston", 12, "Kingston", 40, -406],
    ["southworth", 20, "Southworth", 26, -405],
  ] as const
).map(([fast, terminal, name, minutes, id]) => ({
  fast,
  terminal,
  name,
  destination: 7,
  other: "Seattle Pier 50",
  seconds: minutes * 60,
  westbound: false,
  simulation: fastFerries.find((b) => b.id === id)!,
  path: "/crossing/fast-" + fast + "-seattle/",
  slug: "fast-" + fast + "-seattle",
}));
export type Port = (typeof passengerRoutes)[number]["fast"];
