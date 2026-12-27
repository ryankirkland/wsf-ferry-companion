import type { boxes } from "./boxes";
type Add = ReturnType<typeof boxes>["add"];

const trim = 0xd0cec1,
  slate = 0x444e53,
  steel = 0x666c69,
  cedar = 0x935537;

// The deck ties into the north wall of Pier 59. Use the same
// offshore datum for its landward end and the saltwater habitats.
export function aquarium(
  { anchored }: ReturnType<typeof boxes>,
  plantings: number[],
) {
  const add = anchored(20700, -4500);
  add(21198, 2.87, -5091, 61, 0.72, 57, 0x87847c);
  for (let i = 0; i <= 9; i++) {
    const z = -5064 - 6 * i;
    for (const x of [21169, 21193, 21226])
      add(x, 0.96, z, 0.81, 3.77, 0.81, 0x595149);
    add(21168, 3.8, z, 0.12, 1.2, 0.12, trim);
  }
  for (const y of [3.63, 4.33]) add(21168, y, -5091, 0.1, 0.1, 54.2, trim);
  for (const x of [21192, 21222]) {
    add(x, 3.13, -5061, 7.4, 0.4, 4.1, steel);
    add(x, 6.91, -5061, 7.4, 0.41, 4.1, cedar);
    for (const side of [-1, 1])
      add(x + side * 3.5, 5, -5061, 0.2, 3.74, 4, slate);
  }
  // Nested concrete galleries and the bowed end of the southern pool.
  gallery(add, 21189, -5099, 12.1, 3.21, 7.9);
  // Recess the upper rim behind a covered promenade.
  for (let i = 0; i < 20; i++) {
    const a = (i * Math.PI) / 10;
    const u = Math.sin(a),
      v = Math.cos(a);
    add(21189 - 10.8 * u, 7.88, -5099 + 10.8 * v, 4.07, 0.31, 3.6, 0x8e8172, a);
    if (i >= 3 && i <= 8) {
      add(21189 - 13.1 * u, 6.4, -5099 + 13.1 * v, 4.4, 0.4, 2.53, slate, a);
      add(21189 - 14 * u, 4.8, -5099 + 14 * v, 0.19, 3.34, 0.19, steel, a);
    }
  }
  add(21189, 6.51, -5099, 12, 6.68, 11.4, 0x585e48);
  for (let j = 0; j < 7; j++)
    plantings.push(
      21189 + 4.7 * Math.sin(j),
      -5099 + 4.7 * Math.cos(j),
      9.48,
      3.3 + Math.sin(j * 8),
    );
  gallery(add, 21189, -5099, 9.4, 7.9, 10.05);
  gallery(add, 21184.5, -5081, 5.6, 3.21, 9.36);
  add(21184.5, 6.27, -5072.5, 11.2, 6.18, 17, 0xb9b4a5);
  add(21184.5, 9.5, -5072.5, 11.52, 0.31, 17.2, steel);
  add(21209, 5.68, -5082, 36, 5, 35, 0x776455);
  add(21209, 8.64, -5082, 37, 1.08, 36, 0x706963, 0, 0, -0.91);
  add(21204, 6.8, -5105, 31, 7.17, 12, cedar, 0.724);
  add(21204, 11.14, -5105, 32, 1.59, 13.5, slate, 0.724, 0, -0.86);
  for (let i = -3; i <= 3; i++) {
    const t = i * 4.32;
    add(
      21204 + 0.749 * t - 3.98,
      7.87,
      -5105 + 0.662 * t + 4.5,
      3.98,
      3.2,
      0.31,
      0x344149,
      0.724,
    );
  }
  pavilion(add);
}

function gallery(
  add: Add,
  x: number,
  z: number,
  r: number,
  base: number,
  top: number,
) {
  // Chords share end points, with a continuous coping course above.
  const n = 20,
    span = 2 * r * Math.tan(Math.PI / n);
  for (let j = 0; j < n; j++) {
    const a = (j * 2 * Math.PI) / n;
    const u = x - r * Math.sin(a),
      v = z + r * Math.cos(a);
    add(
      u,
      (top + base) / 2,
      v,
      span + 0.14,
      top - base,
      0.58,
      j % 3 === 1 ? 0xb3aa99 : 0xb8b2a6,
      a,
    );
    add(u, top, v, span + 0.24, 0.29, 0.88, trim, a);
    if (j % 2 === 0)
      add(
        u - 0.32 * Math.sin(a),
        top - 1.19,
        v + 0.32 * Math.cos(a),
        0.66,
        0.64,
        0.23,
        slate,
        a,
      );
  }
}

// Ocean Pavilion's curved timber screen fronts the elevated public walk.
function pavilion(add: Add) {
  add(21234, 7.87, -5128, 57, 10, 29, 0x564d45, 0.976);
  add(21234, 13.1, -5128, 58, 0.82, 30, trim, 0.976);
  const outline = [
    [21221, -5161],
    [21211, -5148],
    [21209, -5141],
    [21210, -5131],
    [21215, -5123],
    [21246, -5095],
  ] as const;
  for (let i = 1; i < outline.length; i++) {
    const [x, z] = outline[i - 1]!,
      [x1, z1] = outline[i]!;
    const dx = x1 - x,
      dz = z1 - z,
      a = Math.atan2(dz, dx),
      len = Math.hypot(dx, dz);
    const cx = x + dx / 2,
      cz = z + dz / 2;
    add(cx, 8.12, cz, len + 0.21, 9.75, 0.53, 0x50443e, a);
    add(
      cx + (dz / len) * 5,
      13.15,
      cz - (dx / len) * 5,
      len + 0.41,
      0.87,
      12,
      trim,
      a,
    );
    const n = Math.ceil(len / 0.96);
    for (let k = 0; k < n; k++) {
      const t = (k + 0.5) / n;
      add(
        x + t * dx - (dz / len) * 0.33,
        9.31,
        z + t * dz + (dx / len) * 0.33,
        0.69,
        6.94,
        0.54,
        k % 3 ? 0xaf6943 : 0xc68151,
        a,
      );
    }
  }
}
