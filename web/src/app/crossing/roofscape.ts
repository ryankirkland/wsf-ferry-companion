import type { boxes } from "./boxes";

// Local dimensions in metres. Set the lift overrun near one end and
// run ducting across to the condensers, leaving a walkable perimeter.
export function serviceRoof(
  add: ReturnType<typeof boxes>["add"],
  x: number,
  z: number,
  w: number,
  d: number,
  y: number,
  angle: number,
) {
  const c = Math.cos(angle),
    s = Math.sin(angle);
  const side = Math.cos(x - z) > 0 ? 1 : -1;
  const offset = 0.19 * d * Math.sin(z);
  function place(
    u: number,
    v: number,
    bottom: number,
    width: number,
    depth: number,
    height: number,
    tint: number,
  ) {
    u *= side;
    v += offset;
    add(
      x + c * u - s * v,
      y + bottom + height / 2,
      z + s * u + c * v,
      width,
      height,
      depth,
      tint,
      angle,
    );
  }
  const core = Math.min(11, w * 0.3),
    rise = 2.9 + 1.15 * Math.sin(x);
  const lift = -w * 0.22;
  place(lift, 0, 0, core, 6, rise, 0x81796b);
  place(lift, 0, rise, core + 0.45, 6.42, 0.28, 0xc4bfb1);
  for (const end of [-1, 1]) {
    place(lift, 3 * end, rise * 0.31, core * 0.73, 0.16, rise * 0.51, 0x393d3c);
  }
  const run = w * 0.43;
  place(lift + run / 2, 0, 0.15, run, 1.23, 0.87, 0x92989a);
  const count = 1 + Math.abs(z % 3);
  for (let i = 0; i < count; i++) {
    const v = (i - (count - 1) / 2) * 3.08;
    place(lift + run, v, 0, 4.4, 2.9, 0.38, 0x343939);
    place(lift + run, v, 0.38, 4, 2.5, 1.48, 0xb9b8af);
    for (const edge of [-1, 1]) {
      place(lift + run + edge, v, 1.86, 1.46, 1.46, 0.14, 0x454a4b);
      place(lift + run + edge * 2, v, 0.63, 0.12, 2.13, 0.88, 0x565f63);
    }
  }
}
