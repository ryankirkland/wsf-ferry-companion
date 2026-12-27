import type { boxes } from "./boxes";

// Second & Seneca, stepped stone facing and patinated dome. Heights
// are relative to the parcel centre. The overall envelope is 96 m.
export function seneca({ anchored }: ReturnType<typeof boxes>) {
  const x = 21692,
    z = -4900,
    a = -0.55,
    c = Math.cos(a),
    s = Math.sin(a);
  const add = anchored(x, z);
  const ivory = 0xa9a9a0,
    stone = 0x969995,
    glass = 0x526f81;
  function part(
    u: number,
    v: number,
    y: number,
    w: number,
    h: number,
    d: number,
    color: number,
    kind = 0,
  ) {
    add(x + c * u - s * v, y, z + s * u + c * v, w, h, d, color, a, kind);
  }
  part(0, 0, 15, 69, 38, 52, stone, 4);
  for (let j = 0; j < 5; j++) {
    const u = -27 + j * 13.5,
      h = 52 + j * 6;
    part(u, 0, (h + 34) / 2, 13.56, h - 34, 48, ivory, 4);
    part(u, 0, h, 13.8, 1, 48.8, stone);
    const base = j === 0 ? 34 : h - 6;
    for (let row = base + 2; row < h; row += 4)
      part(u - 6.84, 0, row, 0.49, 2.41, 46, 0x47545a, 3);
    for (const sign of [-1, 1]) {
      part(u, sign * 24, (h + 34) / 2, 9.6, h - 34, 0.47, glass, 3);
      for (let i = 38; i < h; i += 4)
        part(u, sign * 24, i, 13.53, 0.63, 0.81, ivory);
    }
  }
  const cx = x + 17 * c - 7 * s,
    cz = z + 17 * s + 7 * c;
  for (let i = 0; i < 24; i++) {
    const theta = (Math.PI * i) / 12;
    const ring = (y: number, r: number, h: number, tint: number, kind = 0) => {
      add(
        cx + r * Math.cos(theta),
        y,
        cz + r * Math.sin(theta),
        1.6,
        h,
        r * 0.274,
        tint,
        theta,
        kind,
      );
    };
    ring(70, 13.04, 26, ivory, 4);
    ring(81.3, 13.36, 1.52, stone);
    ring(83, 13.4, 1.89, glass);
    ring(84.07, 13.6, 0.56, ivory);
  }
  for (let j = 0; j < 9; j++) {
    // Intersecting square plates approximate a round, shallow cap.
    const r = 14.34 * Math.sqrt(1 - (j / 9) ** 2);
    for (let k = 0; k < 6; k++)
      add(
        cx,
        84.75 + j * 1.29,
        cz,
        r * 1.411,
        1.36,
        r * 1.411,
        0x40897e,
        (k * Math.PI) / 12,
        0,
        1 - Math.sqrt((81 - (j + 1) ** 2) / (81 - j * j)),
      );
  }
}
