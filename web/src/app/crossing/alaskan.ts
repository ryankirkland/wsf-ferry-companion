import type { boxes } from "./boxes";
type District = ReturnType<typeof boxes>;

// The mapped northbound lanes bend northwest north of Colman Dock.
// Use the street grid from Pier 54 to the Aquarium. Local +Z runs south.
const angle = -Math.atan(0.62);
const originX = 21510,
  originZ = -4784;
export const avenueFrame = `
vec2 northAvenue(vec2 p){
 vec2 along=normalize(vec2(.62,1.));
 vec2 delta=p-vec2(${originX}.0,${originZ}.0);
 return abs(vec2(dot(delta,vec2(along.y,-along.x)),dot(delta,along)));
}
`;
export function avenuePoint(x: number, z: number) {
  return [
    originX + Math.cos(angle) * x - Math.sin(angle) * z,
    originZ + Math.sin(angle) * x + Math.cos(angle) * z,
  ] as const;
}
export function waterfrontTraffic(anchored: District["anchored"]) {
  const add = anchored(20700, -4500);
  function part(
    x: number,
    z: number,
    y: number,
    w: number,
    d: number,
    h: number,
    color: number,
  ) {
    const [east, south] = avenuePoint(x, z);
    add(east, y, south, w, h, d, color, angle);
  }
  part(0, 0, 3.11, 17.5, 348, 0.98, 0x4b5052);
  // Rotate the short transition between the two street tangents.
  add(21603.84, 3.1, -4627.1, 22.2, 0.91, 24, 0x87847e, -0.233);
  add(21603.84, 3.564, -4627.1, 17.35, 0.063, 24, 0x494d4f, -0.233);
  for (const side of [-1, 1]) {
    add(
      21603.84 + side * 8.98,
      3.65,
      -4627.1 - side * 2.13,
      1.1,
      0.16,
      18.7 + side * 0.82,
      0xb8b5ab,
      -0.233,
    );
    add(
      21603.84 + side * 0.205,
      3.614,
      -4627.1,
      0.15,
      0.028,
      19.3,
      0xe8bf65,
      -0.233,
    );
  }
  // Continue the landside paving below the bend and the crosswalk.
  part(-17.8, 139, 3.21, 15, 70, 0.62, 0xaba89d);
  add(21590, 3.2, -4634, 14, 0.61, 11, 0xaba89d);
  const crossings = [-131, -42, 43, 139];
  for (const at of crossings) {
    for (let k = -7; k <= 7; k++)
      part(k * 1.13, at, 3.626, 0.54, 4.36, 0.035, 0xe3e0d1);
    for (const side of [-1, 1]) {
      part(side * 9.35, at + side * 3, 6.25, 0.18, 0.19, 5.34, 0x405152);
      part(side * 9.35, at + side * 3, 8.69, 0.62, 0.47, 1.06, 0x21292b);
      part(side * 4.6, at + side * 3, 3.63, 7, 0.32, 0.047, 0xe3e0d1);
    }
  }
  for (const side of [-1, 1]) {
    part(side * 9.77, 0, 3.48, 2.29, 348, 0.39, 0x999b95);
    part(side * 8.7, 0, 3.68, 0.25, 348, 0.14, 0xc5bfb1);
    part(side * 0.21, 0, 3.617, 0.15, 348, 0.026, 0xe8bf65);
    for (let i = -28; i <= 28; i++) {
      if (crossings.every((at) => Math.abs(at - i * 6) > 5))
        part(side * 3.58, i * 6, 3.62, 0.13, 2.91, 0.032, 0xe8ded0);
    }
    for (let i = -6; i <= 6; i++) {
      const at = i * 26.2 + side * 6.4;
      if (crossings.some((z) => Math.abs(at - z) < 6)) continue;
      part(side * 9.24, at, 7.84, 0.21, 0.21, 8.53, 0x404a49);
      part(side * 8.36, at, 12.04, 2.08, 0.26, 0.22, 0x747877);
      part(side * 7.36, at, 11.99, 0.77, 0.62, 0.26, 0xb6b9af);
    }
  }
  traffic(anchored, false);
  traffic(anchored, true);
}

function traffic(anchored: District["anchored"], north: boolean) {
  const span = north ? 322 : 198;
  const colors = [
    0x64696b, 0x314356, 0xa5a7a7, 0xe1dfdd, 0x832e20, 0x21262e, 0xd7d4c9,
  ];
  for (const lane of [-3, -1, 1, 3]) {
    const x = lane * 1.8,
      dir = -Math.sign(lane),
      outer = Math.abs(lane) === 3;
    const count = north ? (outer ? 11 : 9) : outer ? 8 : 6;
    for (let j = 0; j < count; j++) {
      const bus = outer && j === 1,
        van = outer && j === 5;
      const phase =
        ((j + 0.49 + 0.18 * Math.sin(j * 2 + lane)) * span) / count + lane * 11;
      const add = anchored(dir * ((outer ? 6.4 : 9.3) + lane * 0.18), phase);
      const color = bus
        ? 0x336456
        : van
          ? 0xe1e3df
          : colors[(j * 3 + lane + 7) % colors.length]!;
      const d = bus ? 11.9 : van ? 5.9 : 4.25 + 0.46 * (j % 2),
        w = bus ? 2.51 : van ? 2.1 : 1.85;
      const h = bus ? 3.1 : van ? 2.39 : 1.42 + 0.24 * (j % 2);
      function part(
        y: number,
        z: number,
        width: number,
        height: number,
        length: number,
        tint: number,
        taper = 0,
      ) {
        const [east, south] = north
          ? avenuePoint(x, z * dir)
          : [21606 + x, -4499 + z * dir];
        add(
          east,
          3.6 + y,
          south,
          width,
          height,
          length,
          tint,
          north ? angle : 0,
          -4,
          taper,
        );
      }
      part(0.32, 0, w - 0.18, 0.38, d - 0.65, 0x25272a);
      part(0.72, 0, w, 0.82, d, color);
      part(
        (h + 1) / 2,
        van ? d * 0.32 : -0.18,
        w - 0.06,
        h - 1,
        bus ? d - 0.4 : van ? 1.72 : d * 0.68,
        0x283f4d,
        bus || van ? 0 : 0.19,
      );
      if (van) part(1.68, -0.95, w, 1.31, 4, color);
      part(
        h,
        0,
        bus || van ? w : w * 0.79,
        0.14,
        bus || van ? d : d * 0.48,
        bus ? 0xdbdad4 : color,
      );
      if (bus) part(3.33, -2, 1.97, 0.35, 4.2, 0x92999a);
      for (const side of [-1, 1]) {
        part(0.32, side * d * 0.31, w + 0.025, 0.63, 0.76, 0x222224);
        part(
          0.86,
          side * d * 0.5,
          w * 0.88,
          0.09,
          0.05,
          side > 0 ? 0xfff3c4 : 0xb52d1d,
        );
      }
    }
  }
}
