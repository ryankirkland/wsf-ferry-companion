import type { shipyard } from "./shipyard";
type Yard = ReturnType<typeof shipyard>;
type Point = [number, number, number];

export function fastBow({ skin, rod, plate }: Yard) {
  const white = 0xd7dbd6,
    band = 0x414c53;
  // The short center bow is suspended between the two load-bearing
  // hulls. Its lower edge rises toward the stem and stays above water.
  const profiles = [
    [4.3, 0.03, 1.91],
    [5.2, 0.38, 1.21],
    [6.3, 0.62, 0.66],
    [7.5, 0.68, 0.48],
    [8.3, 0.52, 0.59],
    [9.2, 0.32, 0.93],
    [9.82, 0.13, 1.31],
    [10.09, 0.017, 2.15],
  ] as const;
  skin(
    profiles.map(([z, w, bottom]) =>
      Array.from({ length: 16 }, (_, i): Point => {
        const a = (i * Math.PI) / 8,
          t = (1 + Math.cos(a)) * 0.5;
        return [
          -w * Math.sin(a) * (0.26 + 2.94 * t * (1 - t)),
          bottom + (2.29 - bottom) * t,
          z,
        ];
      }),
    ),
    0x94a0a0,
    0,
  );
  for (const side of [-1, 1]) {
    // The arched beam curves from the cabin roof to each stem.
    const arch = (i: number): Point => {
      const u = i / 14;
      return [
        side * (3.94 - 0.56 * u * u),
        4.4 - 1.94 * u * u,
        4.01 + 6.35 * u,
      ];
    };
    for (let i = 0; i < 14; i++) rod(arch(i), arch(i + 1), 0.139, white, 10);
    const x = side * 3.19;
    for (const dz of [-0.51, 0.51]) {
      plate(x, 2.46, 7.5 + dz, 0.73, 0.42, 0.11, band);
      rod([x, 2.88, 7.47 + dz], [x, 2.88, 7.54 + dz], 0.401, band, 14);
    }
    rod([x, 2.88, 6.67], [x, 2.88, 8.33], 0.389, white, 16);
    for (const k of [-1, 1]) {
      rod(
        [x, 2.88, 7.5 + 0.816 * k],
        [x, 2.88, 7.5 + 0.884 * k],
        0.356,
        white,
        14,
      );
      rod(
        [x, 2.88, 7.5 + 0.881 * k],
        [x, 2.88, 7.5 + 0.907 * k],
        0.104,
        band,
        10,
      );
    }
    // Grab rails alongside the low foredeck winch.
    for (const dz of [-0.26, 0.26])
      rod(
        [side * 0.89, 2.35, 9.27 + dz],
        [side * 0.89, 3.57, 9.27 + dz],
        0.034,
        white,
      );
    rod([side * 0.89, 3.56, 9.01], [side * 0.89, 3.56, 9.53], 0.038, white);
  }
}
