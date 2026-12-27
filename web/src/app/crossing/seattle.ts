import type { boxes } from "./boxes";
type District = ReturnType<typeof boxes>;

// Several mapped roof heights describe only the podium. Keep the base
// and build a distinct crown on the same terrain sample.
export function seattle({ anchored }: District) {
  const limestone = 0xd2c7af,
    glass = 0x547382,
    steel = 0x61757d;
  const third = anchored(21731, -5023);
  for (const [h, w, d] of [
    [209, 49, 52],
    [219, 37, 43],
    [228, 25, 34],
    [235, 18, 28],
  ] as const)
    third(21731, h / 2, -5023, w, h, d, limestone, -0.555, 1);
  for (const sign of [-1, 1]) {
    third(
      21731 + sign * 18,
      108,
      -5023 - sign * 11,
      8,
      214,
      49,
      0xb2ac9f,
      -0.555,
      1,
    );
    third(21731 + sign * 8, 237, -5023 - sign * 5, 1, 18, 1, steel);
  }
  const union = anchored(22044, -5384);
  union(22044, 96, -5384, 56, 192, 45, glass, -0.55, 1);
  union(22044, 198, -5384, 56, 13, 43, steel, -0.55, 0, 0.26);
  union(22055, 115, -5371, 12, 230, 11, 0xb5c6cc, -0.55, 1);
  const municipal = anchored(22228, -4782);
  municipal(22228, 95, -4782, 48, 190, 48, 0x867467, -0.545, 1);
  municipal(22228, 205, -4782, 51, 31, 51, steel, -0.545, 0, 0.49);
  // Rainier Square narrows above the podium.
  const rainier = anchored(21841, -5222);
  for (let i = 0; i < 11; i++) {
    const span = 42 + 55 * Math.exp(-i * 0.55);
    rainier(
      21841,
      12 + i * 23.5,
      -5222 + (span - 50) * 0.36,
      span,
      23.6,
      53,
      glass,
      1.021,
      1,
    );
  }
  // Pilings, decks, bays and gabled sheds south of the Great Wheel.
  const add = anchored(20700, -4500);
  for (const [x, z, w, d, paint] of [
    [21378, -4831, 125, 32, 0xb1815f],
    [21449, -4758, 70, 27, 0x905141],
    [21475, -4685, 121, 48, 0xaf9e87],
    [21218, -5049, 147, 22, 0x596c75],
  ] as const) {
    add(x, 2.65, z, w + 14, 1.16, d + 9, 0x796958);
    add(x, 7.36, z, w, 8.36, d, paint, 0, 1);
    // Break the roof silhouette into bays. The wide shed has two
    // parallel ridges with a valley gutter between them.
    const bays = d > 40 ? 2 : 1;
    const pitch = d > 40 ? 3.6 : d < 26 ? 2.7 : 5;
    const roof = d > 40 ? 0x666967 : d < 28 ? 0x524744 : 0x45494b;
    for (let i = 0; i < bays; i++) {
      const mid = z + ((i + 0.5 - bays * 0.5) * d) / bays;
      add(
        x,
        11.5 + pitch / 2,
        mid,
        w + 3,
        pitch,
        d / bays + 1.1,
        roof,
        0,
        0,
        -0.98,
      );
      add(x, 11.5 + pitch, mid, w + 3, 0.39, 0.72, 0x888781);
      for (let j = 0; j < Math.floor(w / 19); j++) {
        const u = x - w / 2 + 9.5 + j * 19;
        add(u, 11.5 + pitch, mid, 5.7, 0.68, 1.25, 0x767d7d);
        add(u, 11.9 + pitch, mid, 6, 0.27, 1.53, 0xa6aba9);
      }
      add(x - w * 0.5 - 0.19, 6.01, mid, 0.48, 5.55, 6.1, 0x343e41);
      for (const sign of [-1, 1]) {
        add(
          x - w * 0.5 - 0.39,
          6.21,
          mid + sign * 3.13,
          0.47,
          5.97,
          0.38,
          0xc9c4b4,
        );
        add(
          x - w * 0.5 - 1.16,
          9.14,
          mid + sign * 1.75,
          3.43,
          0.29,
          3.56,
          0x375053,
        );
      }
    }
    add(x, 11, z, w + 3, 0.51, d + 2, 0xe5dcca);
    for (const side of [-1, 1]) {
      add(x, 4.22, z + side * (d / 2 + 4), w + 14, 0.12, 0.13, steel);
      for (let j = 0; j <= w + 12; j += 5) {
        add(
          x - w / 2 - 6 + j,
          1.05,
          z + side * (d / 2 + 3),
          1.1,
          4.27,
          1.1,
          0x493d35,
        );
        add(
          x - w / 2 - 6 + j,
          3.69,
          z + side * (d / 2 + 4),
          0.15,
          1.16,
          0.15,
          steel,
        );
      }
    }
  }
  // Stadium roofs, with Lumen's twin white trusses.
  for (const side of [-1, 1]) {
    const x = 22075 + side * 73;
    for (let i = -9; i <= 9; i++) {
      const y = 69 - 31 * (i / 10) ** 2,
        z = -3685 + 12 * i;
      if (i % 3 === 0) {
        add(x + side * 26, y * 0.5, z, 3.12, y, 3.7, 0xe2e1d9);
        add(x - side * 21, y * 0.5, z, 2.7, y, 3.2, 0x717778);
      }
      add(x, y, z, 66, 3, 12.3, 0x9ba6a7, Math.atan(-0.052 * i), -1);
      add(
        x + side * 27,
        y + 6,
        z,
        3,
        3.6,
        13,
        0xe7e5db,
        Math.atan(-0.052 * i),
        -1,
      );
      add(x + side * 27, y + 3, z, 1, 7, 1, 0xe7e5db);
    }
  }
  for (const side of [-1, 1])
    for (let i = -2; i <= 2; i++) {
      const h = 69 - 2.2 * i * i;
      add(22035 + side * 88, h / 2, -3267 + i * 36, 5, h, 5, steel);
    }
  for (let i = -5; i <= 5; i++)
    add(
      22035,
      69 - i * i * 0.55,
      -3267 + i * 18,
      184,
      6,
      19,
      0x555f64,
      -i * 0.061,
      -1,
    );
  // Terminal gantry cranes, with booms and cable stays.
  for (const z of [-2967, -2802, -2743, -2248, -2199]) {
    const x = 20954;
    for (const side of [-1, 1]) {
      add(x, 28, z + side * 10, 32, 53, 3, 0x974832, 0, 0, 0.44);
      add(x, 76, z + side * 9, 3, 55, 3, 0xb94022);
      for (const reach of [-62, 54])
        add(
          x + reach / 2,
          76.5,
          z + side * 9,
          Math.hypot(reach, 47),
          0.81,
          0.81,
          0x5d5956,
          Math.atan2(-47, reach),
          -3,
        );
    }
    add(x, 53, z, 132, 5, 19, 0xbe5430);
    add(x, 100, z, 4, 3, 23, 0xcc6032);
    add(x + 45, 59, z, 18, 8, 17, 0xece6da);
  }
}

