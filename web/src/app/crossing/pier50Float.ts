import type { boxes } from "./boxes";

type Add = ReturnType<typeof boxes>["add"];
const iron = 0x303d43,
  alloy = 0xb8bfc0,
  yellow = 0xe4ac35,
  rubber = 0x262a2b;

// Concrete Technology's Pier 50 float is 117 by 30 feet, with a raised
// aluminum walk over the services. Keep the south face free for boarding.
export function boardingFloat(add: Add, x: number, z: number, a: number) {
  const c = Math.cos(a),
    s = Math.sin(a),
    length = 117 * 0.3048,
    beam = 30 * 0.3048,
    start = 18.4,
    end = 43,
    fx = x + end * c + 9,
    fz = z + end * s + 1.88,
    face = fz + beam / 2;
  // The horizontal landing projects past the pier until the full width
  // of the hinge clears the apron. The far end rests on the walk.
  add(x + 13.4 * c, 2.98, z + 13.4 * s, 10, 0.66, 4.6, 0x918b7f, a);
  add(fx, 0.34, fz, length, 1.81, beam, 0x777773);
  const bay = length / 23;
  for (let i = -11; i <= 11; i++)
    add(
      fx + i * bay,
      1.4,
      fz,
      bay - 0.011,
      0.31,
      beam,
      i % 2 ? 0xabb0ae : 0xb1b4b1,
    );

  // Edge nosings, service hatches and pile-side rails follow the
  // pontoon instead of the sloping gangway. The south landing stays
  // clear from the end of the gangway to the ferry boarding door.
  for (const sign of [-1, 1]) {
    const rail = fx + sign * (length / 2 - 0.21);
    for (const zOffset of [-4.21, -2.33, -0.45, 1.43, 3.31])
      add(rail, 2.08, fz + zOffset, 0.098, 1.11, 0.098, iron);
    for (const h of [1.83, 2.23, 2.62])
      add(rail, h, fz - 0.45, 0.074, 0.072, 7.59, alloy);
    add(rail, 1.61, fz - 0.45, 0.19, 0.16, 7.62, iron);
    add(rail, 1.04, fz, 0.48, 0.29, beam, rubber);
  }
  for (const [lo, hi] of [
    [fx - 17.62, fx - 14],
    [fx - 0.18, fx + 17.62],
  ] as const) {
    const edge = fz - 4.21;
    for (const h of [1.83, 2.23, 2.62])
      add((lo + hi) / 2, h, edge, hi - lo, 0.073, 0.073, alloy);
    const count = Math.ceil((hi - lo) / 2.35);
    for (let i = 0; i <= count; i++)
      add(lo + (i * (hi - lo)) / count, 2.08, edge, 0.097, 1.12, 0.097, iron);
  }
  for (const u of [2.4, 6.9, 11.4, 15.9]) {
    add(fx + u, 1.563, fz - 1.85, 1.63, 0.039, 1.09, 0x515b5b);
    add(fx + u, 1.585, fz - 1.85, 1.52, 0.035, 0.98, 0x818787);
  }

  // Hinged toe on the floating walk. The embossed sheet extends
  // beyond the shelter so the traveler can see the transition.
  const toeX = fx - 9,
    toeZ = fz - 1.88;
  const path = (
    u: number,
    v: number,
    y: number,
    w: number,
    d: number,
    h: number,
    color: number,
  ) => add(toeX + c * u - s * v, y, toeZ + s * u + c * v, w, h, d, color, a);
  const faded = 0xffd56b;
  const brushed = 0xe5e9e4;
  path(1.13, 0, 1.573, 2.34, 3.84, 0.057, 0x9dabad);
  path(0.032, 0, 1.638, 0.157, 3.96, 0.112, iron);
  for (let j = -4; j <= 4; j++)
    path(0.032, 0.437 * j, 1.649, 0.19, 0.263, 0.123, alloy);
  for (const side of [-1, 1])
    path(1.18, side * 1.8, 1.612, 2.25, 0.16, 0.035, faded);
  for (let j = 1; j < 6; j++)
    path(0.17 + j * 0.285, 0, 1.609, 0.043, 3.42, 0.027, 0x8c9a9c);
  path(2.004, 0, 1.615, 0.19, 3.44, 0.04, faded);
  path(2.21, 0, 1.607, 0.208, 3.85, 0.028, brushed);
  for (const side of [-1, 1])
    path(1.12, side * 1.9, 1.607, 1.98, 0.067, 0.028, brushed);
  // The marked aisle bends to the opening between the first two
  // fenders. Keep the whole threshold inboard of their rubbing strips.
  const gate = fx - 13,
    turn = toeZ - (4 * s) / c;
  for (const side of [-1, 1]) {
    const offset = side * 1.33;
    const along = (-4 + offset + s * -offset) / c;
    const corner = toeZ + along * s - c * offset;
    path((along + 2.3) / 2, -offset, 1.575, along - 2.3, 0.194, 0.042, faded);
    add(
      gate + offset,
      1.576,
      (corner + face - 0.98) / 2,
      0.194,
      0.044,
      face - 0.98 - corner,
      faded,
    );
  }
  add(gate, 1.577, face - 0.46, 2.85, 0.048, 0.88, 0x495962);
  add(gate, 1.609, face - 0.15, 2.85, 0.041, 0.24, yellow);
  for (let i = -4; i <= 4; i++)
    add(
      gate + i * 0.304,
      1.609,
      face - 0.584,
      0.172,
      0.038,
      0.39,
      yellow,
      0.34,
    );
  add(gate, 1.574, turn + 0.79, 0.146, 0.039, 0.72, faded);
  for (const side of [-1, 1])
    add(
      gate + side * 0.181,
      1.579,
      turn + 0.991,
      0.14,
      0.044,
      0.56,
      faded,
      side * 0.8,
    );

  // Ticket readers and overhead direction arrow at the level landing.
  for (const side of [-1, 1]) {
    const dx = x + 10 * c - side * 1.96 * s,
      dz = z + 10 * s + side * 1.96 * c;
    add(dx, 4.79, dz, 0.12, 3, 0.12, iron, a);
    add(dx - 0.4 * c, 3.86, dz - 0.4 * s, 0.36, 1.12, 0.38, iron, a);
    add(dx - 0.4 * c, 4.46, dz - 0.4 * s, 0.33, 0.09, 0.34, yellow, a);
  }
  add(x + 10 * c, 6.17, z + 10 * s, 0.19, 0.76, 4.22, 0x17527a, a);
  add(x + 10 * c, 5.81, z + 10 * s, 0.21, 0.078, 4.25, yellow, a);
  for (let i = 0; i < 5; i++)
    add(
      x + 9.89 * c,
      6.35 - i * 0.083,
      z + 9.89 * s,
      0.045,
      0.088,
      i < 2 ? 0.09 : 0.59 - 0.2 * (i - 2),
      0xf8f6eb,
      a,
    );
  const grade = (1.555 - 3.31) / (end - start);
  function member(
    u: number,
    offset: number,
    v: number,
    width: number,
    h: number,
    depth: number,
    paint: number,
    slope = grade,
  ) {
    add(
      x + c * u - s * v,
      3.31 + (u - start) * grade + offset,
      z + s * u + c * v,
      width * Math.hypot(1, slope),
      h,
      depth,
      paint,
      a,
      -6,
      Math.atan(slope),
    );
  }

  const run = end - start,
    mid = (start + end) / 2,
    pitch = run / 8;
  member(mid, -0.15, 0, run, 0.3, 4.6, alloy);
  member(mid, 3.46, 0, run, 0.17, 5.12, 0x58666b);
  for (let j = 0; j <= 8; j++) {
    const u = start + pitch * j;
    member(u, 3.26, 0, 0.17, 0.25, 4.64, iron, 0);
    member(u, 3.566, 0, 0.081, 0.056, 5.09, 0x869394);
    if (j % 2 === 1) member(u, 3.09, 0, 0.23, 0.12, 2.46, 0xe9e2ca, 0);
    for (const side of [-1, 1]) {
      const edge = side * 2.2;
      member(u, 1.61, edge, 0.16, 3.56, 0.17, iron, 0);
      member(u, 0.13, edge, 0.31, 0.26, 0.24, 0x727b7a, 0);
      if (j === 8) continue;
      const center = u + pitch / 2;
      member(
        center,
        2.48,
        edge,
        pitch,
        0.13,
        0.13,
        iron,
        grade + ((j % 2 ? 1 : -1) * 1.5) / pitch,
      );
      member(
        center,
        0.56,
        edge,
        pitch,
        0.08,
        0.09,
        alloy,
        grade + (j % 2 ? -1 : 1) / pitch,
      );
    }
  }
  for (const side of [-1, 1]) {
    member(mid, -0.15, side * 2.31, run, 0.36, 0.15, iron);
    for (const y of [1.73, 3.19])
      member(mid, y, side * 2.2, run, 0.17, 0.22, iron);
    for (const y of [0.52, 1.07])
      member(mid, y, side * 2.13, run, 0.074, 0.09, alloy);
    member(mid, 0.018, side * 1.91, run, 0.032, 0.13, yellow);
    member(mid, 3.46, side * 2.55, run, 0.23, 0.1, alloy);
    const v = side * 2.2;
    // Return the landing rails to the existing edge posts on the pier.
    const hinge = (7.2 - c * v) / s;
    const corner = x + c * hinge - s * v;
    const post = side < 0 ? 21534 : 21514;
    for (const y of [3.85, 4.42]) {
      const u = (hinge + start) / 2;
      add(
        x + c * u - s * v,
        y,
        z + s * u + c * v,
        start - hinge,
        0.11,
        0.1,
        iron,
        a,
      );
      add(
        (corner + post) / 2,
        y,
        -4359.8,
        Math.abs(corner - post),
        0.1,
        0.1,
        iron,
      );
    }
    add(corner, 3.87, -4359.8, 0.16, 1.19, 0.16, iron);
    add(
      x + c * 17.8 - s * v,
      1.06,
      z + s * 17.8 + c * v,
      0.62,
      3.8,
      0.62,
      iron,
      a,
    );
  }

  for (const u of [-16.6, 1, 8, 16.6]) {
    const mast = fx + u;
    add(mast, 3.54, fz - 3.84, 0.84, 9.21, 0.84, iron);
    add(mast, 8.21, fz - 3.84, 0.91, 0.21, 0.91, 0xdddcd1);
    add(mast, 1.84, fz - 3.84, 1.26, 0.58, 1.26, 0x565857);
    for (let i = 0; i < 9; i++)
      add(
        mast,
        2.48 + i * 0.5,
        fz - 3.41,
        i % 2 ? 0.18 : 0.36,
        0.07,
        0.048,
        alloy,
      );
  }
  for (const u of [-16, -10, -4, 2, 8, 14, 16.8]) {
    add(fx + u, 1.01, face, 0.89, 1.82, 0.36, rubber);
    add(fx + u, 1.95, face, 0.91, 0.13, 0.38, yellow);
    add(fx + u, 1.72, face - 0.53, 0.24, 0.36, 0.23, iron);
    add(fx + u, 1.91, face - 0.53, 0.65, 0.11, 0.19, iron);
  }
  add(fx, 1.01, face, length, 0.49, 0.24, rubber);
  add(fx, 1.57, face - 0.97, length, 0.03, 0.13, yellow);
  for (const u of [-15, 13]) {
    add(fx + u, 2.21, fz - 2, 1.16, 1.33, 0.84, 0xdadbd3);
    add(fx + u, 2.91, fz - 2, 1.27, 0.13, 0.96, iron);
    for (let j = 0; j < 4; j++)
      add(fx + u, 1.84 + j * 0.09, fz - 1.57, 0.82, 0.046, 0.04, iron);
  }
}
