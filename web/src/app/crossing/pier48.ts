import type { boxes } from "./boxes";

// Mapped footprint, with illustrative overflow parking and timber bents.
// Set the deck from one offshore datum so its edge stays level over the tide.
export function pier48({ anchored }: ReturnType<typeof boxes>, angle: number) {
  const add = anchored(20700, -4500),
    c = Math.cos(angle),
    s = Math.sin(angle);
  function part(
    u: number,
    v: number,
    y: number,
    w: number,
    d: number,
    h: number,
    paint: number,
    taper = 0,
  ) {
    add(
      21606 + c * u - s * v,
      y,
      -4239 + s * u + c * v,
      w,
      h,
      d,
      paint,
      angle,
      0,
      taper,
    );
  }
  part(0, 0, 2.74, 267, 156, 1.24, 0x656361);
  for (let j = -21; j <= 21; j++) {
    const u = j * 6.28;
    part(u, 0, 1.94, 1.08, 155, 0.69, 0x51493f);
    for (const v of [-76, -69, 69, 76])
      part(u, v, 0.24, 0.8, 0.83, 3.8, 0x3e3931);
  }
  for (const v of [-77.6, 77.6]) {
    part(0, v, 3.53, 267, 0.74, 0.34, 0xb6b4a5);
    for (let j = -21; j <= 21; j++)
      part(j * 6.28, v, 4.25, 0.12, 0.12, 1.48, 0x777a75);
    part(0, v, 4.92, 267, 0.1, 0.11, 0x9e9e94);
  }
  for (let j = -12; j <= 12; j++) {
    const v = j * 6.38;
    for (const u of [132, 126, 120])
      part(u, v, 0.39, 0.87, 0.87, 4.24, 0x39332d);
    part(132.9, v, 1, 1.34, 1.32, 5.12, 0x4e453c);
    part(132.9, v, 3.63, 1.42, 1.39, 0.18, 0xb6b1a4);
    if (j % 4 === 0) {
      part(127, v, 8.55, 0.31, 0.31, 10.42, 0x62605a);
      part(127, v, 13.83, 2.34, 0.73, 0.38, 0xd8d4cb);
    }
  }
  part(132, 0, 3.55, 0.87, 156, 0.41, 0xc5c3b1);
  const paint = [0xe1e2e1, 0x374351, 0x878580, 0x872f24, 0xb4b2b0, 0x343333];
  for (let row = 0; row < 6; row++) {
    const v = 15 + row * 9.4;
    for (let i = 0; i < 29; i++) {
      const u = 22 + i * 3.21;
      part(u, v, 3.38, 0.11, 5.9, 0.03, 0xcebf92);
      if (i === 28 || Math.sin(53 * i + row * 17) < 0.45) continue;
      const color = paint[(i * 5 + row) % paint.length]!;
      part(u + 1.6, v, 3.94, 1.92, 4.68, 1.09, color);
      part(u + 1.6, v, 4.73, 1.81, 3.04, 0.61, 0x34454f, 0.18);
      part(u + 1.6, v, 5.06, 1.51, 2.41, 0.1, color);
    }
  }
}