// Street-level foreground viewed over the Colman Dock vehicle spans.
// Lay out the promenade and terminal buildings on a common tidal datum.
export function alaskanWay({ anchored }: District) {
  const add = anchored(20700, -4500);
  const concrete = 0xb5b7b4,
    glass = 0x476172,
    frame = 0xe4e1d6;
  // Perimeter wall, bus bays and covered pedestrian connection.
  add(21606, 2.68, -4499, 23, 1.55, 238, 0x85847d);
  add(21606, 3.54, -4499, 17, 0.12, 238, 0x46494b);
  for (const x of [21597, 21615]) add(x, 3.63, -4499, 1.6, 0.21, 237, concrete);
  for (const side of [-1, 1]) {
    for (let i = 0; i < 40; i++) {
      const z = -4614 + i * 5.8;
      add(21606 + side * 3.6, 3.623, z, 0.16, 0.036, 2.8, 0xedebe5);
    }
  }
  add(21574, 9.47, -4495, 107, 1.1, 9.8, 0xa29f93);
  add(21574, 11.7, -4495, 107, 3.4, 8.1, glass, 0, 2);
  add(21574, 13.51, -4495, 108, 0.35, 10.1, frame);
  for (let j = 0; j < 9; j++) {
    const x = 21531 + j * 11.7;
    if (x < 21570 || x > 21615) add(x, 6.23, -4495, 1.05, 6.6, 5.7, concrete);
    add(x, 11.72, -4495, 0.28, 4, 8.4, frame);
  }
  // Passenger-only dock south of the ferry and the low slatted fascia.
  add(21547, 1.86, -4382, 150, 2.87, 45, 0x686965);
  add(21538, 6.27, -4384, 120, 6, 20, 0xc0b6a0, 0, 2);
  add(21538, 9.63, -4384, 126, 0.76, 23, 0x55666b);
  for (let i = 0; i <= 24; i++) {
    const x = 21476 + i * 5;
    add(x, 1, -4360, 1.32, 4.6, 1.3, 0x3c3531);
    add(x, 6.3, -4373, 0.39, 6.7, 0.36, frame);
  }
  // Frontage facing the dock. Vary setbacks, roof equipment and parapets.
  for (const [x, z, h, w, d, paint] of [
    [21646, -4457, 23, 32, 40, 0x916657],
    [21649, -4419, 19, 38, 31, 0x996d55],
    [21662, -4492, 36, 38, 27, 0xc4afa0],
    [21657, -4531, 27, 31, 37, 0x677c87],
    [21639, -4569, 18, 25, 25, 0x9a7161],
    [21689, -4395, 16, 29, 44, 0x905a45],
  ] as const) {
    const block = anchored(x, z);
    block(x, h * 0.5 - 1, z, w, h + 2, d, paint, 0, 1);
    block(x, h + 0.45, z, w + 1, 0.89, d + 1, concrete);
    block(x, h + 1.73, z, w * 0.44, 2.3, d * 0.55, 0x68696a);
    block(x - w * 0.5, 3, z, 0.85, 5, d - 0.5, glass, 0, 2);
    for (const y of [5.6, h - 1.6])
      block(x - w * 0.5, y, z, 1.3, 0.54, d + 0.5, frame);
    for (let j = -2; j <= 2; j++)
      block(x - w * 0.5, h * 0.5, z + j * d * 0.232, 0.73, h, 0.63, paint);
  }
  // Overhead lamps and vehicles along Alaskan Way.
  const colors = [0x64696b, 0x314356, 0xa5a7a7, 0xe1dfdd, 0x832e20];
  for (let i = 0; i < 22; i++) {
    const z = -4610 + i * 10.3;
    if (Math.min(Math.abs(z + 4470), Math.abs(z + 4540)) < 10) continue;
    const x = 21606 + (i % 2 === 0 ? 5.4 : -5.4);
    add(x, 4.11, z, 1.94, 1, 4.52, colors[i % 5]!);
    add(x, 4.86, z, 1.7, 0.57, 2.72, 0x33434a, 0, 0, 0.16);
    add(x, 5.18, z, 1.48, 0.12, 2.16, colors[i % 5]!);
    if (i % 2 === 0) {
      add(21597, 7.77, z, 0.22, 8.4, 0.22, 0x37484d);
      add(21598, 11.96, z, 2.34, 0.22, 0.35, 0xcecdc8);
    }
  }
  // Elliott Bay pier sheds and background blocks along the north shore.
  for (let i = 0; i < 10; i++) {
    const z = -5520 - i * 92,
      x = 20680 - i * 90;
    const shore = anchored(x, z);
    shore(x, 6, z, 81, 16, 44, colors[(i + 2) % 5]!, 0.76, 1);
    shore(x, 14.4, z, 82, 0.8, 45, concrete, 0.76);
    if (i % 3 === 0) {
      add(x - 90, 2.2, z + 57, 148, 2.3, 46, 0x776c5a, -0.77);
      add(x - 80, 8, z + 49, 114, 10, 32, 0xa5a29a, -0.77, 1);
      add(x - 80, 15, z + 49, 115, 4, 34, 0x687477, -0.77, 0, -0.98);
    }
  }
}
