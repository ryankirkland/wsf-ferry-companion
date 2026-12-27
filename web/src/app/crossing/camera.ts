import { clamp, duration, type course } from "./course";
export const views = [
  "Trailing",
  "Forward deck",
  "Waterline",
  "Aerial",
  "Shore",
];
type Track = ReturnType<typeof course>;
export function camera(
  track: Track,
  land: Uint8Array,
  seconds: number,
  time: number,
  view: number,
) {
  const b = track.at(seconds);
  const heave = 0.105 * Math.sin(time * 0.85) + 0.042 * Math.sin(time * 1.27);
  const bearing = Math.atan2(b.dz, b.dx);
  let ahead = -168,
    side = 70,
    height = 42,
    pitch = -0.197,
    yaw = bearing - 0.34,
    fov = 0.323;
  const terminal = clamp(Math.min(b.s, track.length - b.s) / 360);
  if (view === 1) {
    ahead = 37.1;
    side = 3.2;
    height = 10.94 + heave;
    pitch = -0.081;
    yaw = bearing;
    fov = 0.45;
  } else if (view === 2) {
    ahead = 91 * terminal;
    side = 36;
    height = 2.3 + heave * 0.57;
    pitch = 0.056;
    yaw = bearing + Math.atan2(-side, -ahead);
    fov = 0.46;
  } else if (view === 3) {
    ahead = -460;
    side = 310;
    height = 430;
    pitch = -0.58;
    yaw = bearing - 0.54;
    fov = 0.405;
  } else if (view === 4) {
    // Find a fixed position just outside the tree line for each two-minute shot.
    const anchor = track.at(Math.floor(seconds / 120) * 120 + 60);
    let distance = Infinity,
      x = 0,
      z = 0;
    for (let j = 0; j < 64; j++) {
      const a = (j * Math.PI) / 32,
        dx = Math.cos(a),
        dz = Math.sin(a);
      for (let r = 85; r < Math.min(distance, 6500); r += 10) {
        const px = anchor.x + dx * r,
          pz = anchor.z + dz * r;
        const v =
          land[
            Math.floor((pz + 14000) / 5) * 6400 + Math.floor((px + 4000) / 5)
          ];
        if (v && v >= 64) {
          distance = r;
          x = px - dx * 20;
          z = pz - dz * 20;
          break;
        }
      }
    }
    if (distance < Infinity) {
      const range = Math.hypot(b.x - x, b.z - z);
      return {
        x,
        z,
        height: 12,
        pitch: -Math.atan2(5, range),
        yaw: Math.atan2(b.z - z, b.x - x),
        fov: Math.min(0.5, 100 / Math.max(1, range)),
        heave,
      };
    }
  }
  return {
    x: b.x + ahead * b.dx - side * b.dz,
    z: b.z + ahead * b.dz + side * b.dx,
    height,
    pitch,
    yaw,
    fov,
    heave,
  };
}
export function shot(t: number, choice: number) {
  const order = [0, 1, 3, 2, 4, 1];
  const view = choice < 0 ? order[Math.floor(t / 120) % order.length]! : choice;
  const phase = t % 120;
  const edge =
    choice < 0 || view === 4
      ? Math.min(phase, 120 - phase)
      : Math.min(t, duration - t);
  return { view, fade: clamp(edge / 4) };
}
