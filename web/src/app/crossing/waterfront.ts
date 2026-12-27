import type { boxes } from "./boxes";
type Yard = ReturnType<typeof boxes>;
type Add = Yard["add"];

// Assemble stepped street fronts inside the mapped footprint. Long
// envelopes often enclose multiple roof levels and open courtyards.
export function portBlock(
  yard: Yard,
  x: number,
  z: number,
  w: number,
  d: number,
  h: number,
  angle: number,
) {
  const c = Math.cos(angle),
    s = Math.sin(angle);
  const seed = Math.floor(Math.abs(x * 17 + z * 11));
  const shed = x < -280 && z > -200;
  const count = shed ? 1 : Math.max(1, Math.round(w / 30));
  const colors = [0xb87959, 0xd9cdb4, 0xc7b892, 0x9f6050, 0x83959b, 0xe3dfd4];
  for (let i = 0; i < count; i++) {
    const u = w * ((i + 0.5) / count - 0.5);
    const a = x + u * c,
      b = z + u * s;
    const add = yard.anchored(a, b);
    const width = (w / count) * 0.93,
      depth = Math.min(shed ? 58 : 36, d * 0.87);
    const floors = 2 + ((seed + 7 * i) % 4);
    const height = h || (shed ? 8 + (seed % 6) : floors * 3.3);
    const color = shed ? 0x9da4a2 : colors[(seed + i * 5) % colors.length]!;
    const pilasters = !shed && height > 9 && seed % 3 !== 1;
    add(
      a,
      height / 2 - 2,
      b,
      width,
      height + 4,
      depth,
      color,
      angle,
      shed ? 1 : pilasters ? 11 : 10,
    );
    add(a, height + 0.18, b, width + 0.7, 0.61, depth + 0.7, 0x4c5452, angle);
    if (shed) {
      add(a, height + 2, b, width + 1, 4, depth + 1, 0x626e72, angle, 0, -0.95);
      for (let j = -2; j <= 2; j++)
        add(
          a + j * c * width * 0.16,
          height + 3.96,
          b + j * s * width * 0.16,
          width * 0.09,
          1,
          4,
          0xb9c6c7,
          angle,
        );
      continue;
    }
    if ((seed + i) % 5 < 2 && width > 7 && depth > 6) {
      const rise = Math.min(depth * 0.32, 5.4);
      add(
        a,
        height + 0.41 + rise / 2,
        b,
        width + 1,
        rise,
        depth + 1,
        seed % 2 ? 0x504741 : 0x48585c,
        angle,
        0,
        seed % 3 ? -0.99 : 0.81,
      );
      add(a, height + rise + 0.78, b, 0.86, 1.45, 1.08, 0x78564b, angle);
    } else {
      add(
        a - 2 * s,
        height + 1.35,
        b + 2 * c,
        width * 0.52,
        2.39,
        depth * 0.44,
        0x736e66,
        angle,
      );
      add(
        a - 2 * s,
        height + 2.6,
        b + 2 * c,
        width * 0.54,
        0.26,
        depth * 0.47,
        0xb4b7af,
        angle,
      );
    }
    for (const side of [-1, 1]) {
      const front = side * depth * 0.5;
      const place = (
        offset: number,
        y: number,
        span: number,
        tall: number,
        deep: number,
        paint: number,
        style = 0,
      ) => {
        add(
          a + c * offset - s * front,
          y,
          b + s * offset + c * front,
          span,
          tall,
          deep,
          paint,
          angle,
          style,
        );
      };
      place(0, 2.1, width * 0.94, 3.82, 0.4, 0x32444b, 2);
      const shops = 2 + ((seed + i) % 3);
      const bay = (width * 0.94) / shops;
      for (let j = 0; j < shops; j++) {
        const center = (j + 0.5 - shops / 2) * bay;
        const paint = [0x33575a, 0x774536, 0xc3bc9d, 0x3a4651][
          (seed + j + i) % 4
        ]!;
        place(center, 3.61, bay * 0.94, 0.54, 0.62, 0x51483e);
        place(
          center,
          3.18,
          bay * 0.92,
          0.19,
          1.9 + ((seed + j) % 3) * 0.51,
          paint,
        );
        place(
          center - bay * 0.29,
          1.41,
          Math.min(bay * 0.34, 1.47),
          2.82,
          0.51,
          0x202d31,
        );
      }
      place(0, height - 0.25, width + 0.6, 0.48, 1.1, 0xe6ddcd);
      for (let j = -2; j <= 2; j++) {
        place(j * width * 0.2, 2.1, 0.24, 4.1, 0.65, 0xb4aca2);
        if (pilasters) {
          place(
            j * width * 0.2,
            (height + 4) / 2,
            0.55,
            height - 4,
            0.77,
            color,
          );
        }
      }
      if (height > 9 && seed % 3 === 1) {
        for (let y = 6; y < height - 1; y += 3.3) {
          place(0, y, width * 0.92, 0.24, 2.4, 0xd0c9b7);
          place(0, y + 0.65, width * 0.89, 0.77, 1.85, 0x536467);
        }
      }
    }
  }
}

export function shipyardCranes(add: Add) {
  const leg = 0x586065,
    paint = 0x909c9b;
  for (const [x, z, dir] of [
    [-872, 163, 1],
    [-603, 232, 1],
    [-316, 166, -1],
    [-872, 400, -1],
    [-605, 414, 1],
  ] as const) {
    for (const side of [-1, 1]) {
      for (const end of [-1, 1]) {
        add(x + side * 6, 12, z + end * 6, 3.4, 20, 3.4, leg);
        add(x + side * 6, 14, z, 1.3, 1.3, 18, paint, end * 0.83, -1);
      }
      add(x + side * 5, 5, z, 5, 4, 17, paint);
    }
    add(x, 22, z, 19, 4, 18, paint);
    add(x, 26, z, 14, 4, 15, leg);
    add(x, 32, z - 7 * dir, 16, 10, 18, paint);
    add(x, 34, z + 5 * dir, 8, 8, 8, 0x435460);
    add(x, 38, z + 5 * dir, 9, 0.8, 9, 0xd3d4cc);
    // Lattice boom and sheaves with hoist wires through the tip.
    const angle = 0.89 * dir;
    for (const h of [-2, 2])
      add(x, 55 + h, z + 21 * dir, 4.1, 1.1, 65, paint, angle, -1);
    for (let j = -6; j <= 6; j++)
      add(
        x,
        55 + j * 3.89,
        z + (21 + j * 3.15) * dir,
        3.9,
        4.7,
        0.6,
        leg,
        j % 2 ? angle * 0.52 : angle * 1.57,
        -1,
      );
    add(x, 53, z + 41 * dir, 0.42, 51, 0.46, leg);
    add(x, 27, z + 41 * dir, 1.3, 2, 1.4, 0xbb893c);
    add(x, 56, z + 15 * dir, 0.63, 0.6, 65, leg, 0.72 * dir, -1);
  }
}
