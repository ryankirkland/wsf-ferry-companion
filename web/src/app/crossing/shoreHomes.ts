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
  height: number,
  shade: number,
  angle: number,
) {
  const { width, depthSize } = houseSize(x, z, w, d);
  add(x, height * 0.5 - 3, z, width, height + 6, depthSize, shade, angle, 1);
  const style = Math.sin(x * 0.36 + z * 0.13);
  const crossGable = width < 1.48 * depthSize && style > -0.24;
  const rise = Math.min(
    4.6,
    Math.min(width, depthSize) * (0.19 + 0.19 * Math.abs(Math.sin(x))),
  );
  add(
    x,
    height + rise * 0.5 - 0.12,
    z,
    (crossGable ? depthSize : width) + 1,
    rise,
    (crossGable ? width : depthSize) + 1,
    [0x343638, 0x57483e, 0x4e5551, 0x69493c][Math.abs(x) % 4]!,
    crossGable ? angle + Math.PI / 2 : angle,
    0,
    crossGable || style < -0.61 ? -0.99 : 0.58,
  );

  let projection = 0;
  // A varied projecting bay beneath the eaves on wider homes.
  if (width > 9 && depthSize > 6 && style > 0.21) {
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
  } else if (width > 7 && Math.cos(x) > -0.35) {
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
    (projection > 0 || Math.cos(z * 0.78 + x * 0.87) > 0.25)
  ) {
    const level = floorRise + (height > 6.55 ? (height - floorRise) * 0.5 : 0);
    const span = width * (0.57 + 0.31 * Math.abs(Math.sin(x * 0.67)));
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
  if (style < 0.67)
    add(tx, height + 0.5 * rise, tz, 0.92, rise + 1.54, 0.91, 0x84594a, angle);
  add(
    x,
    height - 0.38,
    z,
    width + 0.85,
    0.32,
    depthSize + 0.85,
    0xece7de,
    angle,
  );
}
