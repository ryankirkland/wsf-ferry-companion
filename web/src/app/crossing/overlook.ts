import type { boxes } from "./boxes";
type District = ReturnType<typeof boxes>;

// From the Ocean Pavilion to the MarketFront. The stepped landings
// and roof gardens share the pier datum even where the ground rises.
// Stop each run short of the turn. Only the level landing spans
// both directions, keeping the rail returns clear of the next run.
const runs = [
  [[21222, -5151, 13.57], [21222, -5170, 18.45], 2],
  [[21228.5, -5179.4, 18.45], [21257.8, -5197.6, 29.28], 4],
] as const;
export function overlook({ anchored }: District, plantings: number[]) {
  const add = anchored(20700, -4500);
  const pale = 0xd6cfbd,
    rail = 0x797e7a;
  const width = 15;
  add(21222, 17.76, -5177.48, 15.05, 1.38, 15.04, pale);
  add(21222, 8.55, -5177.48, 5.21, 17.2, 5.21, 0xbcb4a4);
  for (const [i, [[x, z, y], [ex, ez, ey], flights]] of runs.entries()) {
    const dx = ex - x,
      dz = ez - z,
      d = Math.hypot(dx, dz),
      a = Math.atan2(dz, dx);

    // Continue the flat landing across the entire angled upper entry.
    if (i === 1)
      add(
        x - (3 * dx) / d,
        y - 0.71,
        z - (3 * dz) / d,
        6.07,
        1.38,
        width,
        pale,
        a,
      );
    const steps = Math.ceil((ey - y) / (flights * 0.175));
    const count = flights * steps + (flights - 1) * 4;
    add(
      x + dx / 2,
      (y + ey) / 4 - 0.54,
      z + dz / 2,
      3.4,
      (y + ey) / 2 - 0.6,
      4.9,
      0xbcb4a4,
      a,
    );
    for (let j = 0; j < count; j++) {
      const t = (j + 0.5) / count,
        px = x + dx * t,
        pz = z + dz * t,
        flight = Math.floor(j / (steps + 4)),
        step = j % (steps + 4),
        rise = (flight * steps + Math.min(step + 1, steps)) / (flights * steps),
        h = y + (ey - y) * rise;
      add(
        px,
        h - 0.68,
        pz,
        d / count + 0.018,
        1.36,
        width,
        step >= steps ? 0x897d6a : 0xb6ad9b,
        a,
      );
      if (i === 1) {
        add(px, h + 0.015, pz, 0.12, 0.045, width - 0.6, 0x766e60, a);
        for (const k of [-1, 1]) {
          const rx = px - (k * 2.43 * dz) / d,
            rz = pz + (k * 2.43 * dx) / d;
          add(rx, h + 0.94, rz, d / count + 0.06, 0.19, 0.115, 0x514b42, a);
          if (j % 3 === 0) add(rx, h + 0.48, rz, 0.098, 1, 0.098, rail, a);
        }
      }
      if ((j + 3 * i) % 11 === 2) {
        const offset =
          (i === 1 && j % 2 === 0 ? 4.2 : 1.7 * Math.sin(45 * j + i)) / d;
        const u = px - dz * offset,
          v = pz + dx * offset;
        add(u, h + 0.43, v, 0.34, 0.89, 0.37, 0x30323b, a);
        add(
          u,
          h + 1.14,
          v,
          0.46,
          0.77,
          0.51,
          [
            0x963b2a, 0xb99747, 0x2b4658, 0x364338, 0x59405d, 0x232c35,
            0x827365,
          ][j % 7]!,
          a,
        );
        add(u, h + 1.61, v, 0.26, 0.29, 0.27, 0x644735, a);
      }
      for (const side of [-1, 1]) {
        const shift = (side * (width / 2 - 0.22)) / d;
        const u = px - dz * shift,
          v = pz + dx * shift;
        add(u, h + 0.23, v, d / count + 0.1, 0.53, 0.46, 0xaba592, a);
        add(u, h + 1.04, v, d / count + 0.18, 0.19, 0.14, rail, a);
        add(u, h + 0.73, v, 0.12, 0.66, 0.12, rail, a);
      }
      if (j % 7 === 3 && j > 4 && j < count - 5) {
        const shift = (width / 2 - 2) / d;
        const u = px + dz * shift,
          v = pz - dx * shift;
        add(u, h + 0.22, v, 2.73, 0.91, 2.68, 0x85674e, a);
        plantings.push(u, v, h + 0.38, 3.8 + 2.3 * Math.sin(i + j) ** 2);
      }
    }
  }
  // Open parking levels in the slope, with a continuous planted rim.
  const a = -0.556,
    c = Math.cos(a),
    s = Math.sin(a);
  add(21281, 1.6, -5212, 49, 6, 70, 0x675e52, a);
  for (let floor = 0; floor < 7; floor++) {
    const h = 4.85 + floor * 4;
    const depth = 76 - floor * 1.75;
    add(21281, h, -5212, 55, 0.85, depth, pale, a);
    if (!floor) continue;
    add(21281, h - 2, -5212, 47, 3.47, depth - 7, 0x474b48, a);
    // West face looks onto Elliott Bay. Leave an opening for the stairs.
    for (let j = -4; j <= 4; j++) {
      const t = j * 6.7;
      if (floor === 6 && Math.abs(j) < 2) continue;
      const x = 21281 - c * 26 - s * t,
        z = -5212 - s * 26 + c * t;
      add(x, h - 2, z, 1.24, 4.04, 0.87, 0xb6af9e, a);
      add(x, h - 3.17, z, 1.41, 0.86, 6.72, 0x967d6a, a);
    }
    for (let j = -3; j <= 3; j++) {
      const x = 21281 + c * j * 8 + s * (depth / 2 - 1.1),
        z = -5212 + s * j * 8 - c * (depth / 2 - 1.1);
      add(x, h - 2, z, 0.84, 4.03, 1.01, 0xc4baa7, a);
    }
  }
  for (let j = 0; j < 12; j++) {
    const u = j * 4.28 - 23.55;
    for (const v of [-29, 29]) {
      const x = 21281 + u * c - v * s,
        z = -5212 + u * s + v * c;
      add(x, 29.57, z, 4.3, 0.85, 3.17, 0x827b65, a);
      plantings.push(x, z, 29.64, 3.5 + 5.1 * Math.sin(j * 81 + v) ** 2);
    }
  }
  for (let j = -5; j <= 5; j++) {
    if (Math.abs(j) < 2) continue;
    const x = 21281 - 25 * c - 5.32 * j * s,
      z = -5212 - 25 * s + 5.32 * j * c;
    add(x, 29.58, z, 4, 0.81, 5.3, 0x867357, a);
    plantings.push(x, z, 29.65, 3 + 5 * Math.sin(j * 2.8 + 1) ** 2);
  }
  for (let i = 0; i < 12; i++) {
    const x = 21216 + i * 2.54,
      z = -5144 + i * 3.64;
    add(x, 13.9, z, 4.5, 0.88, 3.14, 0x837557, 0.976);
    plantings.push(x, z, 14, 2.8 + 3.7 * Math.sin(i * 3.83) ** 2);
  }
}
