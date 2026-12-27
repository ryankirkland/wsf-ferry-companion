import type { boxes } from "./boxes";
import { centerDolphin } from "./dolphin";
import { random } from "./gpu";
import { mooring } from "./marina";
import { transferTower } from "./transferTower";

type Add = ReturnType<typeof boxes>["add"];
const zinc = 0xb6bcb6,
  steel = 0x3e5659,
  pile = 0x453f38,
  concrete = 0x9b998f,
  ochre = 0xe5ac45;
// Align prefabricated spans to their own centreline, including the
// vertical rotations of the sheaves, braces and pitched roofs.
function frame(add: Add, x: number, z: number, a: number): Add {
  const c = Math.cos(a),
    s = Math.sin(a);
  return (u, y, v, w, h, d, color, r = 0, style = 0, roof = 0) => {
    const tilt = style === -1 || style === -3;
    add(
      x + c * u - s * v,
      y,
      z + s * u + c * v,
      w,
      h,
      d,
      color,
      tilt ? a : a + r,
      tilt ? (style === -1 ? -5 : -6) : style,
      tilt ? r : roof,
    );
  };
}

function slip(add: Add, x: number, z: number, number: number) {
  const angle = 0.196,
    span = frame(add, x, z, angle);
  // The tower assembly faces west at Colman Dock. Rotate about its lip.
  const tower = frame(add, x, z, angle + Math.PI);
  transferTower(
    (u, y, v, ...parts) => tower(u - 21457, y, v, ...parts),
    0,
    number,
    false,
  );
  span(-20, 2.9, 0, 40, 1.24, 14.8, steel);
  span(-20, 3.54, 0, 39.96, 0.09, 13.9, 0x686867);
  span(-19, 3.6, 0, 37, 0.034, 0.17, zinc);
  for (const side of [-1, 1]) {
    span(-20, 3.8, side * 7, 40, 0.48, 0.42, ochre);
    span(-20, 4.55, side * 7, 40, 0.105, 0.13, zinc);
    for (let j = 1; j < 40; j += 2)
      span(-j, 4.24, side * 7, 0.1, 0.65, 0.1, steel);
    for (let j = 2; j < 37; j += 6)
      span(-j, 2, side * 6.8, 1.23, 1.57, 0.31, steel);
    for (const u of [7, 20, 33])
      span(-u, 3.62, side * 3.4, 2.3, 0.04, 0.12, zinc);
  }
  // Three lines of guide structures serve the two slips.
  for (const side of number === 1 ? [-1, 1] : [1]) {
    for (const u of [18, 57, 105]) {
      const v = side * 20.5;
      centerDolphin(
        add,
        x + Math.cos(angle) * u - Math.sin(angle) * v,
        z + Math.sin(angle) * u + Math.cos(angle) * v,
        u === 57 ? 29 : 16,
        7,
        angle,
      );
    }
  }
}

function bridge(add: Add) {
  const path = [
    [8593.7, -6791.81],
    [8639, -6748],
    [8655, -6714],
    [8699, -6705],
  ] as const;
  for (let j = 1; j < path.length; j++) {
    const [x, z] = path[j - 1]!,
      [a, b] = path[j]!;
    const l = Math.hypot(a - x, b - z),
      n = Math.ceil(l / 5.8);
    const part = frame(add, x, z, Math.atan2(b - z, a - x));
    part(l / 2, 8.62, 0, l + 0.6, 0.8, 6.4, concrete);
    part(l / 2, 10.75, 0, l + 0.14, 3.46, 5.9, 0x668492, 0, 5);
    part(l / 2, 12.6 + j * 0.04, 0, l + 1.5, 0.31, 7.2, 0x667579);
    for (let k = 0; k <= n; k++) {
      const u = (k * l) / n;
      if (k % 3 === 0 || (k === n && j === 3)) {
        part(u, 3.6, 0, 1.35, 9.7, 1.35, concrete);
        part(u, 7.85, 0, 1.65, 0.84, 6.12, concrete);
      }
      for (const side of [-1, 1]) {
        part(u, 10.8, side * 3, 0.21, 3.67, 0.22, steel);
        if (k === n) continue;
        part(
          u + l / n / 2,
          10.85,
          side * 3.03,
          Math.hypot(l / n, 3.3),
          0.17,
          0.14,
          zinc,
          0,
          -6,
          (k % 2 ? 1 : -1) * Math.atan2(3.3, l / n),
        );
        for (let i = 1; i < 4; i++)
          part(u + (i * l) / n / 4, 10.8, side * 2.98, 0.069, 3.51, 0.09, zinc);
      }
    }
    for (const side of [-1, 1]) {
      part(l / 2, 9.26, side * 3, l, 0.44, 0.19, steel);
      part(l / 2, 12.36, side * 3, l, 0.21, 0.26, 0xab7649);
    }
  }
  // Landside link spans the gap to the waiting room.
  const entry = frame(add, 8595, -6791, 0.75);
  for (const side of [-1, 1]) {
    entry(0, 4, side * 2.6, 0.84, 9.4, 0.84, concrete);
    entry(2, 8.15, side * 2.58, 5, 0.42, 0.35, steel);
  }
  const end = frame(add, 8698, -6705, 0.196);
  end(0, 10.75, 0, 8, 3.5, 9, steel, 0, 5);
  for (let i = -4; i <= 4; i++) {
    end(4.07, 10.75, i, 0.16, 3.64, 0.092, zinc);
  }
  end(4.15, 9.3, 0, 0.21, 0.48, 9.12, steel);
  end(4.14, 12.41, 0, 0.21, 0.35, 9.12, steel);
  end(0, 12.98, 0, 9, 0.56, 10, zinc);
  for (const side of [-1, 1]) {
    end(0, 9.2, side * 5, 6, 0.63, 3.3, steel);
    end(0, 11, side * 5, 5.6, 3, 3.1, 0xc3c9be, 0, 5);
  }
}

