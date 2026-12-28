import type { Region } from "./routes";
import { standard } from "./fleet";
import type { Rotation } from "./orbit";
import { clamp, duration, type course } from "./course";
export const views = [
  "Trailing",
  "Forward deck",
  "Waterline",
  "Aerial",
  "Shore",
  "Stern wake",
];
type Track = ReturnType<typeof course>;
export function camera(
  track: Track,
  land: Uint8Array,
  seconds: number,
  time: number,
  view: number,
  rotation: Rotation = { yaw: 0, tilt: 0 },
  aspect = 16 / 9,
  profile = standard,
  region?: Region,
  north = false,
) {
  const b = track.at(seconds);
  // Only deck cameras rotate with the ship during the backing turn.
  if (view === 1 || view === 5) {
    b.dx = b.headingX;
    b.dz = b.headingZ;
  }
  const zoom = rotation.zoom ?? 1;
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
    ahead = 32.1 * profile.longitudinal;
    side = 5.55 * profile.transverse;
    height = 11.04 + heave;
    pitch = -0.081;
    yaw = bearing;
    fov = 0.45;
  } else if (view === 5) {
    ahead = -34.15 * profile.longitudinal;
    side = 0;
    height = 11.38 + heave;
    pitch = -0.379;
    yaw = bearing + Math.PI;
    fov = 0.435;
  } else if (view === 2) {
    ahead = 91 * terminal;
    side = 94 - 58 * terminal;
    height = 2.3 + heave * 0.57;
    pitch = 0.056;
    yaw = bearing + Math.atan2(-side, -ahead);
    fov = 0.46;
  } else if (view === 3) {
    // A low oblique angle keeps the bank above the vessel even on a tall phone.
    // The city grows beyond the open-water lens. Ease into a wider
    // composition before the Great Wheel passes behind the ferry.
    const t = clamp((b.x - 17500) / 3150);
    const city = region ? 0 : t * t * (3 - 2 * t);
    // Look toward Winslow from the water on a westbound crossing.
    const leaving = clamp(1 - b.s / 920);
    const turn = leaving * leaving * (3 - 2 * leaving);
    const lensAngle = region
      ? 1.01 + turn * 1.4
      : (b.dx < 0 && track.westbound ? -1 : 1) * (1.045 + city * 0.024);
    const range = region ? 293 : 262;
    ahead = -range * Math.cos(lensAngle);
    side = range * Math.sin(lensAngle);
    height = region ? 78 : 68;
    pitch = aspect < 1 ? -0.168 + 0.064 * city : -0.134 + 0.079 * city;
    yaw = bearing - lensAngle;
    fov = 0.312 + 0.087 * city;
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
            Math.floor((pz + (north ? 29000 : 14000)) / (north ? 6.25 : 5)) *
              6400 +
              Math.floor((px + 4000) / 5)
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
        pitch: -Math.atan2(5, range) + rotation.tilt,
        yaw: Math.atan2(b.z - z, b.x - x) + rotation.yaw,
        fov: Math.min(0.5, 100 / Math.max(1, range)) / zoom,
        heave,
      };
    }
  }
  const fast = profile.longitudinal < 0.5;
  const focus = fast ? profile.bridge * 0.48 : 8;
  if (fast) {
    if (view === 1 || view === 5) {
      height = (view === 1 ? profile.bridge * 0.57 : 4.65) + heave;
      ahead = (view === 1 ? 36 : -46) * profile.longitudinal;
      side = 0;
    } else {
      // Keep the parked vehicles on Pier 48 below the line of sight.
      if (view === 3 && b.x > 21120) {
        const u = clamp((b.x - 21120) / 330),
          f = u * u * (3 - 2 * u);
        // Cross to the passenger side above the berth, keeping Pier 48's
        // rail and lights out of the sightline to the arriving hull.
        const angle = 1.069 - 1.47 * f;
        ahead = -262 * Math.cos(angle);
        side = 262 * Math.sin(angle);
        yaw = bearing - angle;
        height += 46 * f;
        pitch -= 0.165 * f;
      }
      if (north && view === 0 && b.z < -25500) {
        const u = clamp((-25500 - b.z) / 220);
        side *= 1 - 2 * u;
        yaw = bearing - Math.atan2(side, -ahead);
      }
      const scale = profile.longitudinal * (view === 3 ? 1.35 : 1.05);
      ahead *= scale;
      side *= scale;
      height = focus + (height - 8) * scale;
      if (view === 2) height = 1.9 + heave;
    }
  }
  yaw += rotation.yaw;
  if (view === 1 || view === 5) pitch += rotation.tilt;
  else {
    // Orbit around a point on the passenger deck. Preserve the preset's
    // framing offset so a horizontal drag never moves the ship off screen.
    const range = Math.hypot(ahead, side),
      alt = Math.atan2(height - focus, range);
    // Lift exterior orbits clear of the ramps and terminal buildings, then
    // ease down once the full orbit fits in open water.
    const open = clamp((Math.min(b.s, track.length - b.s) - 165) / 230);
    const clearance = fast
      ? view === 2
        ? 2
        : focus + 1.5
      : 42 - (view === 2 ? 40 : 10) * open * open * (3 - 2 * open);
    const radius = Math.hypot(range, height - focus);
    const elevation = Math.min(
      1.16,
      Math.max(Math.asin((clearance - focus) / radius), alt + rotation.tilt),
    );
    const azimuth = Math.atan2(side, ahead) + rotation.yaw;
    ahead = radius * Math.cos(elevation) * Math.cos(azimuth);
    side = radius * Math.cos(elevation) * Math.sin(azimuth);
    height = focus + radius * Math.sin(elevation);
    pitch += alt - elevation;
    // Gradually bring the ship to the optical axis for long lenses.
    pitch += (-elevation - pitch) * (1 - 1 / zoom);
    const offset = bearing + Math.atan2(-side, -ahead) - yaw;
    yaw += Math.atan2(Math.sin(offset), Math.cos(offset)) * (1 - 1 / zoom);
    fov = Math.max(
      fov,
      Math.min(
        0.92,
        (63 *
          (fast ? profile.longitudinal : Math.max(1, profile.longitudinal))) /
          (range * aspect),
      ),
    );
  }
  return {
    x: b.x + ahead * b.dx - side * b.dz,
    z: b.z + ahead * b.dz + side * b.dx,
    height,
    pitch,
    yaw,
    fov: fov / zoom,
    heave,
  };
}
// Preserve the cabin and overhead whenever an onboard view turns
// inboard. Only extend the near plane when the full lens looks out
// over the end of the vessel. Allow for the corners on wide screens.
export function nearPlane(
  view: number,
  yawOffset: number,
  pitch: number,
  fov: number,
  aspect: number,
) {
  // Exterior cameras orbit tens of metres from Kitsap. Reserving the
  // first few metres for depth precision separates trim from glass
  // hundreds of metres away, even at the widest field of view.
  if (view === 3 || view === 0) return 5;
  if (view === 2) return 1.55;
  const zoom = clamp((0.235 - fov) / 0.16);

  if (view === 1 || view === 5) {
    const center = Math.acos(Math.cos(yawOffset) * Math.cos(pitch));
    const edge = center + Math.atan(fov * Math.hypot(1, aspect));
    const clear = clamp((1.02 - edge) / 0.24);
    // Even without zoom, the outward central cone clears the cabin.
    // Preserve close rails and pillars as the user turns inboard.
    return 0.2 + 1.35 * clear * clear * (3 - 2 * clear);
  }
  return 0.2 + 1.35 * zoom * zoom * (3 - 2 * zoom);
}
export function shot(t: number, choice: number, length = duration) {
  const order = [0, 1, 3, 2, 4, 1];
  const index = Math.floor(t / 120);
  // Let the approaching skyline fill the penultimate director shot.
  const view =
    choice < 0
      ? index === Math.ceil(length / 120) - 2
        ? 3
        : order[index % order.length]!
      : choice;
  const phase = t % 120;
  const edge =
    choice < 0 || view === 4
      ? Math.min(phase, 120 - phase, length - t)
      : Math.min(t, length - t);
  return { view, fade: clamp(edge / 4) };
}
