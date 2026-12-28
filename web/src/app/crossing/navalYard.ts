import type { boxes } from "./boxes";
import { navalShips } from "./navalShips";
type Add = ReturnType<typeof boxes>["add"];
const green = 0x467966,
  trim = 0x78a28c,
  iron = 0x37484b,
  silver = 0xb0b8b6,
  safety = 0xdc983f;

// Local coordinates along the jib, up and across. Brace endpoints stay on
// their chords when a crane slews or changes boom elevation.
function frame(add: Add, x: number, z: number, angle: number) {
  const c = Math.cos(angle),
    s = Math.sin(angle);
  function part(
    u: number,
    y: number,
    v: number,
    w: number,
    h: number,
    d: number,
    col: number,
    tilt = 0,
  ) {
    add(
      x + c * u - s * v,
      y,
      z + s * u + c * v,
      w,
      h,
      d,
      col,
      angle,
      tilt ? -6 : 0,
      tilt,
    );
  }
  function bar(
    u: number,
    y: number,
    end: number,
    top: number,
    v: number,
    r: number,
    col: number,
  ) {
    part(
      (u + end) / 2,
      (y + top) / 2,
      v,
      Math.hypot(end - u, top - y),
      r,
      r,
      col,
      Math.atan2(top - y, end - u),
    );
  }
  return { part, bar };
}

function hammerhead(add: Add) {
  const x = -404,
    z = 501;
  // Four braced tower faces below the revolving house.
  for (const angle of [0, Math.PI / 2]) {
    const { part, bar } = frame(add, x, z, angle);
    for (const side of [-1, 1]) {
      const v = side * 10;
      if (!angle) {
        for (const end of [-10, 10]) {
          part(end, 6, v, 5, 6, 5, 0x89877d);
          part(end, 30, v, 2.6, 46, 2.6, green);
        }
      }
      for (let i = 0; i < 4; i++) {
        const y = 8 + 11 * i;
        part(0, y, v, 21, 1.35, 1.35, trim);
        bar(-10, y, 10, y + 11, v, 0.99, green);
        bar(10, y, -10, y + 11, v, 0.99, green);
      }
    }
  }
  const slew = 1.37;
  const { part, bar } = frame(add, x, z, slew);
  part(0, 52, 0, 26, 4, 25, green);
  part(0, 55, 0, 19, 3, 19, iron);
  part(0, 57, 0, 28, 2.6, 22, trim);
  for (const side of [-1, 1]) {
    const v = side * 8;
    for (const y of [59, 72]) part(11, y, v, 112, 1.65, 1.5, green);
    part(11, 58, v, 113, 0.66, 2.9, trim);
    for (let i = 0; i <= 14; i++) {
      const u = -45 + 8 * i;
      part(u, 65.5, v, 1.1, 13, 1.2, green);
      if (i < 14)
        bar(u, i % 2 ? 72 : 59, u + 8, i % 2 ? 59 : 72, v, 0.93, trim);
    }
    for (const u of [-18, 48]) {
      part(u, 73.6, v * 0.56, 8, 2.6, 6, iron);
      part(u, 74.9, v * 0.56, 7, 0.5, 5, silver);
    }
  }
  for (const u of [-18, 48]) {
    add(
      x + Math.cos(slew) * u - Math.sin(slew) * 4.48,
      75.55,
      z + Math.sin(slew) * u + Math.cos(slew) * 4.48,
      1.1,
      0.9,
      1.1,
      0xff4221,
      0,
      20,
    );
  }
  for (const offset of [-10, 10])
    add(x + offset, 51, z + 10, 1.4, 0.8, 1.6, 0xffdfac, 0, 20);
  part(-34, 65, 0, 21, 14, 15, 0x5e776b);
  part(-34, 72.5, 0, 22, 1, 18, trim);
  part(-34, 68, 0, 22, 2.1, 15.5, iron);
  part(11, 58, 0, 111, 0.9, 16, green);
  part(5, 54, 9, 7, 6, 5, trim);
  part(5, 55, 9, 7.2, 2.2, 5.2, iron);
  // Painted number on the outer face of each machinery house panel.
  for (const side of [-1, 1]) {
    const v = 9 * side;
    part(-34, 65, v, 17, 11, 0.65, 0x315f51);
    for (const digit of [0, 1]) {
      const u = -34 + side * (digit * 6 - 3);
      for (const y of [61, 65, 69])
        part(u, y, v + side * 0.4, 4.8, 1, 0.22, 0xe5e5d1);
      for (const dir of [-1, 1]) {
        part(
          u + dir * side * 1.97,
          65 + dir * 2,
          v + side * 0.4,
          1,
          4,
          0.22,
          0xe5e5d1,
        );
        if (digit)
          part(
            u - dir * side * 1.97,
            65 + dir * 2,
            v + side * 0.4,
            1,
            4,
            0.22,
            0xe5e5d1,
          );
      }
    }
    part(11, 60, side * 9.2, 112, 0.34, 0.35, trim);
    for (let i = -45; i <= 67; i += 8)
      part(i, 59, side * 9.2, 0.28, 2, 0.32, trim);
    part(0, 42, side * 11, 23, 0.64, 2.9, green);
  }
  for (const u of [40, 54]) {
    part(u, 57, 0, 6, 2, 11, iron);
    for (const offset of [-1, 1]) part(u + offset, 43, 0, 0.28, 28, 0.32, iron);
    part(u, 29, 0, 3, 3, 3, safety);
    part(u, 27, 0, 1, 2, 1, iron);
  }
}