function apron(add: Add) {
  // Low retaining wall and loading signals along the paved approach.
  const edge = frame(add, 8594, -6784, 0.78);
  for (let i = -16; i < 43; i += 6) {
    edge(i, 1.32, -15, 5.95, 5, 0.85, 0x786f61);
    edge(i, 3.89, -15, 6, 0.23, 1.19, zinc);
    edge(i, 4.35, -15, 0.12, 1.2, 0.12, steel);
  }
  edge(11, 4.81, -15, 60, 0.11, 0.1, steel);
  const road = frame(add, 8593, -6751, 0.754);
  road(0, 2.38, 0, 170, 2.24, 36, concrete);
  road(0, 3.52, 0, 169, 0.1, 35, 0x585956);
  for (let j = -4; j <= 4; j++)
    road(11, 3.61, j * 3.55, 64, 0.04, 0.13, j === 0 ? ochre : zinc);
  for (let i = -79; i < 85; i += 8)
    for (const side of [-1, 1]) {
      road(i, 0.3, side * 16, 0.82, 4.7, 0.82, pile);
      if (i > -20 && i < 42)
        road(i, 4, side * 17.3, 7.93, 0.84, 0.45, concrete);
    }
  const apron = frame(add, 8640, -6718, 0.196);
  apron(0, 2.49, 0, 44, 2.02, 58, 0x686760);
  for (let i = -18; i <= 18; i += 6)
    for (const side of [-1, 1])
      apron(i, 0.45, side * 27, 0.98, 4.5, 0.98, pile);
  for (const direction of [-1, 1]) {
    for (const v of [0, 4, -4])
      apron(
        2,
        3.67,
        direction * 20 + v,
        38,
        0.042,
        0.12,
        v === 0 ? ochre : zinc,
      );
    for (const u of [-16, 13]) {
      apron(u, 7.7, direction * 27, 0.23, 8.66, 0.23, steel);
      apron(u, 12.01, direction * 27, 1.32, 0.35, 0.68, zinc);
    }
  }
  const lot = frame(add, 8521, -6789, 0.425);
  lot(0, 1.25, 0, 126, 4.46, 45, 0x575956);
  for (const side of [-1, 1]) {
    lot(-12, 2.46, side * 22.47, 102, 3.4, 0.62, concrete);
    lot(-12, 5.04, side * 22.47, 102, 0.09, 0.1, zinc);
    for (let i = -62; i < 39; i += 3) {
      lot(i, 2.54, side * 22.62, 0.32, 5.1, 0.26, pile);
      if (i % 5 === 0) {
        lot(i, 8.29, side * 22, 0.21, 10.1, 0.21, steel);
        lot(i, 13.28, side * 21, 0.13, 0.18, 2.2, zinc);
        lot(i, 13.14, side * 20, 0.7, 0.23, 1.22, steel);
      }
    }
  }
  // Toll booths and a planted buffer between the queue and Winslow.
  lot(-56, 8.2, 0, 8, 0.54, 35, steel);
  for (let j = -16; j < 18; j += 4) {
    lot(-56, 5.95, j, 0.85, 4.7, 0.56, zinc);
    lot(-56, 5.01, j, 3, 2.96, 1.45, 0x586e73, 0, 2);
  }
  const highway = frame(add, 8467, -6818, 0.71);
  highway(-59, 0.74, 0, 122, 5.22, 24, 0x555657);
  for (const v of [-9, -4.5, 0, 4.5, 9])
    highway(-59, 3.38, v, 121, 0.04, 0.14, v === 0 ? ochre : zinc);
  lot(-73, 1.12, 0, 25, 4.58, 39, 0x565855);
  for (let j = -2; j <= 2; j++) lot(-73, 3.44, j * 6, 22, 0.044, 0.14, zinc);
  // Fan the staging lanes into the narrower trestle on a smooth bend.
  for (let j = -4; j <= 4; j++) {
    const startX = 8521 + 35 * Math.cos(0.425) - j * 3.6 * Math.sin(0.425);
    const startZ = -6789 + 35 * Math.sin(0.425) + j * 3.6 * Math.cos(0.425);
    const endX = 8593 - 21 * Math.cos(0.754) - j * 3.55 * Math.sin(0.754);
    const endZ = -6751 - 21 * Math.sin(0.754) + j * 3.55 * Math.cos(0.754);
    let x = startX,
      z = startZ;
    for (let k = 1; k <= 7; k++) {
      const t = k / 7,
        s = 1 - t;
      const a = s * s * startX + 2 * s * t * (startX + 10) + t * t * endX;
      const b = s * s * startZ + 2 * s * t * (startZ + 4.52) + t * t * endZ;
      add(
        (a + x) / 2,
        3.62,
        (b + z) / 2,
        Math.hypot(a - x, b - z) + 0.015,
        0.035,
        0.118,
        j === 0 ? ochre : zinc,
        Math.atan2(b - z, a - x),
      );
      x = a;
      z = b;
    }
  }
  const rand = random(182);
  for (let j = -5; j < 6; j++) {
    lot(-13, 3.599, j * 3.6, 96, 0.05, 0.12, zinc);
    if (j === 5) continue;
    for (let i = 0; i < 13; i++) {
      if (rand() < 0.24) continue;
      const u = 35 - i * 6.8 + rand() * 0.8,
        v = j * 3.6 + 1.8;
      const paint = [0xf3f0e4, 0x303845, 0x795047, 0x1e2329, 0xa9b0b3][
        Math.floor(rand() * 5)
      ]!;
      lot(u, 4.07, v, 4.69, 0.84, 1.88, paint);
      lot(u - 0.24, 4.76, v, 2.82, 0.64, 1.73, 0x2a393e, 0, 0, 0.74);
      lot(u - 0.24, 5.1, v, 2.18, 0.09, 1.65, paint);
      for (const k of [-1, 1])
        lot(u + k * 1.45, 3.84, v, 0.58, 0.63, 1.91, 0x21252a);
    }
  }
  const hall = frame(add, 8584, -6809, 0.38);
  hall(0, 4.25, 0, 31, 9.18, 36, 0x8a8070);
  hall(0, 5.91, 0, 31.22, 3.66, 36.12, 0x4c5556, 0, 2);
  hall(0, 8.33, 0, 32.31, 0.59, 37.24, 0x526266);
  for (let u = -14; u < 15; u += 2)
    for (const side of [-1, 1])
      hall(u, 10.72, side * 18.05, 0.104, 3.83, 0.18, zinc);
  for (let v = -16; v <= 16; v += 4)
    for (const side of [-1, 1]) {
      hall(side * 15.62, 8, v, 0.51, 10, 0.41, 0x996442);
      hall(side * 16.71, 12.41, v, 2.6, 0.21, 0.23, steel, 0, -6, side * 0.2);
    }
  for (let i = -13; i <= 13; i += 2.6)
    for (const side of [-1, 1])
      hall(
        i,
        14.37,
        side * 9.55,
        0.08,
        0.14,
        19.66,
        0x829294,
        0,
        -5,
        -side * 0.135,
      );
  hall(0, 10.72, 0, 31, 3.8, 36, steel, 0, 5);
  for (let i = -15; i <= 15; i += 5)
    for (const side of [-1, 1])
      hall(i, 8, side * 18.2, 0.48, 10, 0.52, 0x966a42);
  for (const side of [-1, 1])
    hall(0, 14, side * 9.55, 34, 0.64, 19.66, 0x51656a, 0, -5, -side * 0.135);
  hall(0, 13.8, 0, 31, 2.39, 19, 0xb4a18a);
}

