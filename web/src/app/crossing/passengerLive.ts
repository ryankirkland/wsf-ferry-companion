import { currentFastPosition } from "@/lib/data/fast-positions";
import type { VesselFix } from "@/lib/data/types";
import type { Sailing } from "./live";
import { clamp, course, type Point } from "./course";
import tracks from "./fastTracks.json";
import { passengerRoutes } from "./passengerRoutes";

const scenes = passengerRoutes.map((line) => ({
  line,
  track: course(tracks[line.fast] as Point[], line.seconds),
}));

// Choose scenery for a GPS fix without assigning a service or destination.
// Both the map link and the crossing must agree on which scene can show it.
export function passengerScene(fix: VesselFix, now: number) {
  const { fast, dep, arr, lat, lon } = fix;
  if (!fast || !currentFastPosition(fix, now)) return;
  const project = (scene: (typeof scenes)[number]) => ({
    ...scene,
    point: scene.track.project(
      (lon + 122.625) * 75250,
      (47.562 - lat) * 111180,
    ),
  });
  if (fast.service && fix.insvc) {
    const scene = scenes.find(
      ({ line }) =>
        (dep === line.terminal && arr === 7) ||
        (dep === 7 && arr === line.terminal),
    );
    if (!scene) return;
    const match = project(scene);
    if (match.point.error <= 800)
      return { ...match, reverse: dep === 7, gpsOnly: false };
    return;
  }
  // Reject unknown service codes, idle vessels and overlapping approaches.
  if ((!fast.routeMissing && !fast.inferred) || fast.heading === null || (fast.speed ?? 0) < 5)
    return;
  const nearby = scenes.map(project).filter((m) => m.point.error <= 2500);
  const match = nearby[0];
  if (nearby.length !== 1 || !match || match.point.error > 400) return;
  const { point, track } = match;
  if (Math.min(point.distance, track.length - point.distance) < 640) return;
  const alignment = Math.cos((fast.heading * Math.PI) / 180 - point.bearing);
  if (Math.abs(alignment) < Math.cos(Math.PI / 4)) return;
  return { ...match, reverse: alignment < 0, gpsOnly: true };
}

export function passengerSailings(
  fixes: VesselFix[],
  now: number,
  terminal: number,
): Sailing[] {
  const boats: Sailing[] = [];
  for (const fix of fixes) {
    const match = passengerScene(fix, now);
    if (!match || match.line.terminal !== terminal || !fix.fast) continue;
    const { track, point: p, reverse, gpsOnly } = match;
    const reported = fix.fast.at * 1000;
    const distance = reverse ? track.length - p.distance : p.distance;
    const near = Math.min(distance, track.length - distance);
    const weight = clamp((near - 120) / 520);
    boats.push({
      id: fix.id,
      name: fix.name,
      reverse,
      gpsOnly,
      docked: false, // KT reports speed, not a confirmed berth.
      reported,
      distance,
      speed: (fix.fast.speed ?? 0) * 0.514444,
      east: p.east * weight,
      south: p.south * weight,
    });
  }
  return boats.sort(
    (a, b) =>
      Number(a.gpsOnly) - Number(b.gpsOnly) ||
      b.speed - a.speed ||
      b.reported - a.reported,
  );
}
