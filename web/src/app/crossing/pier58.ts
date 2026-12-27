import type { boxes } from "./boxes";
import { extrude } from "./sections";
type District = ReturnType<typeof boxes>;

// Simplified OSM way 1155067802, metres from the northwest corner.
// The indentation leaves the water opening beside the climbing tower.
const outline = [
  [0, 0],
  [5, 0],
  [11, 7],
  [4, 7],
  [4, 21],
  [12, 21],
  [32, 47],
  [42, 47],
  [80, 107],
  [0, 106],
] as const;
export function pier58(
  { anchored }: District,
  walls: number[],
  plantings: number[],
) {
  const add = anchored(20700, -4500);
  const steel = 0x616664,
    stone = 0xc6bfb1,
    wood = 0x926746;
  extrude(
    walls,
    20700,
    -4500,
    [
      [
        2.78,
        3.54,
        stone,
        "deck",
        outline.map(([x, z]) => [(592 + x) * 10, (z - 532) * 10]),
        [
          0, 1, 3, 1, 2, 3, 0, 3, 4, 0, 4, 9, 4, 5, 9, 5, 6, 9, 6, 7, 9, 7, 8,
          9,
        ],
      ],
    ],
    stone,
  );
  for (let i = 0; i < outline.length; i++) {
    if (i === 7 || i === 8) continue;
    const [u, v] = outline[i]!,
      [a, b] = outline[(i + 1) % outline.length]!;
    const angle = Math.atan2(b - v, a - u),
      length = Math.hypot(a - u, b - v);
    const x = 21292 + u - 0.23 * Math.sin(angle),
      z = -5032 + v + 0.23 * Math.cos(angle);
    for (const y of [4.06, 4.65])
      add(
        x + (a - u) * 0.5,
        y,
        z + (b - v) * 0.5,
        length,
        0.09,
        0.095,
        steel,
        angle,
      );
    const count = Math.ceil(length / 2.7);
    for (let j = 0; j < count; j++) {
      const t = j / count;
      add(
        x + (a - u) * t,
        4.1,
        z + (b - v) * t,
        0.11,
        1.17,
        0.11,
        steel,
        angle,
      );
    }
  }
  for (let i = 0; i < 14; i++) {
    const z = -5029 + i * 7.78;
    const span =
      z < -5011
        ? 3
        : z < -4985
          ? 12 + 0.76 * (z + 5011)
          : 41 + 0.63 * (z + 4985);
    add(21292 + span / 2, 2.58, z, span, 0.45, 0.83, 0x686664);
    for (let k = 1.3; k < span; k += 8.1) {
      add(21292 + k, 0.52, z, 0.79, 3.97, 0.79, 0x353738);
      add(21292 + k, 2.13, z, 1.27, 0.47, 1.23, 0x817e76);
    }
  }
  add(21312, 3.88, -4938, 30, 0.7, 8, stone);
  add(21312, 4.25, -4938, 29.7, 0.12, 7.8, 0x728950);
  for (let j = 0; j < 11; j++) {
    const x = 21300 + 5.83 * (j % 6),
      z = -4954 - Math.floor(j / 6) * 8.5 + 1.2 * Math.sin(j * 32);
    add(x, 3.85, z, 4.4, 0.63, 3.52, wood);
    add(x, 4.18, z, 4.07, 0.13, 3.14, 0x526349);
    plantings.push(x, z, 4.22, 4.4 + 3.5 * Math.sin(2.4 * j) ** 2);
  }
  for (let i = 0; i < 5; i++) {
    add(21300 + 5 * i, 3.85, -4945, 3.6, 0.63, 1.22, stone);
    add(21300 + 5 * i, 4.21, -4945, 3.68, 0.12, 1.25, wood);
  }
  // Slatted jelly bell, timber legs and play surface inside way 1417461575.
  add(21303.2, 3.556, -4996, 13.9, 0.06, 19, 0x4797b0);
  for (let i = 0; i < 24; i++) {
    const a = (i * Math.PI) / 12;
    for (let j = 0; j < 4; j++) {
      const r = [1.84, 1.77, 1.41, 0.78][j]!;
      add(
        21303 + r * Math.cos(a),
        8.18 + j * 0.84,
        -4996 + r * Math.sin(a),
        0.25,
        0.97,
        0.215 * r,
        0xe4ddc8,
        a,
        0,
        0.18,
      );
    }
    if (i % 4 === 0)
      add(
        21303 + 1.09 * Math.cos(a),
        5.7,
        -4996 + 1.09 * Math.sin(a),
        0.3,
        4.37,
        0.31,
        wood,
        a,
      );
  }
  for (let j = 0; j < 3; j++)
    add(
      21303,
      8.12 + j,
      -4996,
      3.14 - j * 0.66,
      1.37,
      3.14 - j * 0.66,
      0x8f8780,
      0,
      0,
      0.32,
    );
  add(21303, 7.83, -4996, 2.68, 0.32, 2.68, wood);
  add(21303, 5.76, -4992.7, 0.87, 0.68, 6.4, 0xc4c5bf, -0.7, -1);
  for (let i = 0; i < 7; i++)
    add(
      21298 + 1.45 * i,
      4.63,
      -5004,
      0.23,
      2.48 + 0.48 * Math.sin(i * 4),
      0.25,
      0x478584,
    );
}
