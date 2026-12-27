import { minersLanding } from "./pier57";
import type { boxes } from "./boxes";
export function landmarks(add: ReturnType<typeof boxes>["add"]) {
  // Columbia Center's stepped dark volumes and the Space Needle's flared saucer.
  for (let j = 0; j < 3; j++)
    add(
      22138 + j * 14,
      146 - j * 6,
      -4749 + j * 12,
      39,
      294 - j * 12,
      38,
      0x152331,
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
  minersLanding(add);
  // Smith Tower lantern and the Great Wheel on Pier 57. Negative facade
  // values rotate a strut in the vertical plane instead of in plan.
  add(22068, 84, -4450, 19, 45, 19, 0xe1d7c4, 0.97, 1);
  add(22068, 122, -4450, 21, 32, 21, 0xe1d7c4, 0.97, 0, 0.95);
  const steel = 0xf7f7f2,
    axle = 31.15;
  for (let j = 0; j < 42; j++) {
    const angle = (j * Math.PI) / 21;
    const dy = Math.sin(angle),
      dz = Math.cos(angle);
    const y = axle + 25 * dy,
      z = -4910 + 25 * dz;
    // A pair of rings connected at each suspended cabin. A single
    // hoop disappears edge-on from the Colman Dock approach.
    // Styles 12 and 13 carry the suspension angle in the heading
    // slot. They follow the ring but remain upright at every angle.
    add(21258, y, z, 5.34, 0.15, 0.17, steel, angle, 13);
    // The gondola hangs from its pivot with a short exposed yoke.
    // Tucked corners let daylight show between adjacent pods.
    const glass = j === 0 ? 0x151b20 : 0x253746;
    add(21258, y - 0.26, z, 0.63, 0.43, 0.58, 0x9b9e9b, angle, 13);
    add(21258, y - 0.49, z, 2.04, 0.15, 1.68, steel, angle, 13);
    add(21258, y - 0.68, z, 2.23, 0.29, 1.94, glass, angle, 12, 0.13);
    add(21258, y - 1.29, z, 2.32, 0.97, 2.13, glass, angle, 12);
    add(21258, y - 1.91, z, 2.21, 0.32, 1.94, glass, angle, 12);
    add(21258, y - 2.09, z, 2.41, 0.12, 1.86, steel, angle, 13);
    add(21258, y - 2.21, z, 1.92, 0.14, 1.55, 0x9ea9ac, angle, 13);
    for (const side of [-1, 1]) {
      add(
        21258 + side * 1.168,
        y - 1.3,
        z,
        0.048,
        1.02,
        0.058,
        0xb0b5b1,
        angle,
        13,
      );
      for (const edge of [-1, 1])
        add(
          21258 + side * 1.125,
          y - 1.3,
          z + edge * 0.97,
          0.079,
          1.43,
          0.072,
          0xe7e4da,
          angle,
          13,
        );
    }
    for (const side of [-1, 1]) {
      const x = 21258 + side * 2.46;
      add(x, y, z, 0.26, 3.81, 0.28, steel, angle, -7);
      if (j % 2 === 0)
        add(
          x,
          axle + 12.5 * dy,
          -4910 + 12.5 * dz,
          0.145,
          0.16,
          25,
          steel,
          angle,
          -7,
        );
    }
  }
  // The axle is a horizontal cylinder seen nearly end-on.
  for (let i = 0; i < 12; i++)
    add(21258, axle, -4910, 10.7, 3.12, 0.46, steel, (i * Math.PI) / 12, -1);
  for (const side of [-1, 1])
    for (const leg of [-1, 1])
      add(
        21258 + side * 4.69,
        17.06,
        -4910 + leg * 5.49,
        1.25,
        30.94,
        1.28,
        steel,
        leg * 0.38,
        -1,
      );
}
