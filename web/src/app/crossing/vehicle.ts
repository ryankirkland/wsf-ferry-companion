import { shipyard, surface as m } from "./shipyard";
type Yard = ReturnType<typeof shipyard>;
const glass = 0x294551,
  black = 0x11191c,
  dark = 0x192427,
  rail = 0xdde3df;
export function car(
  { plate, rod, loft }: Yard,
  x: number,
  z: number,
  body: number,
  suv: boolean,
) {
  const end = Math.sign(z);
  const y = suv ? 3.79 : 3.57;
  // Taper the nose, shoulders and waist separately from the greenhouse.
  loft(
    [
      [-2.33, 0.72, -0.27, 0.05],
      [-2.15, 0.86, -0.31, 0.19],
      [-1.6, 0.91, -0.32, 0.27],
      [-0.97, 0.93, -0.32, 0.34],
      [1.46, 0.92, -0.32, 0.35],
      [2.16, 0.86, -0.31, 0.27],
      [2.3, 0.79, -0.26, 0.18],
    ].map(([t, w, b, h]) => [z + t!, w!, y + b!, y + h!]),
    body,
    0.07,
    x,
  );
  plate(x, 3.19, z, 1.54, 0.24, 3.98, black);
  plate(x, 2.927, z, 1.91, 0.011, 4.44, 0x27292a);
  plate(
    x,
    y + 0.63,
    z,
    1.69,
    0.65,
    suv ? 3.94 : 3.19,
    glass,
    m.glass,
    1.45,
    suv ? 3.24 : 2.06,
    -end * 0.21,
  );
  plate(
    x,
    y + 0.989,
    z - 0.21 * end,
    1.49,
    0.109,
    suv ? 3.28 : 2.13,
    body,
    0,
    1.28,
    suv ? 2.68 : 1.78,
  );
  plate(x, y - 0.017, z + end * 2.321, 1.42, 0.25, 0.09, black);
  for (let i = 0; i < 3; i++)
    plate(
      x,
      y - 0.116 + i * 0.061,
      z + end * 2.37,
      1.14,
      0.018,
      0.012,
      0x878c89,
    );
  for (const side of [-1, 1]) {
    if (suv)
      rod(
        [x + side * 0.59, y + 1.076, z - 1.35],
        [x + side * 0.59, y + 1.076, z + 1.35],
        0.037,
        dark,
      );
    const sx = side * 0.84;
    rod(
      [x + sx, y + 0.31, z + end * (suv ? 1.95 : 1.6)],
      [x + side * 0.716, y + 0.96, z + end * (suv ? 1.41 : 0.82)],
      0.052,
      body,
    );
    plate(
      x + side * 0.965,
      y + 0.5,
      z + end * 0.93,
      0.236,
      0.118,
      0.19,
      body,
      0,
      0.16,
      0.14,
    );
    for (const j of [-1, 1]) {
      rod(
        [x + side * 0.69, 3.27, z + j * 1.41],
        [x + side * 0.94, 3.27, z + j * 1.41],
        0.345,
        black,
        12,
      );
      rod(
        [x + side * 0.94, 3.27, z + j * 1.41],
        [x + side * 0.951, 3.27, z + j * 1.41],
        0.189,
        0xa9acaa,
        10,
      );
    }
    plate(
      x + side * 0.61,
      y + 0.06,
      z + 2.35 * end,
      0.46,
      0.134,
      0.082,
      end > 0 ? 0xbabdb5 : 0xb42f24,
    );
    plate(x + side * 0.79, y + 0.62, z, 0.115, 0.71, 0.112, body);
  }
  plate(x, y - 0.21, z + 2.33 * end, 1.79, 0.13, 0.08, dark);
  plate(x, y + 0.029, z + 2.39 * end, 0.48, 0.22, 0.052, rail);
}

// One queue is repeated at selected holding lanes with an instance offset.
export function queue() {
  const yard = shipyard();
  const paints = [0xc2c8c8, 0x7c4337, 0x455569, 0xe9e4da, 0x373e3d, 0x928f88];
  for (let i = 0; i < paints.length; i++)
    car(yard, 0, -4 - 6.25 * i, paints[i]!, i % 3 === 1);
  return new Float32Array(yard.vertices);
}
