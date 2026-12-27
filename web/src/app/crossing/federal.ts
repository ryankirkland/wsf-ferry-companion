import type { boxes } from "./boxes";

// OSM relation 3115653. The Western Avenue side faces the water.
// Keep the whole complex level as the grade climbs toward First.
export function federalOffice({ anchored }: ReturnType<typeof boxes>) {
  const x = 21710,
    z = -4680.5,
    a = -Math.atan(36 / 60);
  const add = anchored(x, z);
  const c = Math.cos(a),
    s = Math.sin(a);
  const brick = 0xb5856a,
    tile = 0xdbcbb2,
    metal = 0x858e8c;
  function part(
    u: number,
    v: number,
    y: number,
    w: number,
    d: number,
    h: number,
    paint: number,
    kind = 0,
  ) {
    add(x + c * u - s * v, y, z + s * u + c * v, w, h, d, paint, a, kind);
  }
  part(0, 0, -1, 69.8, 66.8, 11.2, 0xa29a8d);
  part(0, 0, 4.8, 70.1, 67.1, 0.62, tile);
  function wing(u: number, v: number, w: number, d: number, top: number) {
    part(u, v, (top + 5) / 2, w, d, top - 5, brick, 4);
    part(u, v, top - 0.38, w + 0.17, d + 0.17, 1.05, tile);
    part(u, v, top + 0.18, w + 0.57, d + 0.57, 0.34, tile);
    part(u, v, top + 0.37, w - 0.91, d - 0.91, 0.08, metal);
  }
  // The upper court opens between the deep wings. The raised central
  // pavilion and stepped cap face First Avenue.
  wing(-13.7, 0, 42, 29, 24.1);
  for (const side of [-1, 1]) {
    wing(-7.4, side * 23.85, 54.6, 18.7, 35.3);
    wing(27.35, side * 22, 14.9, 22.4, 24.1);
    wing(27.35, side * 14.35, 15.3, 7.6, 35.55);
    for (const v of [16.2, 31.55]) {
      wing(-32.9, side * v, 4.1, 3.57, 36.45);
    }
  }
  wing(27.05, 0, 16.12, 21.1, 41.2);
  for (let j = 0; j < 4; j++)
    part(27, 0, 41.99 + 0.69 * j, 13 - j * 2.6, 15 - j * 3, 0.72, tile);
  part(27, 0, 49.15, 0.24, 0.24, 9.74, metal);
  // Projecting vertical brick piers, light caps and aluminum panels.
  for (let i = -8; i <= 8; i++) {
    const v = i * 3.78,
      top = Math.abs(i) >= 4 ? 35.3 : 24.1;
    part(-34.94, v, (top + 5) / 2, 0.63, 0.87, top - 5, brick);
    part(-35.14, v, top - 0.83, 0.51, 1.06, 2.33, tile);
    for (let j = 0; j < 4; j++)
      part(-35.29, v, 10.4 + j * 3.57, 0.13, 0.69, 0.94, metal);
    part(-34.98, v, 2.02, 0.46, 2.39, 3.74, 0x41494a);
  }
}
