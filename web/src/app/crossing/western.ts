import type { boxes } from "./boxes";
type District = ReturnType<typeof boxes>;

// OSM courtyard relations omitted from the simple closed-way export.
// Local +X runs southeast along Western and +Z faces the Sound.
export function waterfrontCourts({ anchored }: District) {
  function lot(x: number, z: number, angle: number) {
    const add = anchored(x, z);
    const c = Math.cos(angle),
      s = Math.sin(angle);
    return (
      u: number,
      v: number,
      y: number,
      w: number,
      d: number,
      h: number,
      tint: number,
      kind = 0,
    ) =>
      add(x + c * u - s * v, y, z + s * u + c * v, w, h, d, tint, angle, kind);
  }
  // Waterfront Place. Group the upper apartments behind a stepped
  // parapet and leave a light well above the commercial base.
  const place = lot(21597, -4718, 1.018);
  const stone = 0xc9c6b9,
    glass = 0x415765;
  place(0, 0, 0.1, 66, 33, 9.2, 0x696968);
  place(0, 0, 15.5, 65.9, 32.8, 21.6, stone, 4);
  for (const side of [-1, 1]) {
    place(side * 21, 0, 35.9, 21, 30, 19.2, stone, 4);
    place(side * 21, 0, 46.8, 15, 21, 2.6, 0x97988f);
    place(0, side * 10.1, 34.1, 21, 9.6, 15.8, stone, 4);
    place(side * 21, 0, 45.55, 21.6, 30.6, 0.32, stone);
  }
  for (let i = -5; i <= 5; i++) {
    const u = i * 5.92;
    place(u, 16.55, 2.24, 5.28, 0.55, 4.56, glass, 2);
    place(u, 17.43, 4.62, 5.8, 2.85, 0.25, 0x252c30);
    place(u, 16.38, 15.45, 4.84, 0.81, 21.35, glass, 3);
    const cap = Math.abs(i) > 1 ? 45.35 : 41.99;
    place(u, 14.85, (cap + 26.35) / 2, 4.49, 1.24, cap - 26.35, glass, 3);
  }
  for (let i = 0; i < 12; i++) {
    const y = 4.99 + 3.38 * i;
    place(
      0,
      i < 7 ? 16.74 : 15.34,
      y,
      i < 7 ? 66.39 : 63.41,
      1.13,
      0.62,
      stone,
    );
    if (i >= 7)
      for (const side of [-1, 1])
        place(side * 22.9, 16.14, y + 0.58, 14, 1.3, 0.83, 0x6a7977);
  }
  // Colman Building. Two courts open on the west elevation.
  const colman = lot(21776, -4613, 1.015);
  colman(0, -8.24, 8, 72, 17, 27, 0xa97150, 4);
  for (const [u, w] of [
    [-28, 16],
    [0, 22],
    [28, 16],
  ] as const) {
    colman(u, 8.45, 8, w, 16.45, 27, 0xb47e61, 4);
    colman(u, 8.6, 21.68, w + 0.57, 17, 0.6, 0xd6be99);
    colman(u, 16.64, 4.35, w + 0.43, 0.49, 0.65, 0xddc6ac);
  }
  colman(0, -8.22, 21.66, 72.48, 17.31, 0.55, 0xd6be99);
  // Sanitary Public Market, across Pike Place from the main arcade.
  const market = lot(21459, -5127, 1.01);
  market(0, 0, 2.55, 52.2, 33.3, 16.5, 0xa8745e, 4);
  market(0, 0, 10.94, 52.7, 33.8, 0.32, 0x696762);
  market(0, 17, 3.72, 51.8, 2.26, 0.33, 0x32534d);
}
