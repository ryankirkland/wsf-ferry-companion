import type { boxes } from "./boxes";

type Add = ReturnType<typeof boxes>["add"];
const steel = 0x415957,
  edge = 0x677d79,
  iron = 0x293334,
  zinc = 0xb1b9b6,
  yellow = 0xe4ab38;

function sheave(add: Add, z: number) {
  const y = 15.6;
  for (let i = 0; i < 16; i++) {
    const a = (i * Math.PI) / 8;
    add(
      21472,
      y + 0.71 * Math.sin(a),
      z + 0.71 * Math.cos(a),
      0.34,
      0.16,
      0.3,
      yellow,
      a + Math.PI / 2,
      -1,
    );
    if (i % 2 === 0)
      add(
        21472,
        y + 0.35 * Math.sin(a),
        z + 0.35 * Math.cos(a),
        0.18,
        0.104,
        0.71,
        0xb48b3d,
        a,
        -1,
      );
  }
  add(21472, y, z, 1.76, 0.34, 0.34, iron);
  for (const side of [-1, 1]) {
    add(21472 + side * 0.7, 15.39, z, 0.22, 0.62, 0.68, edge);
    add(21472, 9.83, z + side * 0.71, 0.069, 11.54, 0.069, iron);
  }
}

// Steelwork proportions inferred from water-facing loading photographs.
// The apron is at 3.55 m, with two open bracing bays above the pile cap.
export function transferTower(
  add: Add,
  z: number,
  slip: number,
  includeRoad = true,
) {
  for (const side of [-1, 1]) {
    const v = z + side * 9.5;
    for (const x of [21470.4, 21473.6]) {
      for (const dz of [-1.82, 1.82]) {
        add(x, 1, v + dz, 0.97, 6, 0.97, iron);
        add(x, 9.1, v + dz, 0.34, 10.8, 0.32, steel);
        add(x, 9.1, v + dz, 0.41, 10.8, 0.11, edge);
      }
      for (const y of [6.52, 11.72]) {
        for (const dir of [-1, 1]) {
          add(
            x + 0.08 * dir,
            y,
            v,
            0.14,
            0.19,
            6.35,
            steel,
            dir * Math.atan2(5.2, 3.64),
            -1,
          );
          add(
            21472,
            y,
            v + Math.sign(x - 21472) * 1.82 + dir * 0.08,
            6.11,
            0.19,
            0.15,
            steel,
            dir * Math.atan2(5.2, 3.2),
            -3,
          );
        }
        add(x, y, v, 0.37, 0.64, 0.54, edge);
        add(x, y + 2.6, v, 0.38, 0.26, 3.94, steel);
      }
    }
    add(21472, 3.38, v, 5.2, 1.14, 4.45, 0x99978c);
    add(21472, 3.94, v, 5.24, 0.14, 4.49, 0xb5afa1);
    // Keep a slot between the beams for the wire falls and wheel rim.
    for (const dir of [-1, 1]) {
      const x = 21472 + dir * 1.2;
      add(x, 14.34, v, 1.8, 0.59, 4.35, steel);
      add(x, 14.78, v, 1.35, 0.61, 4.35, edge);
      add(21472, 14.59, v + dir * 2.01, 1.21, 0.94, 0.32, steel);
    }
    // Mounts and exposed fixings below the sheave shafts.
    for (const offset of [-1.82, 1.82]) {
      add(21470.15, 13.96, v + offset, 0.24, 0.91, 0.62, iron);
      for (const row of [13.69, 14.18])
        for (const col of [-0.19, 0.19])
          add(21470.01, row, v + offset + col, 0.082, 0.085, 0.085, zinc);
    }
    add(21470.73, 14.98, v, 1.18, 0.32, 4.28, steel);
    // Transom carries the traffic signal on the inside of each tower.
    add(21472, 9.17, v - side * 1.82, 3.41, 0.26, 0.33, steel);
    add(21472, 9.17, v + side * 1.82, 3.41, 0.26, 0.33, steel);
    add(21472, 4.14, v - side * 1.91, 1.01, 0.53, 1.04, steel);
    add(21472, 4.33, v, 1.25, 0.7, 3.38, iron);
    for (const offset of [-0.805, 0.805]) sheave(add, v + offset);
    // Ladder outside the front column, with standoffs and yellow grips.
    const ladder = v + side * 1.55;
    for (const offset of [-0.27, 0.27]) {
      add(21469.97, 9.43, ladder + offset, 0.068, 10.86, 0.068, zinc);
      for (const y of [4.29, 9.12, 14.16])
        add(21470.23, y, ladder + offset, 0.54, 0.08, 0.08, edge);
    }
    for (let i = 0; i < 33; i++)
      add(
        21469.96,
        4.28 + i * 0.32,
        ladder,
        0.078,
        0.058,
        0.59,
        i < 4 ? yellow : zinc,
      );
    for (const offset of [-1.82, 1.82]) {
      const foot = v + offset;
      add(21470.4, 4.075, foot, 0.88, 0.135, 0.79, iron);
      for (const delta of [-0.27, 0.27])
        add(21470.08, 4.17, foot + delta, 0.094, 0.14, 0.094, zinc);
      add(21469.3, 2.29, foot, 0.39, 3.47, 0.64, iron);
      for (const y of [1.28, 2.51, 3.62])
        add(21469.07, y, foot, 0.1, 0.13, 0.44, edge);
    }
    add(21469.83, 9.65, z + side * 7.36, 0.94, 1.68, 0.89, iron);
    signal(add, 21469.36, 10.04, z + side * 7.36, 0xf44323);
    if (!includeRoad) continue;
    add(21532.5, 4.02, z + side * 7.24, 75, 0.92, 0.47, 0x999890);
    add(21476.12, 3.76, z + side * 7.23, 38, 0.43, 0.42, yellow);
    add(21476.12, 4.41, z + side * 7.23, 38, 0.116, 0.13, yellow);
    for (let j = 0; j < 19; j++)
      add(21457.6 + j * 2, 4.16, z + side * 7.23, 0.11, 0.6, 0.11, edge);
  }
  add(21472, 14.58, z, 2.9, 0.81, 14.82, steel);
  add(21472, 15.02, z, 3.23, 0.13, 14.82, edge);
  for (const x of [21470.46, 21473.54]) {
    for (let j = -9; j <= 9; j++)
      add(x, 15.69, z + j * 1.29, 0.066, 1.34, 0.066, edge);
    for (const y of [15.43, 15.87, 16.35])
      add(x, y, z, 0.065, y === 16.35 ? 0.069 : 0.042, 23.4, edge);
  }
  add(21470.35, 15.69, z - 3.7, 0.16, 2.02, 1.75, 0xe6e4d8);
  const mark = (v: number, y: number, d: number, h: number, a = 0) =>
    add(21470.22, 15.69 + y, z - 3.7 + v, 0.12, h, d, 0x182025, a, -1);
  if (slip === 1) {
    mark(0.04, 0, 0.21, 1.38);
    mark(-0.14, 0.52, 0.46, 0.2, 0.59);
    mark(0, -0.61, 0.71, 0.17);
  } else {
    for (const y of [-0.59, 0, 0.59]) mark(0, y, 0.91, 0.19);
    mark(0.36, 0.3, 0.19, 0.61);
    mark(slip === 2 ? -0.36 : 0.36, -0.3, 0.19, 0.61);
  }
  add(21470.19, 15.65, z, 0.53, 1.58, 0.73, iron);
  signal(add, 21469.93, 16.02, z, 0xf32b15);
  signal(add, 21469.93, 15.3, z, 0x21413c);
  if (!includeRoad) return;
  add(21469.5, 3.575, z, 24, 0.04, 0.19, 0xe6e3d6);
  for (let j = -17; j <= 17; j++)
    add(21464, 3.61, z + j * 0.39, 0.19, 0.033, 0.22, yellow, -0.38);
}

function signal(add: Add, x: number, y: number, z: number, color: number) {
  for (let j = 0; j < 10; j++)
    add(x - 0.05, y, z, 0.135, 0.065, 0.408, color, (j * Math.PI) / 10, -1);
  add(x - 0.19, y + 0.26, z, 0.42, 0.056, 0.55, iron);
  for (const side of [-1, 1])
    add(
      x - 0.13,
      y + 0.15,
      z + side * 0.23,
      0.32,
      0.065,
      0.24,
      iron,
      -side * 0.91,
      -1,
    );
}
