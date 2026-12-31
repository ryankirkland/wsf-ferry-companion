import type { boxes } from "./boxes";
type Add = ReturnType<typeof boxes>["add"];

// Coordinates at the waterside edge of the overhead loading platform.
// Local +u follows the bridge out of the waiting room. +v faces the ship
// at Bremerton and at Colman's northern slips, -v at the southern slip.
export const bremertonLanding = { x: 26, z: 39, yaw: 0.8, run: 60, side: 1 };
export const colmanLandings = [
  { x: 21434, z: -4468, yaw: Math.PI, run: 57, side: -1 },
  { x: 21434, z: -4488, yaw: Math.PI, run: 57, side: 1 },
  { x: 21434, z: -4529, yaw: Math.PI, run: 57, side: 1 },
] as const;

type Landing = typeof bremertonLanding;
export function walkOnBridges(add: Add) {
  for (const dock of [bremertonLanding, ...colmanLandings]) {
    const { x, z, yaw, run, side } = dock;
    const c = Math.cos(yaw),
      s = Math.sin(yaw),
      teal = 0x376469,
      rail = 0xb2bebc,
      ivory = 0xe6e2d4;
    function part(
      u: number,
      v: number,
      y: number,
      w: number,
      d: number,
      h: number,
      col: number,
      tilt = 0,
    ) {
      add(
        x + c * u - s * v * side,
        y,
        z + s * u + c * v * side,
        w,
        h,
        d,
        col,
        yaw,
        tilt ? -6 : 0,
        tilt,
      );
    }
    const mid = 2 - run / 2;
    // Leave the glazing between the truss chords open to the view.
    part(mid, -2.45, 9.07, run, 4.9, 0.58, 0x697476);
    part(mid, -2.45, 12.85, run + 0.4, 5.64, 0.38, ivory);
    part(mid, -2.45, 13.38, run + 0.4, 5.64, 0.78, teal);
    for (const v of [-0.13, -4.77]) {
      const cut = v > -1 ? 7 : 0;
      part(mid - cut / 2, v, 9.82, run - cut, 0.24, 0.92, ivory);
      part(mid - cut / 2, v, 10.34, run - cut, 0.26, 0.16, teal);
      part(mid, v, 12.48, run, 0.3, 0.32, teal);
      for (let i = 0; i <= 12; i++) {
        const span = run / 12,
          u = 2 - i * span;
        if (v > -1 && i < 2) continue;
        part(u, v, 11.04, 0.21, 0.29, 3.35, rail);
        if (i < 12)
          part(
            u - span / 2,
            v,
            11.34,
            Math.hypot(span, 2.2),
            0.19,
            0.16,
            ivory,
            (i % 2 ? 1 : -1) * Math.atan2(2.2, span),
          );
      }
    }
    for (const u of [-46, -30, -15, 1]) {
      part(u, -2.45, 8.35, 1.24, 5.74, 0.92, 0x8e8880);
      for (const v of [-0.85, -4.05]) {
        part(u, v, 3.19, 0.96, 0.96, 9.64, 0x544d45);
        part(u, v, 6.66, 1.17, 1.17, 0.58, rail);
      }
      add(
        x + c * u + s * side * 2.45,
        12.56,
        z + s * u - c * side * 2.45,
        2,
        0.18,
        1.3,
        0xffdfac,
        yaw,
        20,
      );
    }
    part(2, -2.44, 12.44, 0.34, 4.8, 0.5, 0x3d5860);
    // Widen the head into a turning bay with a lift frame on the ship side.
    part(0, -2.65, 9.01, 10.4, 5.3, 0.67, teal);
    part(0, -2.65, 13.28, 10.8, 5.74, 0.53, teal);
    for (const end of [-1, 1]) {
      if (end === 1) part(end * 5, -2.65, 9.97, 0.22, 5.3, 1.27, ivory);
      part(end * 4.65, -0.23, 11.83, 0.46, 0.52, 6.35, teal);
      part(end * 4.65, -0.23, 14.85, 0.97, 0.86, 0.6, 0xc39448);
      part(end * 4.65, -4.98, 10.94, 0.35, 0.35, 4, teal);
    }
    part(0, -0.2, 14.4, 10.1, 0.6, 0.67, teal);
    part(3.5, -5, 10, 3.24, 0.32, 1.4, ivory);
    // Two safety barriers leave only the deployed apron open.
    for (const sign of [-1, 1]) {
      for (const [height, depth, color] of [
        [9.8, 0.88, ivory],
        [10.32, 0.16, teal],
      ] as const)
        add(x, height, z, 4.5, depth, 0.17, color, yaw, -11, sign);
    }
    // Shape -10 is the moving boarding apron. The vertex shader maps the
    // unit depth from hinge to vessel, including the two handrails.
    function apron(
      offset: number,
      y: number,
      width: number,
      h: number,
      col: number,
    ) {
      add(
        x + c * offset,
        y,
        z + s * offset,
        width,
        h,
        1,
        col,
        yaw,
        -10,
        offset,
      );
    }
    apron(0, 9.215, 3.24, 0.23, 0x858987);
    for (const v of [-1.52, 1.52]) {
      apron(v, 9.55, 0.15, 0.49, 0xdaa33a);
      apron(v, 10.05, 0.1, 0.56, rail);
      apron(v, 10.42, 0.13, 0.15, teal);
    }
  }
}

// World gate position, deployment fraction and vessel heave. Never snap
// to an adjacent slip or to a crossing vessel passing the landing.
export function boardingPose(
  out: Float32Array,
  dock: Landing,
  x: number,
  z: number,
  dx: number,
  dz: number,
  longitudinal: number,
  beam: number,
  speed: number,
  remaining: number,
  heave: number,
) {
  out.fill(0);
  if (remaining >= 2 || speed >= 0.5) return;
  const c = Math.cos(dock.yaw),
    s = Math.sin(dock.yaw);
  const dot = dx * c + dz * s;
  if (Math.abs(dot) < 0.992) return;
  const sign = Math.sign(dot);
  const along = -29.76 * longitudinal * sign,
    across = -10.36 * beam * dock.side * sign;
  const gx = x + dx * along - dz * across,
    gz = z + dz * along + dx * across;
  const run = ((gz - dock.z) * c - (gx - dock.x) * s) * dock.side;
  if (
    run < 1 ||
    run > 12 ||
    Math.abs((gx - dock.x) * c + (gz - dock.z) * s) > 9
  )
    return;
  const t = Math.min(1, (2 - remaining) / 1.85, (0.5 - speed) / 0.43);
  out[0] = gx;
  out[1] = gz;
  out[2] = t * t * (3 - 2 * t);
  out[3] = heave;
}
