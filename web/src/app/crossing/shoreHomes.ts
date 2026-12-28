import type { boxes } from "./boxes";

export const floorRise = 1.4;

// Large waterfront parcels include a yard. Vary the occupied area
// independently on each axis and use it for the tree exclusion too.
export function houseSize(x: number, z: number, w: number, d: number) {
  return {
    width: Math.min(w * 0.81, 15 + 6 * Math.sin(x * 0.43 + z * 0.29)),
    depthSize: Math.min(d * 0.76, 14 + 5 * Math.cos(x * 0.79 - z * 0.23)),
  };
}

// All structures share the terrain sample at the house centre.
// The lower six metres of each wall extend into the sloping bank.
export function shoreHome(
  add: ReturnType<typeof boxes>["add"],
  x: number,
  z: number,
  w: number,
  d: number,
  mappedHeight: number,
  finish: number,
  angle: number,
  estimated = false,
) {
  const { width, depthSize } = houseSize(x, z, w, d);
  // Preserve known heights. Among unmeasured parcels mix lower cedar
  // cabins with taller houses that step back behind a one-storey wing.
  // Reprojected fast-service coordinates are fractional. Use integer
  // keys for discrete styles and palette indices on every chart.
  const profile = Math.round(Math.abs(17 * x + 31 * z)) % 7;
  const cabin = estimated && profile === 1;
  const stepped = estimated && profile === 6 && width > 8 && depthSize > 5;
  const lodge = cabin && depthSize > 8;
  const height = cabin
    ? Math.min(mappedHeight, 4.7)
    : stepped
      ? 4.94
      : mappedHeight;
  const shade = lodge
    ? 0x435647
    : cabin
      ? 0x83563d
      : stepped
        ? 0x616f6e
        : profile === 5
          ? 0x52656c
          : finish;
  add(x, height * 0.5 - 3, z, width, height + 6, depthSize, shade, angle, 1);
  const style = Math.sin(x * 0.36 + z * 0.13);
  const crossGable = width < 1.48 * depthSize && style > -0.24;
  const rise = Math.min(
    4.6,
    Math.min(width, depthSize) * (0.19 + 0.19 * Math.abs(Math.sin(x))),
  );
  if (stepped) {
    const offset = 0.164 * width;
    const east = x + offset * Math.cos(angle),
      south = z + offset * Math.sin(angle);
    add(
      x,
      height + 0.09,
      z,
      width + 0.76,
      0.32,
      depthSize + 0.85,
      0x343b3e,
      angle,
    );
    add(
      east,
      height + 1.51,
      south,
      width * 0.56,
      3.1,
      depthSize * 0.81,
      0x73634e,
      angle,
    );
    add(
      east,
      height + 3.67,
      south,
      width * 0.56 + 1.55,
      1.53,
      depthSize * 0.81 + 1.64,
      0x333e44,
      angle,
      0,
      -0.98,
    );
    for (const side of [-1, 1]) {
      const end = side * width * 0.28;
      const ex = east + end * Math.cos(angle),
        ez = south + end * Math.sin(angle);
      add(
        ex,
        height + 1.64,
        ez,
        0.31,
        1.73,
        depthSize * 0.61,
        0x4a6066,
        angle,
        14,
      );
      for (const offset of [-0.14, 0.14])
        add(
          ex - offset * depthSize * Math.sin(angle),
          height + 1.64,
          ez + offset * depthSize * Math.cos(angle),
          0.38,
          1.81,
          0.122,
          0x332b29,
          angle,
        );
      add(ex, height + 2.75, ez, 0.79, 0.17, depthSize * 0.85, 0x45413a, angle);
      const reach = side * depthSize * 0.41;
      const px = east - reach * Math.sin(angle),
        pz = south + reach * Math.cos(angle);
      add(px, height + 1.69, pz, width * 0.49, 1.94, 0.21, 0x44606a, angle, 14);
      for (const k of [-1, 0, 1])
        add(
          px + k * width * 0.128 * Math.cos(angle),
          height + 1.69,
          pz + k * width * 0.128 * Math.sin(angle),
          0.112,
          2.05,
          0.36,
          0x383932,
          angle,
        );
    }
  } else
    add(
      x,
      height + rise * 0.5 - 0.12,
      z,
      (crossGable ? depthSize : width) + 1,
      rise,
      (crossGable ? width : depthSize) + 1,
      [0x343638, 0x57483e, 0x4e5551, 0x69493c][Math.round(Math.abs(x)) % 4]!,
      crossGable ? angle + Math.PI / 2 : angle,
      0,
      lodge || crossGable || style < -0.61 ? -0.99 : 0.58,
    );

  let projection = 0;
  // A varied projecting bay beneath the eaves on wider homes.
  if (!stepped && !lodge && width > 9 && depthSize > 6 && style > 0.21) {
    projection = 1.55;
    const radius = width * 0.21 * Math.sign(Math.sin(z));
    const a = x + Math.cos(angle) * radius,
      b = z + Math.sin(angle) * radius;
    add(
      a,
      height * 0.34 - 3,
      b,
      width * 0.42,
      height * 0.68 + 6,
      depthSize + 2 * projection,
      shade,
      angle,
      1,
    );
    add(
      a,
      height * 0.68 + 0.66,
      b,
      width * 0.45,
      1.42,
      depthSize + 3.6,
      0x494844,
      angle,
      0,
      0.74,
    );
  } else if (!stepped && width > 7 && Math.cos(x) > -0.35) {
    projection = 0.095 * depthSize;
    const shift = width * 0.21;
    add(
      x + shift * Math.cos(angle),
      height * 0.5 - 3,
      z + shift * Math.sin(angle),
      width * 0.32,
      height + 6,
      depthSize + 2 * projection,
      shade,
      angle,
      1,
    );
    add(
      x + shift * Math.cos(angle),
      height + 1.56,
      z + shift * Math.sin(angle),
      depthSize * 1.23,
      3.4,
      width * 0.36,
      0x484745,
      angle + Math.PI / 2,
      0,
      -0.99,
    );
  }
  if (
    width > 6 &&
    depthSize > 5 &&
    (cabin || stepped || projection > 0 || Math.cos(z * 0.78 + x * 0.87) > 0.25)
  ) {
    const level = floorRise + (height > 6.55 ? (height - floorRise) * 0.5 : 0);
    const span = lodge
      ? width * 0.99
      : width * (0.57 + 0.31 * Math.abs(Math.sin(x * 0.67)));
    const reach = Math.max(
      projection + 1.32,
      1.82 + 0.88 * Math.abs(Math.cos(z * 0.31)),
    );
    const c = Math.cos(angle),
      s = Math.sin(angle);
    const posts = Math.max(2, Math.ceil(span / 4.3));
    for (const edge of [-1, 1]) {
      const place = (
        u: number,
        v: number,
        y: number,
        w: number,
        h: number,
        d: number,
        color: number,
      ) =>
        add(
          x + c * u - s * v * edge,
          y,
          z + s * u + c * v * edge,
          w,
          h,
          d,
          color,
          angle,
        );
      const rim = depthSize * 0.5 + reach - 0.15;
      place(0, rim - reach * 0.5, level, span, 0.33, reach, 0x806e5b);
      place(0, rim - 0.09, level + 0.94, span, 0.14, 0.14, 0xd3caba);
      place(0, rim - 0.09, level + 0.46, span, 0.077, 0.1, 0x8a7d6e);
      for (let j = 0; j <= posts; j++) {
        const u = (j / posts - 0.5) * (span - 0.32);
        place(
          u,
          rim - 0.09,
          level * 0.5 - 10,
          0.25,
          level + 22,
          0.25,
          0x6d6257,
        );
        place(u, rim - 0.09, level - 0.58, 0.39, 0.89, 0.39, 0x948c82);
      }
    }
  }
  const tx = x + Math.cos(angle) * width * 0.27,
    tz = z + Math.sin(angle) * width * 0.27;
  if (!stepped && style < 0.67)
    add(tx, height + 0.5 * rise, tz, 0.92, rise + 1.54, 0.91, 0x84594a, angle);
  add(
    x,
    height - 0.38,
    z,
    width + 0.85,
    0.32,
    depthSize + 0.85,
    lodge ? 0x6d5942 : 0xece7de,
    angle,
  );
}
