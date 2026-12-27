import { kitsapModel, modelFor } from "@/lib/data/ferry-models";
import { duration } from "./course";

export const bremerton = {
  terminal: 4,
  name: "Bremerton",
  seconds: duration,
  westbound: false,
  simulation: kitsapModel,
} as const;
export const bainbridge = {
  terminal: 3,
  name: "Bainbridge",
  seconds: 35 * 60,
  westbound: true,
  simulation: modelFor(32)!,
} as const;
export type CrossingRoute = typeof bremerton | typeof bainbridge;
