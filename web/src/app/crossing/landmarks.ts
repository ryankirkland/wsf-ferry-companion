import type { boxes } from "./boxes";
export function landmarks(add: ReturnType<typeof boxes>["add"]) {
  // Columbia Center's stepped dark volumes and the Space Needle's flared saucer.
  for (let j = 0; j < 3; j++)
    add(
      22138 + j * 14,
      137 - j * 9,
      -4749 + j * 12,
      39,
      279 - j * 18,
      38,
      0x253441,
      0.97,
      1,
    );
  const enamel = 0xf2eee2;
  add(20746, 70, -6505, 4.1, 143, 4.1, 0x39444b);
  for (let i = 0; i < 3; i++) {
    const angle = (i * Math.PI * 2) / 3;
    for (let j = 0; j < 24; j++) {
      for (const offset of [-1.47, 1.47])
        add(
          20746,
          j * 6 + 3,
          -6505,
          2.31,
          6.01,
          1.16,
          enamel,
          angle,
          -2,
          offset,
        );
      add(20746, j * 6 + 3, -6505, 1.46, 0.86, 3.48, enamel, angle, -2);
    }
  }
  for (const [y, w, h, taper, color] of [
    [31, 22, 4, 0.16, enamel],
    [136, 19, 11, -0.6, enamel],
    [142, 33, 4, -0.28, 0x4d5051],
    [144.4, 43, 0.95, 0, enamel],
    [147, 40, 4.7, -0.13, 0x303e46],
    [150, 46, 1.26, 0.03, enamel],
    [152, 41, 2.8, 0.23, 0x596468],
    [155, 32, 3, 0.68, enamel],
    [159, 10, 5, 0.52, enamel],
    [171.5, 1.66, 25, 0.75, 0x646765],
  ] as const) {
    for (let j = 0; j < 6; j++)
      add(
        20746,
        y,
        -6505,
        w * 0.725,
        h,
        w * 0.725,
        color,
        (j * Math.PI) / 12,
        0,
        taper,
      );
  }
  // Pier 57. Keep a pedestrian margin between the glazed shed and piles.
  add(21323, 2, -4902, 162, 2.7, 45, 0x635749);
  add(21342, 7.5, -4900, 109, 8.4, 27, 0xa05439, 0, 1);
  add(21342, 14.2, -4900, 111, 5.6, 29, 0x504d48, 0, 0, -0.99);
  for (let j = 0; j < 20; j++)
    for (const sign of [-1, 1]) {
      add(21246 + j * 8, 1, -4902 + sign * 22.4, 0.8, 6, 0.8, 0x3a3531);
      add(21246 + j * 8, 5.2, -4902 + sign * 22.4, 0.19, 4, 0.19, 0xf6e8c8);
    }
  // Smith Tower lantern and the Great Wheel on Pier 57. Negative facade
  // values rotate a strut in the vertical plane instead of in plan.
  add(22068, 84, -4450, 19, 45, 19, 0xe1d7c4, 0.97, 1);
  add(22068, 122, -4450, 21, 32, 21, 0xe1d7c4, 0.97, 0, 0.95);
  const steel = 0xe3e4e0;
  for (let j = 0; j < 42; j++) {
    const angle = (j * Math.PI) / 21;
    const dy = Math.sin(angle),
      dz = Math.cos(angle);
    add(21258, 30 + 25 * dy, -4910 + 25 * dz, 2.2, 2.2, 2.2, steel);
    add(21258, 30 + 25 * dy, -4910 + 25 * dz, 0.72, 4.1, 0.7, steel, angle, -1);
    if (j % 2 === 0)
      add(
        21258,
        30 + 12.5 * dy,
        -4910 + 12.5 * dz,
        0.36,
        0.36,
        25,
        steel,
        angle,
        -1,
      );
  }
  for (const side of [-1, 1])
    add(21258, 15, -4910 + side * 6, 2, 32, 1.8, steel, side * 0.38, -1);
}
