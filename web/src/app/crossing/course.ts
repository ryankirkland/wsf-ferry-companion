export type Point = [number, number];
export const duration = 3600;
export const clamp = (x: number) => Math.max(0, Math.min(1, x));

export function course(points: Point[]) {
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
  const ramp = 240,
    cruise = length / (duration - ramp);
  function at(seconds: number) {
    const t = duration * clamp(seconds / duration);
    const u = Math.min(t, duration - t);
    const d = cruise * (u < ramp ? (u * u) / (2 * ramp) : u - ramp / 2);
    const s = t > duration / 2 ? length - d : d;
    const [x, z] = sample(s),
      [a, b] = sample(s - 85),
      [c, e] = sample(s + 85);
    const l = Math.hypot(c - a, e - b);
    const w = Math.min(1, s / 85, (length - s) / 85) * 0.25;
    return {
      x: x + (a + c - 2 * x) * w,
      z: z + (b + e - 2 * z) * w,
      dx: (c - a) / l,
      dz: (e - b) / l,
      speed: cruise * clamp(u / ramp),
      s,
    };
  }
  return { at, length };
}
