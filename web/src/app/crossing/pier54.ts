import type { boxes } from "./boxes";
type Add = ReturnType<typeof boxes>["add"];

// Water-facing elevation. The warehouse has a raised monitor down the
// centre, with a lower eave on each side and a narrow rail along the apron.
export function pier54(add: Add, x: number, z: number, w: number, d: number) {
  const west = x - w / 2,
    navy = 0x15465e,
    cream = 0xd4c4a5,
    window = 0x1f414c;
  // The top windows sit in actual openings. Thin pane boxes over
  // a continuous wall can share depth values on the approach.
  add(x, 14.35, z, w, 3.42, 14.4, cream);
  add(x, 18.49, z, w, 0.94, 14.4, cream);
  const end = 4 + 16 * 6.98 + 5.97 / 2;
  add(west + 0.5075, 17.04, z, 1.015, 1.96, 14.4, cream);
  add(west + (w + end) / 2, 17.04, z, w - end, 1.96, 14.4, cream);
  add(x, 20.08, z, w + 0.94, 2.3, 15.64, 0x555c5a, 0, 0, -0.985);
  // Separate roof halves leave room for the single-storey north wing.
  const half = d * 0.5;
  const north = z - half;
  add(x, 5.54, north + 3, w, 4.66, 6, cream);
  add(x, 8.46, north + 6, w - 0.02, 1.24, 12.11, cream, 0, 0, -0.98);
  add(x, 8.51, north + 3, w + 0.82, 0.24, 6.57, 0x586066, 0.19, -1);
  for (let i = 0; i < 3; i++)
    add(
      west - 0.13,
      5.46,
      north + 1.18 + i * 1.78,
      0.31,
      2.66,
      1.59,
      window,
      0,
      2,
    );
  for (let j = 0; j < 16; j++) {
    const u = west + 3.83 + j * 7.55;
    add(u, 5.84, north - 0.08, 6.81, 3.24, 0.24, window, 0, 2);
    add(u, 7.58, north - 0.37, 7.44, 0.32, 1.17, navy);
    add(u - 3.54, 5.45, north - 0.23, 0.32, 4.48, 0.46, cream);
  }
  for (const side of [-1, 1]) {
    // Terminate the eaves where the monitor wall starts. Otherwise
    // the trim crosses the sign and roof tiles bisect its windows.
    const span = half - (side < 0 ? 6 : 0);
    const run = span - 7.2;
    const rise = 6.1 * (1 - 7.2 / half);
    const angle = -side * Math.atan2(rise, run);
    // The monitor covers the opposite half of each symmetric wedge.
    add(
      x,
      11.49 + rise * 0.5,
      z + side * 7.2,
      w + side * 0.063,
      rise,
      run * 2,
      cream,
      0,
      0,
      -0.999,
    );

    const center = z + side * (7.2 + run * 0.5);
    const y = 11.53 + rise * 0.5;
    add(
      x,
      y,
      center,
      w + 0.64,
      0.38,
      run / Math.cos(angle),
      0x64696b,
      angle,
      -1,
    );
    add(
      west - 0.39,
      y,
      center,
      0.32,
      0.45,
      run / Math.cos(angle),
      navy,
      angle,
      -1,
    );
    add(
      west - 0.43,
      20.08,
      z + side * 3.91,
      0.32,
      0.39,
      8.17,
      navy,
      -side * Math.atan2(2.3, 7.82),
      -1,
    );
    add(x, 18.82, z + side * 7.25, w, 0.28, 0.33, navy);
    for (let j = 0; j < 17; j++) {
      const u = west + 4 + j * 6.98;
      if (j > 0)
        add(u - 3.49, 17.04, z + side * 6.91, 1.01, 1.96, 0.58, cream);
      add(u, 17.04, z + side * 6.92, 5.97, 1.96, 0.22, window, 0, 2);
      add(u, 17.04, z + side * 7.1, 0.16, 1.99, 0.19, navy);
    }
  }
  // Window banks on both floors, with a double-height bay beneath the sign.
  for (const [v, y, n, h] of [
    [-12.41, 6.04, 6, 3.13],
    [0, 6.04, 5, 3.13],
    [12, 6.04, 5, 3.13],
    [20, 6.04, 3, 3.13],
    [-12.41, 10.85, 6, 2.38],
    [0, 11.59, 4, 4.38],
    [11, 10.85, 5, 2.38],
    [19.6, 9.51, 3, 1.84],
  ] as const) {
    for (let i = 0; i < n; i++) {
      const at = z + v + (i - (n - 1) / 2) * 1.71;
      add(west - 0.16, y, at, 0.39, h, 1.63, navy);
      add(west - 0.38, y, at, 0.09, h - 0.19, 1.47, window, 0, 2);
      add(west - 0.44, y, at, 0.08, 0.091, 1.56, 0x7a9192);
    }
  }
  // Raised enamel characters are geometry, readable from the water.
  const glyph: Record<string, number[]> = {
    P: [30, 17, 30, 16, 16],
    I: [14, 4, 4, 4, 14],
    E: [31, 16, 30, 16, 31],
    R: [30, 17, 30, 20, 18],
    5: [31, 16, 30, 1, 30],
    4: [18, 18, 31, 2, 2],
  };
  for (const [label, base, pitch] of [
    ["PIER", 18.44, 0.249],
    ["54", 16.13, 0.405],
  ] as const)
    for (let i = 0; i < label.length; i++) {
      const rows = glyph[label[i]!]!;
      for (let j = 0; j < 5; j++)
        for (let k = 0; k < 5; k++)
          if (rows[j]! & (16 >> k))
            add(
              west - 0.53,
              base + (2 - j) * pitch,
              z + ((i - (label.length - 1) / 2) * 6 + k - 2) * pitch,
              1.12,
              pitch * 1.003,
              pitch * 1.003,
              navy,
            );
    }
  // Thin raised script between the two rows of south windows.
  const script = [
    [
      [0, 0],
      [0.4, 0.12],
      [1.14, 1.56],
      [0.86, 1.64],
      [0.46, 0.21],
      [0.66, 0.04],
      [1.25, 0.83],
    ],
    [
      [1.3, 0.84],
      [1.32, 0.09],
      [1.54, 0.08],
      [2.04, 0.86],
      [1.89, 0.24],
      [2.22, 0.28],
    ],
    [
      [2.82, 0.67],
      [2.57, 0.86],
      [2.17, 0.47],
      [2.2, 0.1],
      [2.45, 0.05],
      [2.94, 0.86],
      [2.73, 0.13],
      [3, 0.1],
      [3.51, 0.89],
      [3.29, 0.05],
      [3.74, 0.77],
      [4.01, 0.7],
    ],
    [
      [4.18, 1.3],
      [4.04, 1.02],
    ],
    [
      [4.84, 0.85],
      [4.52, 0.84],
      [4.18, 0.59],
      [4.67, 0.32],
      [4.58, 0.1],
      [4.12, 0.05],
    ],
  ] as const;
  for (const line of script)
    for (let i = 1; i < line.length; i++) {
      const [a, b] = line[i - 1]!,
        [c, e] = line[i]!;
      add(
        west - 0.15,
        7.92 + (b + e) * 0.5,
        z + 9.87 + (a + c) * 0.5,
        0.33,
        0.14,
        Math.hypot(c - a, e - b) + 0.07,
        navy,
        Math.atan2(e - b, c - a),
        -1,
      );
    }
  add(west - 6.94, 2.96, z, 0.27, 0.48, d + 9, 0xb7aa90);
  for (let k = -9; k <= 9; k++) {
    const v = z + k * 3;
    add(west - 6.21, 1.04, v, 0.85, 4.51, 0.83, 0x463934);
    add(west - 6.21, 3.78, v, 0.091, 1.16, 0.091, navy);
  }
  for (const y of [3.74, 4.31])
    add(west - 6.21, y, z, 0.137, 0.119, 54, y > 4 ? 0x828e94 : navy);
}
