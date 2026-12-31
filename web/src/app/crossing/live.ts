import { matchesLeg } from "@/lib/data/scenic";
import type { CrossingRoute } from "./routes";
import { modelFor, onScenicRoute } from "@/lib/data/ferry-models";
import { STALE_S } from "@/config";
import { FEED_STALE_MS, type FleetUpdate } from "@/lib/data/fleet-poller";
import { clamp, type course } from "./course";

type Track = ReturnType<typeof course>;
export type Sailing = {
  id: number;
  name: string;
  reverse: boolean;
  speed: number;
  distance: number;
  reported: number;
  left?: string | null;
  sched?: string | null;
  eta?: string | null;
  docked: boolean;
  gpsOnly?: boolean;
  awaitingDestination?: boolean;
  east: number;
  south: number;
};

export function sailings(
  track: Track,
  update: FleetUpdate,
  now: number,
  line: 3 | 4 | CrossingRoute = 4,
): Sailing[] {
  const west = typeof line === "number" ? line : line.terminal;
  const region = typeof line === "number" ? undefined : line.region;
  const { snapshot, feedState } = update;
  if (!snapshot || feedState !== "live") return [];
  const generated = Date.parse(snapshot.generated_at);
  if (!Number.isFinite(generated) || Math.abs(now - generated) > FEED_STALE_MS)
    return [];
  const list: Sailing[] = [];
  for (const vessel of snapshot.vessels) {
    const { id, name, dep, lat, lon, state, speed, age_s } = vessel;
    if (modelFor(id)?.name !== name) continue;
    const reverse = dep === (region?.arr ?? 7),
      docked = state === "docked";
    if (
      !(region
        ? matchesLeg(vessel, region)
        : onScenicRoute(vessel, west === 3 ? 3 : 4))
    )
      continue;
    const reported = generated - age_s * 1000;
    if (
      !Number.isFinite(reported) ||
      age_s < 0 ||
      now - reported >= STALE_S * 1000 ||
      !Number.isFinite(speed) ||
      speed < 0 ||
      speed > 35
    )
      continue;
    // Local metre grid used by tools/crossing/extract.py. Project onto
    // the sailing line so GPS jitter cannot put the hull through a pier.
    const x = region
      ? 12000 + (lon - region.lon) * region.mx
      : (lon + 122.625) * 75250;
    const { distance, error, east, south } = track.project(
      x,
      region ? -2000 + (region.lat - lat) * 111180 : (47.562 - lat) * 111180,
    );
    const along = reverse ? track.length - distance : distance;
    if (error > 800 || (docked && along > 450)) continue;
    // Keep the reported cross-track position in open Sound. Blend into
    // the modeled channel before rounding the spit or entering the slips.
    const t =
      region && !docked
        ? clamp((Math.min(distance, track.length - distance) - 260) / 550)
        : west === 3 && !docked
          ? clamp(Math.min((x - 10300) / 950, (21400 - x) / 1300))
          : 0;
    const weight = t * t * (3 - 2 * t);
    list.push({
      awaitingDestination:
        !!region &&
        vessel.arr === null &&
        (region.region === "ana-sj" || region.region === "f-v-s"),
      east: east * weight,
      south: south * weight,
      id,
      name,
      reverse,
      docked,
      reported,
      left: state === "underway" ? vessel.left : null,
      sched: vessel.sched,
      eta: state === "underway" ? vessel.eta : null,
      distance: docked ? 0 : along,
      speed: docked ? 0 : speed * 0.514444,
    });
  }
  const rank = (v: Sailing) =>
    Number(v.docked) * 4 +
    (region
      ? Number(v.reverse)
      : west === 3
        ? Number(!v.reverse)
        : Number(v.name !== "Kitsap") * 2 + Number(v.reverse));
  return list.sort((a, b) => rank(a) - rank(b));
}

// Dead reckon briefly between polls. Ease in small differences without
// sailing backwards. A changed boat or a resumed tab can jump straight in.
export function advance(
  fix: Sailing,
  now: number,
  dt: number,
  previous?: number,
) {
  const age = Math.max(0, (now - fix.reported) / 1000);
  const speed = age < 30 ? fix.speed : 0;
  const target = fix.distance + Math.min(age, 30) * fix.speed;
  if (previous === undefined || fix.docked || Math.abs(target - previous) > 200)
    return { distance: target, speed };
  const predicted = previous + speed * dt;
  return {
    distance: Math.max(
      previous,
      predicted + (target - predicted) * (1 - Math.exp(-dt / 4)),
    ),
    speed,
  };
}
