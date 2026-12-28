import type { boxes } from "./boxes";

type Add = ReturnType<typeof boxes>["add"];
const steel = 0x465458,
  shop = 0x818a86,
  trim = 0xc7c3af,
  red = 0x964637;

// Harbor Island's north face. The long fingers run north, across the
// view from a ferry bound for Colman Dock. Dry dock contents are scenic.
export function harborIsland(add: Add) {
  for (const [x, z, length, w] of [
    [20040, -2748, 157, 36],
    [20145, -2797, 195, 45],
    [20458, -2796, 172, 13],
  ] as const) {
    const mid = z - length / 2;
    add(x, 1, mid, w, 5, length, 0x443e36);
    if (w < 20) continue;
    for (const side of [-1, 1]) {
      const edge = x + side * (w / 2 - 3);
      add(edge, 7, mid, 6, 15, length, steel);
      add(edge, 14.7, mid, 6.2, 1.2, length, trim);
      for (let i = 7; i < length; i += 28)
        add(edge, 15.9, z - i, 4, 1.6, 5, 0xffdf9a, 0, 20);
    }
    add(x, 9, mid, w - 16, 11, length * 0.75, red);
    add(
      x,
      10,
      mid - length * 0.375 - 6,
      12,
      12,
      w - 16,
      red,
      -Math.PI / 2,
      0,
      -1.86,
    );
    add(
      x,
      17,
      mid - length * 0.375 - 6,
      12,
      6.2,
      w - 16,
      0x2a414b,
      -Math.PI / 2,
      0,
      -1.79,
    );
    add(x, 17, mid, w - 16, 6, length * 0.75, 0x2a414b);
    add(x, 23, mid + 29, w - 20, 13, 24, trim);
    add(x, 30, mid + 29, w - 14, 3, 16, steel);
    add(x, 32, mid + 29, w - 13, 1, 17, trim);
    add(x, 39, mid + 29, 1.4, 15, 2, steel);
  }
  for (const [x, z, reach, rise] of [
    [20089, -2850, 39, 47],
    [20182, -2952, -37, 61],
    [20289, -2896, -45, 36],
    [20455, -2810, 32, 48],
  ] as const) {
    const tilt = Math.atan2(rise, reach);
    add(x, 1, z, 16, 6, 18, 0x48433e);
    add(x, 13, z, 5, 26, 6, steel);
    add(x, 21, z, 12, 7, 9, 0xac8a53);
    add(x, 33, z, 2, 20, 2, steel);
    add(
      x + reach / 2,
      24 + rise / 2,
      z,
      Math.hypot(reach, rise),
      2.3,
      2.5,
      0xb99157,
      tilt,
      -3,
    );
    add(
      x + reach / 2,
      33.5 + rise / 2,
      z,
      Math.hypot(reach, rise - 19),
      0.79,
      0.8,
      steel,
      Math.atan2(rise - 19, reach),
      -3,
    );
    const hook = 38;
    const top = 24 + rise;
    add(x + reach, (top + hook) / 2, z, 0.68, top - hook, 0.68, steel);
    add(x + reach, hook, z, 2.9, 3, 2.9, red);
  }
  for (const [x, z, w, h, d] of [
    [20187, -2676, 77, 26, 124],
    [20298, -2670, 84, 34, 153],
    [20416, -2692, 121, 19, 106],
    [20573, -2708, 92, 24, 128],
    [20788, -2871, 113, 16, 122],
  ] as const) {
    add(x, h / 2 + 2, z, w, h, d, shop);
    add(x, h + 2, z, w + 2, 1.7, d + 2, trim);
    for (let i = -w / 2 + 12; i < w / 2; i += 23) {
      add(x + i, 10, z - d / 2, 17, 16, 1, steel);
      add(x + i, h + 3, z, 9, 3, d * 0.79, 0x59666a);
      add(x + i, 19, z - d / 2, 4, 1.2, 2, 0xffd293, 0, 20);
    }
  }
  // Receding high bridge over the Duwamish. Keep the navigable
  // channel between piers and thicken the girder near its supports.
  add(20610, 47, -995, 1665, 5, 31, 0x938f84);
  for (let i = -4; i <= 5; i++) {
    const x = 20610 + i * 185;

    for (const side of [-1, 1]) {
      add(x - 92, 23, -995 + side * 10, 7, 46, 7, 0x8c8880);
      if ((i === -4 && side === -1) || (i === 5 && side === 1)) continue;
      add(x - 92 + side * 26, 42, -995, 53, 6, 25, 0x7c776d, side * 0.083, -3);
    }
  }
}
