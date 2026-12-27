import { shipyard, surface as m } from "./shipyard";
const white = 0xf7f5ed,
  green = 0x006141,
  dark = 0x192427,
  black = 0x11191c,
  glass = 0x294551,
  rail = 0xdde3df,
  orange = 0xe05923;
type Yard = ReturnType<typeof shipyard>;
function pilothouse({ plate, rod, quad }: Yard, end: number) {
  const z = 30 * end;
  plate(0, 13.15, z, 8, 1.9, 6.9, white, 0, 7.5, 6.2);
  plate(0, 14.24, z, 10.3, 0.33, 7.7, green);
  plate(0, 14.69, z, 8.1, 0.63, 5.7, white);
  plate(0, 15.66, z, 8.1, 1.34, 5.7, glass, m.glass, 9.1, 6.48);
  for (const side of [-1, 1]) {
    for (let i = -4; i <= 4; i++)
      rod(
        [i * 0.98, 14.99, z + side * 2.87],
        [i * 1.12, 16.34, z + side * 3.26],
        0.057,
        rail,
      );
    for (let i = -2; i <= 2; i++)
      rod(
        [side * 4.06, 14.99, z + i],
        [side * 4.57, 16.34, z + i * 1.14],
        0.056,
        white,
      );
    for (let j = 0; j < 12; j++) {
      const t = (j * Math.PI) / 6;
      rod(
        [side * 4.17, 13.22 + 0.45 * Math.sin(t), z + 0.45 * Math.cos(t)],
        [
          side * 4.17,
          13.22 + 0.45 * Math.sin(t + 0.524),
          z + 0.45 * Math.cos(t + 0.524),
        ],
        0.087,
        j % 3 ? orange : white,
      );
    }
    rod(
      [side * 4.2, 14, z + end * 2.6],
      [side * 4.2, 9.3, z + end * 4.4],
      0.108,
      rail,
    );
  }
  plate(0, 16.49, z, 10.44, 0.36, 7.8, green, 0, 9.86, 7.41);
  plate(0, 16.73, z, 9.86, 0.13, 7.4, white);
  plate(0, 13.39, z + end * 3.46, 5, 1.06, 0.09, white, m.name);
  const mast = 24 * end;
  rod([0, 12.45, mast], [0, 23, mast + end * 1.45], 0.126, white);
  rod([0, 16.74, z], [0, 20, mast + end], 0.091, dark);
  for (const side of [-1, 1]) {
    rod([side * 3, 16.7, z], [side * 3, 19, z], 0.042, white);
    rod([side * 3, 12.47, mast], [0, 21, mast + end], 0.033, rail);
  }
  for (const h of [17.9, 19.5, 21.3]) {
    const at = mast + end * (h - 12.45) * 0.137;
    rod([-1.8, h, at], [1.8, h, at], 0.087, rail);
    plate(0, h + 0.21, at, 1.48, 0.31, 0.54, dark);
  }
  if (end < 0) {
    for (let i = 0; i < 16; i++) {
      const a = mast - 1.21 + i * 0.163,
        b = a + 0.163;
      quad(
        [0, 21.14, a],
        [0, 21.14, b],
        [0, 19.81, b],
        [0, 19.81, a],
        white,
        m.flag,
      );
    }
  }
}
function car(
  { plate, rod }: Yard,
  x: number,
  z: number,
  body: number,
  suv: boolean,
) {
  const end = Math.sign(z);
  const y = suv ? 3.71 : 3.62;
  plate(x, y, z, 1.81, 0.7, 4.67, body, 0, 1.78, 4.48);
  plate(
    x,
    y + 0.63,
    z,
    1.69,
    0.65,
    suv ? 3.59 : 3.24,
    glass,
    m.glass,
    1.45,
    suv ? 2.9 : 2.06,
    -end * 0.21,
  );
  plate(x, y + 0.99, z - 0.21 * end, 1.52, 0.105, suv ? 2.97 : 2.16, body);
  for (const side of [-1, 1]) {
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
      z + 2.32 * end,
      0.46,
      0.17,
      0.082,
      end > 0 ? white : 0xd63521,
    );
    plate(x + side * 0.79, y + 0.62, z, 0.115, 0.71, 0.112, body);
  }
  plate(x, y - 0.21, z + 2.33 * end, 1.79, 0.13, 0.08, dark);
  plate(x, y + 0.029, z + 2.34 * end, 0.48, 0.22, 0.052, rail);
}
export function kitsap() {
  const yard = shipyard(),
    { plate, rod, loft, vertices } = yard;
  const stations = [
    [-50, 7.2],
    [-47, 9.11],
    [-42, 10.86],
    [-36, 11.64],
    [-30, 11.98],
    [30, 11.98],
    [36, 11.64],
    [42, 10.86],
    [47, 9.11],
    [50, 7.2],
  ] as const;
  loft(
    stations.map(([z, w]) => [z, w, -1.3, 1.97]),
    dark,
    0.84,
  );
  loft(
    stations.map(([z, w]) => [z, w + 0.04, 1.97, 2.77]),
    green,
  );
  loft(
    stations.map(([z, w]) => [z, w, 2.77, 2.92]),
    0x707575,
  );
  plate(0, 5.36, 0, 4.6, 4.93, 56, dark);
  for (const side of [-1, 1]) {
    plate(side * 8.81, 5.34, 0, 5.03, 0.27, 62, 0x4c5453);
    plate(side * 6.16, 6.59, 0, 0.22, 2.54, 61, 0x364248);
    for (let j = -6; j <= 6; j++)
      plate(side * 8.82, 5.11, 4.66 * j, 5, 0.19, 0.21, rail);
    for (let j = -4; j <= 4; j++)
      plate(side * 11.85, 2.46, j * 7.16, 0.16, 0.28, 1.24, dark);
  }
  plate(0, 8.37, 0, 22.9, 1.12, 68, white);
  plate(0, 9.02, 0, 22.85, 0.21, 68, green);
  plate(0, 9.16, 0, 22.4, 0.09, 67.8, 0x838986);
  plate(0, 10.64, 0, 19.8, 2.88, 55, white);
  plate(0, 12.13, 0, 21.2, 0.28, 58, white);
  plate(0, 12.32, 0, 21.19, 0.13, 58, green);
  plate(0, 12.42, 0, 20.9, 0.11, 57.8, 0x989e99);
  // Central casing, three exhaust outlets and equipment lockers.
  plate(0, 12.84, 0, 10, 0.8, 9.4, green);
  plate(0, 14.56, 0, 10, 2.7, 9.4, white, m.funnel, 8, 6.89);
  plate(0, 16.16, 0, 8, 0.54, 7, black, 0, 7.71, 6.63);
  for (const z of [-2.1, 0, 2.1])
    rod([0, 16.25, z], [0, 17.66, z], 0.72, black, 16);
  for (let i = -3; i <= 3; i++)
    plate(i * 2.64, 2.939, 0, 0.085, 0.03, 94, 0xc7b782);
  for (const side of [-1, 1]) {
    // Continuous white gallery with two rows of vehicle openings.
    plate(side * 11.51, 5.36, 0, 0.61, 5.24, 72, white, m.shell);
    for (const end of [-1, 1]) {
      plate(
        side * 11.36,
        5.36,
        end * 39.72,
        0.71,
        5.24,
        8.56,
        white,
        0,
        0.7,
        6.25,
        -end * 1.16,
      );
      rod(
        [side * 11.5, 8, end * 35.5],
        [side * 10.95, 8, end * 41.7],
        0.095,
        green,
      );
      rod(
        [side * 10.92, 8, end * 41.55],
        [side * 10.92, 2.79, end * 44],
        0.113,
        rail,
      );
      rod(
        [side * 9.2, 8, end * 33.3],
        [side * 9.2, 11.5, end * 39.2],
        0.117,
        rail,
      );
      rod(
        [side * 9.2, 8, end * 33.3],
        [side * 9.2, 11.19, end * 39.2],
        0.045,
        dark,
      );
    }
    for (const end of [-1, 1]) {
      plate(side * 11.84, 6.57, end * 32, 0.115, 1.16, 5.66, white, m.name);
      for (let j = 0; j < 7; j++)
        rod(
          [side * 11.43, 8, end * (35 + j)],
          [side * 11.43, 8.95, end * (35 + j)],
          0.04,
          rail,
        );
      rod(
        [side * 11.43, 8.95, end * 35],
        [side * 11.43, 8.95, end * 41],
        0.055,
        rail,
      );
    }
    plate(side * 11.46, 8.36, 0, 0.12, 0.78, 62, white);
    plate(side * 11.76, 8.37, 0, 0.15, 0.83, 16, white, m.operator);
    plate(side * 11.84, 2.44, 0, 0.21, 0.2, 67, green);
    for (let j = -14; j <= 14; j++)
      plate(side * 9.935, 10.81, j * 1.83, 0.115, 1.37, 1.64, glass, m.glass);
    for (let j = -17; j <= 17; j++)
      rod(
        [side * 10.61, 9.2, j * 1.86],
        [side * 10.61, 10.24, j * 1.86],
        0.043,
        rail,
        4,
      );
    for (let j = 0; j < 4; j++)
      rod(
        [side * 10.61, 9.46 + j * 0.26, -32],
        [side * 10.61, 9.46 + j * 0.26, 32],
        0.039,
        j === 3 ? green : rail,
        4,
      );
    for (let j = -12; j <= 12; j++)
      rod(
        [side * 10.2, 12.48, j * 2.3],
        [side * 10.2, 13.45, j * 2.3],
        0.039,
        rail,
        4,
      );
    rod([side * 10.2, 13.45, -28], [side * 10.2, 13.45, 28], 0.054, rail);
    for (let j = -3; j <= 3; j++)
      rod([j * 2, 1, side * 50], [j * 2, 2.82, side * 50], 0.38, black);
    for (let j = -5; j <= 5; j++)
      plate(j * 1.73, 10.81, side * 27.54, 1.5, 1.37, 0.1, glass, m.glass);
    for (let j = -6; j <= 6; j++)
      rod(
        [j * 1.73, 9.2, side * 33.8],
        [j * 1.73, 10.24, side * 33.8],
        0.045,
        rail,
      );
    for (let j = 0; j < 4; j++)
      rod(
        [-10.64, 9.46 + j * 0.26, side * 33.8],
        [10.64, 9.46 + j * 0.26, side * 33.8],
        0.044,
        j === 3 ? green : rail,
      );
    for (let j = -4; j <= 4; j++)
      rod(
        [j * 1.7, 2.92, side * 48.9],
        [j * 1.7, 4.12, side * 48.9],
        0.065,
        0xc18736,
      );
    for (let j = 0; j < 3; j++)
      rod(
        [-6.9, 3.15 + j * 0.42, side * 48.9],
        [6.9, 3.15 + j * 0.42, side * 48.9],
        0.043,
        0xf1b74f,
      );
    for (const end of [-1, 1]) {
      plate(side * 5.9, 13.16, end * 20, 3.3, 1.54, 6.1, white, 0, 3.17, 4.28);
      for (let j = 0; j < 5; j++)
        rod(
          [side * 8.7, 13, end * (6.5 + j * 2.3)],
          [side * 8.7, 13, end * (8.5 + j * 2.3)],
          0.49,
          rail,
          10,
        );
      for (let j = 0; j < 4; j++) {
        const x = side * (3.62 + j * 2.07);
        car(
          yard,
          x,
          end * (35.8 + (j % 2) * 1.54),
          [0xc9cccd, 0x43576b, 0x99352b, rail][j]!,
          j % 2 === 0,
        );
      }
    }
    pilothouse(yard, side);
  }
  return new Float32Array(vertices);
}
