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
  // The two faces match underPark() in the ocean and land shaders.
  for (const [dx, dz] of [
    [-37, -47],
    [38, 60],
  ] as const) {
    add(
      21334 + dx / 2,
      1.22,
      -4985 + dz / 2,
      Math.hypot(dx, dz) + 0.23,
      4.57,
      1.12,
      0x625e57,
      Math.atan2(dz, dx),
    );
  }
  add(21294.5, 1.22, -5032, 5.7, 4.57, 1.12, 0x625e57);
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
  jellyBell(walls);
  for (const x of [-0.82, 0.82]) {
    for (const sign of [-1, 1]) {
      add(
        21303 + x,
        5.73,
        -4996 + 1.22 * sign,
        0.38,
        4.63,
        0.33,
        wood,
        0.19 * sign,
        -1,
      );
    }
  }
  // Two bent timber arches straddle the climbing net.
  for (let i = 0; i < 14; i++) {
    const a = (Math.PI * (i + 0.5)) / 14;
    const h = 2.49 * Math.sin(a),
      z = -5003 + 2.49 * Math.cos(a);
    for (const x of [21298, 21300.25]) {
      add(x, 3.58 + h, z, 0.21, 0.61, 0.18, 0xd0ac7a, a, -1);
      add(x, 3.58 + h * 0.5, z, 0.069, h, 0.064, 0x2a5556);
    }
    add(21299.125, 3.58 + h * 0.82, z, 2.35, 0.075, 0.095, 0x306863);
  }
  for (let j = 0; j < 6; j++)
    add(
      21303,
      7.77 + j * 0.003,
      -4996,
      4.94,
      0.29,
      1.33,
      wood,
      (j * Math.PI) / 6,
    );
  add(21303, 5.76, -4992.7, 0.87, 0.68, 6.4, 0xc4c5bf, -0.7, -1);
  for (let i = 0; i < 7; i++)
    add(
      21301 + 1.24 * i,
      4.63,
      -5004,
      0.23,
      2.48 + 0.48 * Math.sin(i * 4),
      0.25,
      0x478584,
    );
}

// Sweep open strips around the climbing bell. The section buffer
// carries world positions and a common offshore elevation anchor.
function jellyBell(mesh: number[]) {
  const profile = [
    [7.67, 2.42],
    [8.33, 2.69],
    [9.03, 2.63],
    [9.94, 2.25],
    [10.6, 1.65],
    [11.03, 0.86],
    [11.17, 0],
  ] as const;
  const pitch = (Math.PI * 2) / 36;
  for (let i = 0; i < 36; i++) {
    const a = i * pitch;
    function vertex(index: number, side: number) {
      const [y, r] = profile[index]!;
      const angle = a + side * pitch * 0.39;
      const shade = 0.78 + index * 0.04;
      mesh.push(
        21303 + r * Math.cos(angle),
        y,
        -4996 + r * Math.sin(angle),
        0.96 * shade,
        0.91 * shade,
        0.82 * shade,
        Math.cos(a),
        Math.sin(a),
        0,
        -1,
        11.17,
        7.67,
        20700,
        -4500,
      );
    }
    for (let j = 1; j < profile.length; j++) {
      vertex(j - 1, -1);
      vertex(j, -1);
      vertex(j - 1, 1);
      if (j < profile.length - 1) {
        vertex(j - 1, 1);
        vertex(j, -1);
        vertex(j, 1);
      }
    }
  }
}
