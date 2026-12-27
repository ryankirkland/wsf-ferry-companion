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
    add(x, 14, z, w + 3, 5, d + 2, 0x464747, 0, 0, -0.98);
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
