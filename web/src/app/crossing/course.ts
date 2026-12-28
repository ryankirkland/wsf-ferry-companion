export type Point = [number, number];
export const duration = 3600;
export const clamp = (x: number) => Math.max(0, Math.min(1, x));

export type Motion = {
  reverse: boolean;
  speed: number;
  east?: number;
  south?: number;
};
const defaultDuration = duration;
export function course(
  points: Point[],
  duration = defaultDuration,
  westbound = false,
  land?: Uint8Array,
  north = false,
  bowLoad = false,
) {
  const distances = [0];
  for (let i = 1; i < points.length; i++) {
    distances.push(
      distances[i - 1]! +
        Math.hypot(
          points[i]![0] - points[i - 1]![0],
          points[i]![1] - points[i - 1]![1],
        ),
    );
  }
  const length = distances.at(-1)! - 100;
  function sample(distance: number): Point {
    const d = 50 + length * clamp(distance / length);
    let a = 0,
      b = points.length - 1;
    while (b - a > 1) {
      const m = (a + b) >> 1;
      if (distances[m]! < d) a = m;
      else b = m;
    }
    const f = clamp((d - distances[a]!) / (distances[b]! - distances[a]!));
    return [
      points[a]![0] * (1 - f) + points[b]![0] * f,
      points[a]![1] * (1 - f) + points[b]![1] * f,
    ];
  }
  // A symmetric acceleration ramp leaves time for both terminal manoeuvres.
  const ramp = Math.min(240, duration / 4),
    cruise = length / (duration - ramp);
  let motion: Motion | undefined;
  let extra = 0;
  let landingOffset = 0;
  let fenderOffset = 0;
  let apronOffset = 0;
  function orient(
    next?: typeof motion,
    longitudinal = 1,
    passengerBeam?: number,
    boarding?: {
      port: import("./passengerRoutes").Port;
      design: import("@/lib/data/fast-ferries").FastFerry["design"];
    },
  ) {
    // All three passenger charts end at z=-4330 on the eastbound tangent.
    // Put the port side 0.45 m off Pier 50's fenders at z=-4337.68.
    landingOffset = passengerBeam === undefined ? 0 : passengerBeam / 2 - 7.23;
    // Bremerton's departure tangent is 4.885 m from the rub strips.
    // Leave space for the boat's own rail and the floating fender.
    fenderOffset =
      boarding?.port === "bremerton"
        ? Math.max(0, (passengerBeam ?? 0) / 2 - 4.5)
        : 0;
    // Only Enetai and Commander have a clear bow-loading aisle.
    apronOffset =
      boarding?.port === "southworth" && boarding.design !== "enetai"
        ? 1.45
        : 0;
    extra = 50 * (longitudinal - 1);
    motion = next;
  }
  function secondsAt(distance: number) {
    const d = Math.max(0, Math.min(distance, length - distance));
    const u =
      d < (cruise * ramp) / 2
        ? Math.sqrt((2 * ramp * d) / cruise)
        : d / cruise + ramp / 2;
    return distance > length / 2 ? duration - u : u;
  }
  function project(x: number, z: number) {
    let bearing = 0,
      error = Infinity,
      along = 0;
    for (let i = 1; i < points.length; i++) {
      const [a, b] = points[i - 1]!,
        [c, e] = points[i]!;
      const segment = distances[i]! - distances[i - 1]!;
      if (!segment) continue;
      const f = clamp(
        ((x - a) * (c - a) + (z - b) * (e - b)) / (segment * segment),
      );
      const delta = Math.hypot(x - a - f * (c - a), z - b - f * (e - b));
      if (delta < error) {
        error = delta;
        bearing = Math.atan2(c - a, b - e);
        along = distances[i - 1]! + f * segment - 50;
      }
    }
    const distance = clamp(along / length) * length;
    const [px, pz] = sample(distance);
    return { bearing, error, distance, east: x - px, south: z - pz };
  }
  function at(seconds: number, age = 0) {
    const t = duration * clamp(seconds / duration);
    const u = Math.min(t, duration - t);
    const d = cruise * (u < ramp ? (u * u) / (2 * ramp) : u - ramp / 2);
    const travelled = Math.max(
      0,
      (t > duration / 2 ? length - d : d) - age * (motion?.speed ?? 0),
    );
    const sign = (motion?.reverse ?? westbound) ? -1 : 1;
    const s = sign < 0 ? length - travelled : travelled;
    // A short passenger ferry must clear the float before turning.
    // Blend the look-ahead radius back into the open-water stencil.
    const clear = clamp((Math.min(s, length - s) - 42) / 70);
    const radius = extra < -25 ? 12 + 73 * clear * clear * (3 - 2 * clear) : 85;
    const [x, z] = sample(s),
      [a, b] = sample(s - radius),
      [c, e] = sample(s + radius);
    const l = Math.hypot(c - a, e - b);
    const w = Math.min(1, s / 85, (length - s) / 85) * 0.25;
    // Move the vessel centre clear of the ramp at each berth, tapering
    // the correction to zero before joining the main channel.
    const clearWest = s < 112 ? 1 - clear * clear * (3 - 2 * clear) : 0;
    const offset =
      apronOffset * clearWest +
      extra * (clamp(1 - s / 155) - clamp(1 - (length - s) / 155));
    // Limit lateral corrections in narrow channels. Walk along the
    // displacement in steps smaller than the available clearance.
    let east = motion?.east ?? 0,
      south = motion?.south ?? 0;
    if (land && (east || south)) {
      const span = Math.hypot(east, south);
      let step = 0;
      while (step < span) {
        const i = Math.floor((4000 + x + (east * step) / span) / 5);
        const j = Math.floor(
          ((north ? 29000 : 14000) + z + (south * step) / span) /
            (north ? 6.25 : 5),
        );
        const clearance = (64 - (land[j * 6400 + i] ?? 255)) * 5;
        if (clearance <= 100) break;
        step += clearance - 100;
      }
      const fraction = clamp(step / span);
      east *= fraction;
      south *= fraction;
    }
    const approach = clamp((s - length + 135) / 120);
    south += landingOffset * approach * approach * (3 - 2 * approach);
    // Enetai backs out of Southworth's bow-loading slip, then turns
    // beyond the outer guide. Keep track and wake history on the same
    // route, independent of which way the wheelhouse is pointing.
    const uTurn = bowLoad && sign > 0 ? clamp((s - 132) / 155) : 1;
    const yaw = Math.PI * (1 - uTurn * uTurn * (3 - 2 * uTurn));
    const dx = (sign * (c - a)) / l,
      dz = (sign * (e - b)) / l;
    return {
      headingX: yaw ? dx * Math.cos(yaw) - dz * Math.sin(yaw) : dx,
      headingZ: yaw ? dz * Math.cos(yaw) + dx * Math.sin(yaw) : dz,
      propulsion: clamp((uTurn - 0.61) / 0.39),
      x:
        x +
        east -
        (fenderOffset * clearWest * (e - b)) / l +
        (offset * (c - a)) / l +
        (a + c - 2 * x) * w,
      z:
        z +
        south +
        (fenderOffset * clearWest * (c - a)) / l +
        (offset * (e - b)) / l +
        (b + e - 2 * z) * w,
      dx,
      dz,
      speed: motion?.speed ?? cruise * clamp(u / ramp),
      s: travelled,
    };
  }
  return {
    at,
    westbound,
    length,
    orient,
    project,
    secondsAt,
    past: (seconds: number, age: number) =>
      motion ? at(seconds, age) : at(seconds - age),
  };
}
