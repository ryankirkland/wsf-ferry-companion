import { STALE_S } from "@/config";
import { FEED_STALE_MS, type FleetUpdate } from "@/lib/data/fleet-poller";
import { type course } from "./course";

type Track = ReturnType<typeof course>;
export type Sailing = {
  id: number;
  name: string;
  reverse: boolean;
  speed: number;
  distance: number;
  reported: number;
  docked: boolean;
};

export function sailings(
  track: Track,
  update: FleetUpdate,
  now: number,
): Sailing[] {
  const { snapshot, feedState } = update;
  if (!snapshot || feedState !== "live") return [];
  const generated = Date.parse(snapshot.generated_at);
  if (!Number.isFinite(generated) || Math.abs(now - generated) > FEED_STALE_MS)
    return [];
  const list: Sailing[] = [];
  for (const vessel of snapshot.vessels) {
    const { id, name, dep, arr, lat, lon, state, speed, age_s } = vessel;
    const reverse = dep === 7,
      docked = state === "docked";
    if (
      !vessel.insvc ||
      (!docked && state !== "underway") ||
      (!reverse && dep !== 4)
    )
      continue;
    if (
      arr !== (reverse ? 4 : 7) &&
      !(
        docked &&
        arr === null &&
        Array.isArray(vessel.routes) &&
        vessel.routes.includes("sea-br")
      )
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
    const { distance, error } = track.project(
      (lon + 122.625) * 75250,
      (47.562 - lat) * 111180,
    );
    const along = reverse ? track.length - distance : distance;
    if (error > 800 || (docked && along > 450)) continue;
    list.push({
      id,
      name,
      reverse,
      docked,
      reported,
      distance: docked ? 0 : along,
      speed: docked ? 0 : speed * 0.514444,
    });
  }
  const rank = (v: Sailing) =>
    Number(v.docked) * 4 + Number(v.name !== "Kitsap") * 2 + Number(v.reverse);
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