function maintenance(add: Add) {
  // The Winslow shops straddle the seawall. Their seaward foundations
  // need piles even where the terrain mask puts the centroid in water.
  const yard = frame(add, 8326, -6613, -0.14);
  yard(0, 1.9, 0, 64, 2.3, 62, concrete);
  for (let i = -28; i < 32; i += 5) {
    for (const side of [-1, 1]) {
      yard(side * 31, 0.45, i, 0.85, 4.8, 0.85, pile);
      yard(i, 0.45, side * 30, 0.85, 4.8, 0.85, pile);
    }
  }
  for (const [x, z, w, d, rise] of [
    [0, 0, 46, 45, 12],
    [42, 26, 10, 19, 7],
    [2, 45, 10, 9, 5],
  ] as const) {
    yard(x, 2, z, w + 2, 2.4, d + 2, concrete);
    yard(x, 3 + rise / 2, z, w, rise, d, 0xc5bca8, 0, 1);
    for (const side of [-1, 1]) {
      yard(
        x + side * w * 0.25,
        rise + 4.1,
        z,
        w * 0.52,
        0.52,
        d + 1,
        0x727b7b,
        0,
        -6,
        -side * 0.15,
      );
      for (let u = 2; u < w; u += 6) {
        yard(x - w / 2 + u, 6, z + side * d * 0.5, 4.8, 5.8, 0.38, 0x687575);
        yard(x - w / 2 + u, 9, z + side * d * 0.5, 5.42, 0.28, 0.87, steel);
      }
    }
    if (rise > 8)
      for (let j = -15; j < 18; j += 8) yard(0, 17.83, j, 3.6, 0.85, 4, zinc);
  }
  for (const u of [48, 85, 124]) {
    yard(20, 5, u, 0.27, 5.7, 0.28, steel);
    yard(20, 7.9, u, 1.4, 0.21, 0.64, zinc);
    yard(26, 1, u, 6, 0.82, 14, concrete);
    yard(23, 2.4, u, 7, 0.3, 2, steel, 0, -6, -0.3);
    mooring(yard, 33, u, 1.57, u, 1.31);
  }
}
function waterfront(add: Add) {
  maintenance(add);
  // Maintenance wharves west of the vehicle lanes and floats along
  // the Winslow and Eagledale shores. Moorings stay outside the fairway.
  const piers = [
    [8280, -6603, 8231, -6463, 8],
    [8340, -6580, 8366, -6434, 7],
    [8270, -6580, 8355, -6590, 30],
    [7750, -6600, 7775, -6499, 2],
    [7780, -6618, 7807, -6517, 2],
    [7817, -6642, 7844, -6535, 2],
    [7848, -6662, 7882, -6535, 2],
    [7994, -6698, 7966, -6552, 2],
    [7960, -6072, 7976, -6183, 2],
    [8012, -6085, 8027, -6170, 2],
    [8063, -6069, 8070, -6153, 2],
    [8116, -6050, 8123, -6130, 2],
    [8216, -6029, 8210, -6109, 2],
    [8255, -6032, 8265, -6110, 2],
    [8278, -6030, 8291, -6113, 2],
  ] as const;
  for (const [x, z, a, b, width] of piers) {
    const length = Math.hypot(a - x, b - z),
      pier = frame(add, x, z, Math.atan2(b - z, a - x)),
      yard = width > 3;
    pier(
      length / 2,
      yard ? 2.1 : 0.68,
      0,
      length,
      yard ? 1.75 : 0.56,
      width,
      yard ? concrete : 0x988e78,
    );
    for (let i = 5; i < length; i += yard ? 6 : 10) {
      for (const side of [-1, 1]) {
        pier(i, 1, (side * width) / 2, 0.48, yard ? 6 : 4, 0.48, pile);
        if (yard) {
          pier(i, 3.25, (side * width) / 2, 5.89, 0.34, 0.32, steel);
          pier(i, 3.99, (side * width) / 2, 5.89, 0.1, 0.1, zinc);
        } else if (i > 20) {
          pier(i, 0.64, side * 5, 0.81, 0.52, 9, 0xa49b89);
          if ((i + x + side) % 3)
            mooring(pier, i - 3.9, side * 6.7, 1.57, i + x + side, 0.84);
        }
      }
    }
  }
}

export function eagleHarbor(
  district: ReturnType<typeof boxes>,
  plantings: number[],
) {
  const rand = random(613);
  for (let i = 0; i < 19; i++) {
    const u = -62 + i * 4.5;
    plantings.push(
      8521 + u * 0.911 - 10.6,
      -6789 + u * 0.412 + 23.6,
      -1,
      4 + rand() * 6,
    );
  }
  for (let i = 0; i < 42; i++) {
    const u = i * 3.8 - 82,
      v = -35 - rand() * 24;
    plantings.push(
      8521 + u * 0.911 - v * 0.412,
      -6789 + u * 0.412 + v * 0.911,
      -1,
      6 + rand() * 11,
    );
  }
  for (let i = 0; i < 19; i++) {
    plantings.push(8608 + i * 3.22, -6840 - rand() * 28, -1, 5 + rand() * 10);
  }
  const add = district.anchored(9100, -6590);
  apron(add);
  slip(add, 8698.49, -6726.92, 1);
  slip(add, 8690.97, -6686.5, 2);
  bridge(add);
  waterfront(add);
}
