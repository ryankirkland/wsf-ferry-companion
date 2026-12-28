import type { Model, Port } from "./passengerRoutes";
import { kitsapModel, modelFor } from "@/lib/data/ferry-models";
import type { RegionalLeg } from "@/lib/data/scenic";
import { duration } from "./course";
export type Region = RegionalLeg & {
  lon: number;
  lat: number;
  mx: number;
  from: number;
  to: number;
};
export type CrossingRoute = {
  terminal: number;
  destination: number;
  name: string;
  other: string;
  seconds: number;
  westbound: boolean;
  simulation: Model;
  path: string;
  region?: Region;
  fast?: Port;
};
export const bremerton: CrossingRoute = {
  terminal: 4,
  destination: 7,
  name: "Bremerton",
  other: "Seattle",
  seconds: duration,
  westbound: false,
  simulation: kitsapModel,
  path: "/crossing/",
};
export const bainbridge: CrossingRoute = {
  terminal: 3,
  destination: 7,
  name: "Bainbridge",
  other: "Seattle",
  seconds: 35 * 60,
  westbound: true,
  simulation: modelFor(32)!,
  path: "/crossing/bainbridge/",
};
export function regionalRoute(region: Region): CrossingRoute {
  return {
    terminal: region.dep,
    destination: region.arr,
    name: region.depName,
    other: region.arrName,
    seconds: region.minutes * 60,
    westbound: false,
    simulation: modelFor(region.vessel)!,
    path: region.path,
    region,
  };
}
export function direction(route: CrossingRoute, reverse: boolean) {
  return reverse
    ? route.other + " → " + route.name
    : route.name + " → " + route.other;
}
