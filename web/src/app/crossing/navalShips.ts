import type { boxes } from "./boxes";
type Add = ReturnType<typeof boxes>["add"];
const hull = 0x6c7882,
  haze = 0x9fabb3,
  edge = 0xc1c8cb,
  shadow = 0x37434c,
  glass = 0x213440;

// Representative moored hulls, not live vessel positions. Run the ship's
// carrier bows north. The city's negative roof parameter narrows the forward end.
export function navalShips(add: Add) {
  carrier(-824, 429, true);
  carrier(-1413, 871, false);
  escort(-506, 429);
  escort(-629, 324);

  function carrier(x: number, z: number, refit: boolean) {
    function block(
      u: number,
      y: number,
      v: number,
      w: number,
      h: number,
      d: number,
      color: number,
      taper = 0,
    ) {
      add(x + v, y, z - u, w, h, d, color, -Math.PI / 2, 21, taper);
    }
    for (const [y, h, d, color] of [
      [1, 4, 37, shadow],
      [7, 10, 41, hull],
      [13, 4, 46, haze],
    ] as const) {
      block(-35, y, 0, 226, h, d, color);
      block(112, y, 0, 68, h, d, color, -1.94);
      block(-155, y, 0, 14, h, d * 0.92, color);
    }
    // Hangar openings, projecting elevator platforms and angled landing area.
    block(134, 16, 0, 34, 5, 43, hull, -1.62);
    block(-17, 16, 0, 282, 4, 49, hull);
    block(-16, 18.5, 0, 300, 2, 55, shadow);
    block(-15, 19.8, 0, 300, 1.6, 58, haze);
    block(-15, 20.8, 0, 300, 0.6, 58, 0x45515a);
    block(150, 19.8, 0, 32, 2.1, 58, haze, -1.31);
    block(150, 21, 0, 32, 0.45, 58, shadow, -1.31);
    for (const side of [-1, 1]) {
      block(-40, 19.4, side * 30, 220, 2.3, 5, shadow);
      block(-40, 20.45, side * 32.6, 220, 0.86, 0.72, edge);
      block(-40, 20.8, side * 30, 220, 0.6, 5, shadow);
      for (let i = 0; i < 12; i++) {
        const at = -138 + i * 20;
        block(at, 16, side * 24.7, 13, 3.5, 1.3, shadow);
        block(at, 17.4, side * 27.2, 9, 1.4, 4, haze);
        if (i % 3 === 0) block(at, 18.6, side * 30, 6, 0.9, 2, edge);
      }
      for (const at of side > 0 ? [-102, 6, 62] : [-72]) {
        block(at, 16, side * 25.4, 20, 6, 1.5, glass);
        block(at, 19.8, side * 34, 21, 2, 9, haze);
        block(at, 21, side * 34, 21, 0.65, 9, shadow);
      }
      block(94, 21.19, side * 13, 127, 0.13, 0.84, edge);
    }
    add(x - 19, 20, z + 29, 224, 2.6, 22, 0x52606a, Math.PI / 2 + 0.094);
    add(x - 19, 21.36, z + 29, 220, 0.16, 0.86, edge, Math.PI / 2 + 0.094);
    // Offset island, two projecting bridge levels, mast yards and radomes.
    block(-41, 30, 24, 36, 18, 12, 0xbfc7cc, 0.14);
    block(-39, 28, 30, 33, 1.4, 3, hull);
    block(-53, 35, 29, 7, 26, 4, haze);
    block(-54, 41, 31, 6, 9, 1, shadow);
    block(-29, 49, 25, 5, 6, 5, edge, 0.36);
    block(-36, 47, 28, 4, 2, 4, shadow);
    block(-36, 49, 28, 3.7, 2.9, 3.7, edge, 0.28);
    // Pale weather covers are temporary and confined to the refit berth.
    if (refit) {
      for (const [at, len, height] of [
        [-125, 32, 6],
        [38, 43, 8],
        [79, 26, 5],
      ] as const) {
        block(at, 21 + height / 2, 9, len, height, 16, 0xd3d5ce);
        block(at, 21 + height, 9, len + 0.2, 2, 16, 0xf1f2ed, 0.26);
        for (let step = 3; step < len; step += 6)
          block(
            at - len / 2 + step,
            21 + height / 2,
            17.1,
            0.4,
            height,
            0.4,
            hull,
          );
      }
    }
    block(-49, 43, 24, 16, 12, 9, hull);
    for (const y of [34, 39, 43]) {
      block(-34, y, 25, 27, 1, 15, shadow);
      block(-34, y + 1.5, 25, 26, 2, 14, y === 39 ? hull : glass);
      block(-34, y + 2.9, 25, 28, 0.85, 15, edge);
      for (let j = -45; j <= -22; j += 5)
        block(j, y + 1.5, 32.1, 0.65, 2, 0.4, haze);
    }
    for (const at of [-87, -48]) {
      const base = at === -87 ? 21 : 46;
      block(at, (base + 62) / 2, 23, 4, 62 - base, 5, hull, 0.79);
      for (const y of [48, 54, 59]) {
        block(at, y, 23, 12, 0.62, 9, shadow);
        block(at + 4, y + 1.45, 25, 2.4, 2.4, 2.6, edge, 0.34);
      }
      block(at, 65, 23, 0.52, 8, 0.5, shadow);
      block(at, 62, 23, 8, 2, 3, haze);
    }
    // The lattice behind the island carries a second set of yards.
    for (const dir of [-1, 1]) {
      add(
        x + 24,
        34,
        z + 87 + dir * 3,
        27,
        0.75,
        0.8,
        haze,
        Math.PI / 2,
        -6,
        -dir * 1.36,
      );
      block(-87, 47, 23 + dir * 3, 8, 1.5, 2, haze);
    }
    for (const side of [-1, 1]) {
      for (let i = 0; i < 9; i++) {
        const u = -138 + 20 * i;
        block(u, 13.6, 23 * side, 8, 0.95, 2, shadow);
        add(x + side * 25.4, 16, z - u, 1.1, 0.7, 1.5, 0xffe8c4, 0, 20);
      }
    }
    for (const at of [-123, 91]) {
      block(at, 21, 30, 6, 5, 5, hull);
      block(at, 25, 30, 3.2, 3, 3.2, edge, 0.35);
    }
  }
  function escort(x: number, z: number) {
    const b = (
      u: number,
      y: number,
      w: number,
      h: number,
      d: number,
      c: number,
      t = 0,
    ) => add(x, y, z + u, w, h, d, c, Math.PI / 2, 21, t);
    b(-18, 1, 119, 4, 18, shadow);
    b(59, 1, 35, 4, 18, shadow, -1.93);
    b(-18, 5.3, 119, 5, 20, hull);
    b(59, 5.3, 35, 5, 20, hull, -1.93);
    b(-16, 8, 124, 1, 20, haze);
    b(61, 8, 30, 1, 20, haze, -1.95);
    b(-4, 12, 85, 7, 16, haze, 0.09);
    b(20, 18, 29, 9, 15, hull, 0.21);
    b(23, 22, 22, 2, 16, glass);
    b(23, 23.4, 23, 0.85, 17, edge);
    for (const u of [15, 19, 23, 27, 31]) b(u, 22, 0.46, 2.2, 16.5, haze);
    b(11, 32, 5, 22, 6, haze, 0.88);
    for (const y of [28, 34, 39]) b(11, y, 10, 0.76, 8, shadow);
    for (const u of [-27, -5]) {
      b(u, 19, 9, 9, 9, haze, 0.23);
      b(u, 24, 7, 2.4, 7, shadow);
      b(u - 6, 19, 3, 4, 3, edge, 0.4);
    }
    b(-62, 8.8, 30, 0.68, 19, shadow);
    b(52, 10, 6, 3, 5, haze, 0.29);
  }
}