function portal(
  add: Add,
  x: number,
  z: number,
  yaw: number,
  rise: number,
  paint: number,
) {
  const { part, bar } = frame(add, x, z, yaw);
  for (const v of [-6, 6]) {
    part(0, 5.6, v, 17, 4, 3, iron);
    for (const sign of [-1, 1]) bar(sign * 7, 6, sign * 4, 22, v, 2.6, paint);
    bar(-7, 8, 5, 20, v, 0.84, iron);
  }
  add(
    x + Math.cos(yaw) * 8,
    22,
    z + Math.sin(yaw) * 8,
    2,
    1.3,
    2,
    0xf9d393,
    0,
    20,
  );
  part(0, 22, 0, 17, 3, 16, paint);
  part(0, 25, 0, 12, 3, 12, iron);
  part(-4, 30, 0, 15, 8, 14, paint);
  part(-4, 34.5, 0, 16, 1, 15, silver);
  part(5, 30, 0, 5, 5, 9, 0x273944);
  part(5, 33, 0, 6, 1, 10, paint);
  part(4.8, 27.75, 0, 7, 1.5, 11, paint);
  part(-9, 31, 0, 4, 4, 14.5, iron);
  for (const h of [30, 31, 32]) part(-9, h, 0, 4, 0.34, 14.8, paint);
  for (const u of [4.2, 6.7]) part(u, 30, 0, 0.44, 5.3, 9.4, silver);
  part(-1, 35.3, 3, 3, 1.4, 4, iron);
  const tip = 5 + Math.sqrt(60 ** 2 - rise ** 2);
  for (const side of [-1, 1]) {
    const v = side * 1.9;
    for (const dy of [-2, 2])
      bar(5, 31 + dy, tip, 31 + rise + dy, v, 0.86, paint);
    for (let i = 0; i < 10; i++) {
      const at = 5 + ((tip - 5) * i) / 10,
        y = 31 + (rise * i) / 10,
        dy = i % 2 ? 2 : -2;
      bar(at, y + dy, at + (tip - 5) / 10, y + rise / 10 - dy, v, 0.62, iron);
    }
    bar(-10, 34, -4, 48, v, 0.87, paint);
    bar(-4, 48, 6, 32, v, 0.85, paint);
    bar(-4, 48, tip, 31 + rise, v, 0.32, iron);
  }
  part(tip, 31 + rise, 0, 3, 3, 5, paint);
  part(tip, 31 + rise / 2, 0, 0.34, rise, 0.34, iron);
  part(tip, 30, 0, 1.9, 2.7, 2, safety);
}

// Simplified mapped pier envelopes. Keep the water lanes between them open.
export const navyPiers = [
  [-266, 149, 377, 81],
  [-406, 123, 529, 85],
  [-540, 163, 529, 26],
  [-670, 161, 593, 45],
  [-902, 189, 631, 63],
  [-1234, 610, 912, 85],
  [-1474, 656, 1060, 39],
  [-1671, 655, 829, 37],
  [-1861, 655, 1055, 49],
  [-2058, 731, 1103, 52],
] as const;
const portals = [
  [-273, 202, 1.23, 38, 0xb6b9af],
  [-401, 286, 4.23, 54, 0x637f84],
  [-541, 411, 1.64, 46, 0xc3a068],
  [-672, 236, 2.2, 51, silver],
  [-675, 561, 4.68, 41, 0x888f91],
  [-898, 461, 1.09, 55, 0x759392],
  [-1230, 777, 1.85, 44, 0xb3b7b6],
  [-1476, 927, 4.08, 53, 0x949e9e],
] as const;

export function navalYard(add: Add) {
  for (const [x, start, end, width] of navyPiers) {
    const len = end - start,
      mid = (start + end) / 2;
    add(x, 1.5, mid, width, 5, len, 0x595853);
    add(x, 4, mid, width + 0.6, 0.73, len + 0.6, 0xb4ada0);
    for (const side of [-1, 1]) {
      add(x + side * (width / 2 - 3), 4.45, mid, 0.66, 0.2, len, iron);
      for (let at = end - 4; at > start; at -= 32) {
        add(x + (side * width) / 2, 1.6, at, 1.7, 6, 3, 0x36393a);
        if (side === 1) add(x + width / 2 - 2, 4.91, at, 1.2, 1.3, 1.6, safety);
      }
    }
    for (let dx = 4; dx < width; dx += 8)
      add(x - width / 2 + dx, 1.5, end, 3, 6, 1.4, iron);
    for (let at = start + 38; at < end - 12; at += 88) {
      if (
        (x === -406 && at > 465) ||
        portals.some(
          ([cx, cz]) => Math.abs(x - cx) < 24 && Math.abs(at - cz) < 24,
        )
      )
        continue;
      add(x, 7, at, 9, 5, 16, 0x888e8d);
      add(x, 9.65, at, 10, 0.55, 17, silver);
      add(x + 6, 13, at, 0.58, 18, 0.58, iron);
      add(x + 6, 22, at, 1.7, 1.1, 2.3, 0xffdb96, 0, 20);
    }
  }
  navalShips(add);
  hammerhead(add);
  for (const [x, z, yaw, rise, paint] of portals)
    portal(add, x, z, yaw, rise, paint);
}
