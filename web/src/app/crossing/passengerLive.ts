import type { VesselFix } from "@/lib/data/types";
import type { Sailing } from "./live";
import type { course } from "./course";
import { clamp } from "./course";

// A GPS ping at a maintenance berth is not a trip assignment.
export function passengerSailings(
  track: ReturnType<typeof course>,
  fixes: VesselFix[],
  now: number,
  terminal: number,
): Sailing[] {
  const boats: Sailing[] = [];
  for (const fix of fixes) {
    const { fast, dep, arr, id, name, lat, lon } = fix;
    if (
      !fast?.service ||
      !fix.insvc ||
      fix.state === "stale" ||
      !((dep === terminal && arr === 7) || (dep === 7 && arr === terminal))
    )
      continue;
    const reported = fast.at * 1000;
    if (now - reported > 150000 || reported - now > 15000) continue;
    const p = track.project((lon + 122.625) * 75250, (47.562 - lat) * 111180);
    if (p.error > 800) continue;
    const reverse = dep === 7,
      distance = reverse ? track.length - p.distance : p.distance;
    const near = Math.min(distance, track.length - distance);
    const weight = clamp((near - 120) / 520);
    const docked = false; // KT reports speed, not a confirmed berth.
    boats.push({
      id,
      name,
      reverse,
      reported,
      docked,
      distance,
      speed: (fast.speed ?? 0) * 0.514444,
      east: p.east * weight,
      south: p.south * weight,
    });
  }
  return boats.sort((a, b) => b.speed - a.speed || b.reported - a.reported);
}
