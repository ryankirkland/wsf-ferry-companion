import type { boxes } from "./boxes";
type Add = ReturnType<typeof boxes>["add"];

// Bremerton's float fingers are mapped as lines, with no recorded width.
// Keep the floating decks low, with timber piles and separate mooring slips.
export function harbor(
  add: Add,
  x: number,
  z: number,
  w: number,
  d: number,
  a: number,
) {
  const c = Math.cos(a),
    s = Math.sin(a);
  function place(
    u: number,
    y: number,
    v: number,
    length: number,
    h: number,
    width: number,
    paint: number,
    taper = 0,
  ) {
    add(
      x + c * u - s * v,
      y,
      z + s * u + c * v,
      length,
      h,
      width,
      paint,
      a,
      0,
      taper,
    );
  }
  const timber = 0x554942,
    white = 0xf1eee1;
  if (d <= 1 || w < 10) {
    place(0, 0.53, 0, w, 0.56, Math.max(1.25, d), 0x9b8d79);
    for (let i = 1; i < w; i += 11)
      place(i - w / 2, 1.56, 0, 0.48, 4, 0.48, timber);
    if (w >= 19 && w < 26 && z < -42) {
      const h = 8 + Math.abs(x % 8);
      place(1, 0.67, 3.8, 10, 1.5, 3.25, white, 0.13);
      place(1, 1.44, 3.8, 9.5, 0.33, 3, 0x243b44);
      place(1, 1.89, 3.8, 5, 0.75, 2.7, white, 0.14);
      place(1, 2.32, 3.8, 4, 0.47, 2.28, 0x405662);
      place(0, 2.2 + h / 2, 3.8, 0.13, h, 0.13, white);
      place(2, 3.6, 3.8, 4, 0.21, 0.21, white);
    }
    return;
  }
  place(0, 2.45, 0, w, 1.1, d, 0x8b8377);
  for (const side of [-1, 1]) {
    const edge = side * (d / 2 - 0.35);
    place(0, 2.6, edge, w, 0.45, 1.02, timber);
    for (let i = 0; i < 3; i++)
      place(0, 3.18 + i * 0.4, edge, w, 0.075, 0.09, 0xc2c6b7);
    for (let j = 1; j < w; j += 3.1)
      place(j - w / 2, 3.52, edge, 0.11, 1.1, 0.11, white);
    for (let j = 2; j < w; j += 7) {
      place(j - w / 2, 1, edge, 1.1, 4, 1, timber);
      place(j - w / 2, 2.25, edge + side * 0.53, 0.92, 3.9, 0.64, 0x28282a);
      place(j - w / 2, 4.27, edge + side * 0.53, 0.94, 0.24, 0.68, 0xdfaa51);
    }
    if (d >= 16) place(0, 3.03, side * d * 0.26, w, 0.05, 0.12, 0xe0d8a8);
  }
  if (w > 60 && d > 16) {
    // Covered passenger walkway, fascia, framing and glazed waiting room.
    place(-w * 0.14, 5.5, 0, w * 0.64, 4.9, 6, 0x425869);
    place(-w * 0.14, 7.92, 0, w * 0.66, 0.47, 7.7, 0xcac6b9);
    place(-w * 0.14, 8.57, 0, w * 0.66, 1.1, 7.7, 0x335765, 0.18);
    for (let i = 0; i < w * 0.64; i += 2.9)
      place(i - w * 0.46, 5.4, 0, 0.16, 5.2, 6.3, 0xadb2ad);
    for (let i = 0; i < 4; i++)
      place(-w * 0.14, 3.4 + 1.23 * i, 0, w * 0.64, 0.11, 6.19, 0xd3d5ce);
  }
}

// Follow the stepped seawall south of the Bremerton apron.
export function promenade(add: Add) {
  const edge = [
    [-42, 8],
    [-14, 49],
    [-14, 59],
    [-91, 133],
    [-132, 138],
  ] as const;
  for (let i = 1; i < edge.length; i++) {
    const [x, z] = edge[i - 1]!,
      [tx, tz] = edge[i]!;
    const a = Math.atan2(tz - z, tx - x),
      c = Math.cos(a),
      s = Math.sin(a),
      length = Math.hypot(tx - x, tz - z);
    const place = (
      u: number,
      v: number,
      y: number,
      w: number,
      h: number,
      d: number,
      color: number,
    ) => add(x + c * u - s * v, y, z + s * u + c * v, w, h, d, color, a);
    place(length / 2, 2.6, 1.15, length + 2, 4.1, 6, 0x777369);
    place(length / 2, 2.6, 3.24, length + 2, 0.22, 6.4, 0xb2a58f);
    for (let j = 0; j < 4; j++)
      place(length / 2, 0, 3.5 + j * 0.29, length, 0.065, 0.09, 0x414648);
    for (let j = 0; j < length; j += 2.7) {
      place(j, 0, 3.83, 0.11, 1.22, 0.11, 0x33434a);
      place(j, -0.58, 1, 0.52, 4.5, 0.48, 0x454039);
    }
    for (let j = 6; j < length; j += 15) {
      place(j, 1.3, 6, 0.16, 5.6, 0.16, 0x313a40);
      place(j, 1.3, 8.79, 0.58, 0.7, 0.58, 0xf4e2b9);
      place(j, 1.3, 9.23, 0.74, 0.21, 0.74, 0x253841);
      place(j + 2, 4, 3.9, 2.6, 0.61, 0.64, 0x69462f);
    }
  }
}
