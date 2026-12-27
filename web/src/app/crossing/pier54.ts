import type { boxes } from "./boxes";
type Add = ReturnType<typeof boxes>["add"];

// Water-facing elevation. The warehouse has a raised monitor down the
// centre, with a lower eave on each side and a narrow rail along the apron.
export function pier54(add: Add, x: number, z: number, w: number, d: number) {
  const west = x - w / 2,
    navy = 0x15465e,
    cream = 0xd4c4a5,
    window = 0x1f414c;
  add(x, 15.82, z, w, 6.29, 14.4, cream);
  add(x, 20.08, z, w + 0.94, 2.3, 15.64, 0x555c5a, 0, 0, -0.985);
  add(x, 14.54, z, w + 0.28, 6.1, d + 0.31, cream, 0, 0, -0.99);
  for (const side of [-1, 1]) {
    // Terminate the eaves where the monitor wall starts. Otherwise
    // the trim crosses the sign and roof tiles bisect its windows.
    const angle = -side * Math.atan2(6.1, d * 0.5);
    const run = d * 0.5 - 7.2;
    const center = z + side * (7.2 + run * 0.5);
    const y = 11.53 + (6.1 * run) / d;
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
      add(u, 17.04, z + side * 7.24, 5.97, 1.96, 0.14, window);
      add(u, 17.04, z + side * 7.37, 0.16, 1.99, 0.12, navy);
    }
  }
  // Window banks on both floors, with a double-height bay beneath the sign.
  for (const [v, y, n, h] of [
    [-13, 6.04, 6, 3.13],
    [0, 6.04, 5, 3.13],
    [12, 6.04, 5, 3.13],
    [20, 6.04, 3, 3.13],
    [-13, 10.85, 6, 2.38],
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
    ["54", 16.13, 0.47],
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
              pitch * 1.01,
              pitch * 1.01,
              navy,
            );
    }
  for (let k = -9; k <= 9; k++) {
    const v = z + k * 3;
    add(west - 6.21, 1.04, v, 0.85, 4.51, 0.83, 0x463934);
    add(west - 6.21, 3.78, v, 0.091, 1.16, 0.091, navy);
  }
  for (const y of [3.74, 4.31]) add(west - 6.21, y, z, 0.1, 0.082, 54, navy);
}
