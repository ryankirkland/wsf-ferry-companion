import type { boxes } from "./boxes";
type District = ReturnType<typeof boxes>;

// Break up long low-rise envelopes on the northern waterfront, using
// their mapped lengths, depths and roof heights. The stepped courts and
// projecting balconies are illustrative.
export function terraces(
  { anchored }: District,
  x: number,
  z: number,
  w: number,
  d: number,
  h: number,
  a: number,
) {
  const add = anchored(x, z);
  const c = Math.cos(a),
    s = Math.sin(a),
    front = Math.sign(s) || 1;
  function part(
    u: number,
    v: number,
    y: number,
    width: number,
    depth: number,
    height: number,
    tint: number,
    kind = 0,
  ) {
    add(
      x + c * u - s * v,
      y,
      z + s * u + c * v,
      width,
      height,
      depth,
      tint,
      a,
      kind,
    );
  }
  const count = Math.max(3, Math.ceil(w / 18)),
    bay = w / count;
  const finishes = [0xc5b7a2, 0xcfcfc6, 0x886659, 0x587281, 0x93806e];
  const seed = Math.abs(x + z);
  const glass = 0x3d5867;
  part(0, 0, 0.14, w, d, 9.2, 0x826c59);
  for (let j = 0; j < count; j++) {
    const u = -w / 2 + (j + 0.5) * bay;
    const tint = finishes[(seed + Math.floor(j / 3)) % finishes.length]!;
    const setback = j % 3 === 1 ? 5 : 1;
    const face = front * (d / 2 - setback);
    const top = h - ((j + seed) % 3 === 1 ? 3.2 : 0);
    part(u, (front * d) / 2, 2.51, bay - 0.74, 0.51, 4.21, glass, 2);
    part(
      u,
      front * (d / 2 + 0.54),
      4.42,
      bay - 0.35,
      2.21,
      0.23,
      seed % 3 === 1 ? 0x975638 : 0x38635d,
    );
    part(
      u,
      (-front * setback) / 2,
      (4.61 + top) / 2,
      bay,
      d - setback,
      top - 4.61,
      tint,
      4,
    );
    part(u, face, (top + 4.6) / 2, bay * 0.72, 0.9, top - 4.6, glass, 3);
    part(
      u,
      (-front * setback) / 2,
      top + 0.19,
      bay + 0.17,
      d - setback + 0.64,
      0.52,
      0x656862,
    );
    if ((seed + j) % 3 === 0)
      part(
        u,
        -front * d * 0.21,
        top + 1.64,
        bay * 0.66,
        d * 0.31,
        2.67,
        0x8e928e,
      );
    for (let floor = 5; floor < top - 2.9; floor += 3.23) {
      const width = (j % 2 ? 0.59 : 0.93) * bay;
      part(u, face + front * 0.92, floor, width, 2.67, 0.26, 0xd3cabc);
      part(u, face + front * 2.12, floor + 0.61, width, 0.14, 1.04, 0x57747d);
      part(u, face + front * 2.12, floor + 1.16, width, 0.17, 0.12, 0xddd4bf);
    }
  }
}
