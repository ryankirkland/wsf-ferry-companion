import { fastBow } from "./fastBow";
import { surface, type shipyard } from "./shipyard";
type Yard = ReturnType<typeof shipyard>;
type Point = [number, number, number];
const navy = 0x183952,
  blue = 0x25638f,
  foam = 0x83bace,
  white = 0xe2e4db,
  orange = 0xda4616,
  glass = 0x142e43;

// Local +Z points out of the berth and +X faces the passenger float.
// Keep the stern gate at u=8.65 in the passengerFloat frame.
export function richPassage(yard: Yard) {
  const { vertices } = yard;
  const first = vertices.length;
  richPassageHull(yard);
  const c = Math.cos(-2.159),
    s = Math.sin(-2.159);
  for (let i = first; i < vertices.length; i += 10) {
    const x = vertices[i]! - 28,
      z = -vertices[i + 2]! - 24,
      nx = vertices[i + 3]!,
      nz = -vertices[i + 5]!;
    vertices[i] = 145 + c * z - s * x;
    vertices[i + 2] = 37 + s * z + c * x;
    vertices[i + 3] = c * nz - s * nx;
    vertices[i + 5] = s * nz + c * nx;
  }
}

export function richPassageHull(yard: Yard) {
  const { plate, rod, loft } = yard;
  for (const side of [-1, 1]) demiHull(yard, side);
  loft(
    [
      [-10.82, 4.13, 1.57, 2.27],
      [4.4, 4.12, 1.76, 2.27],
      [6.8, 3.98, 1.96, 2.27],
      [9.55, 3.86, 2.16, 2.39],
      [10.37, 3.59, 2.24, 2.47],
    ],
    white,
    0.19,
  );
  fastBow(yard);
  passengerCabin(yard);
  const railX = (z: number) => (z < 0 ? 4 : 3.96 - 0.089 * (z - 5.35));
  for (const sign of [-1, 1]) {
    rod([sign * 3.74, 2.27, -9.03], [sign * 3.74, 4.43, -9.03], 0.077, white);

    // Rail returns stop short of the boarding gate on the float side.
    for (const h of [2.76, 3.28]) {
      rod(
        [sign * railX(5.35), h, 5.35],
        [sign * railX(10.12), h + 0.13, 10.12],
        0.035,
        white,
      );
      rod(
        [sign * railX(10.12), h + 0.13, 10.12],
        [0, h + 0.13, 10.12],
        0.035,
        white,
      );
      rod([sign * 4, h, -10.61], [0, h, -10.61], 0.035, white);
      rod(
        [sign * 4, h, -10.61],
        [sign * 4, h, sign > 0 ? -10.06 : -7.26],
        0.035,
        white,
      );
    }
    for (const z of [-10.61, -10.06, -7.31, 5.35, 6.6, 7.84, 8.98, 10.12])
      rod(
        [sign * railX(z), z > 8 ? 2.33 : 2.27, z],
        [sign * railX(z), 3.28 + Math.max(0, z - 5.35) * 0.028, z],
        0.04,
        white,
      );
    for (let i = sign > 0 ? 1 : 0; i < 3; i++)
      rod(
        [sign * 1.31 * i, 2.4, 10.12],
        [sign * 1.31 * i, 3.41, 10.12],
        0.04,
        white,
      );
    // Swept exhausts, ventilators and the twin liferaft canisters.
    for (const dx of [-0.41, 0.41]) {
      const x = sign * (2.49 + dx);
      rod([x, 4.48, -5.59], [x, 5.62, -6.23], 0.138, 0x707574, 10);
      rod([x, 5.55, -6.19], [x, 5.67, -6.26], 0.145, navy, 10);
    }
    rod(
      [sign * 3.17, 4.87, -0.62],
      [sign * 3.17, 4.87, -2.23],
      0.32,
      white,
      12,
    );
    for (const z of [-0.97, -1.87])
      rod(
        [sign * 3.17, 4.87, z],
        [sign * 3.17, 4.87, z + 0.055],
        0.334,
        navy,
        12,
      );
  }

  // Wheelhouse brow and windows rake aft to a narrow visor.
  plate(0, 4.91, 0.48, 4.48, 0.74, 6.52, orange, 0, 4.18, 5.21, -0.32);
  plate(
    0,
    5.705,
    0.16,
    4.18,
    0.89,
    5.21,
    glass,
    surface.tinted,
    4,
    4.01,
    -0.41,
  );
  plate(0, 6.2, -0.16, 4.92, 0.17, 4.95, orange);
  // Black underside of the visor and the antenna supports above it.
  plate(0, 6.105, 2.054, 4.67, 0.061, 0.49, 0x223039);
  for (const sign of [-1, 1]) {
    rod([sign * 1.87, 6.26, -1.79], [sign * 1.87, 7.75, -1.89], 0.017, white);
    rod([sign * 0.91, 6.51, -1.32], [sign * 0.46, 7.68, -1.51], 0.022, white);
    rod([sign * 0.43, 7.68, -1.51], [sign * 0.48, 8.44, -1.63], 0.023, white);
    rod([sign * 1.16, 8.5, -1.64], [sign * 1.16, 8.69, -1.64], 0.056, white, 8);
  }
  const gasket = 0x1c2528;
  // The visor and thick gaskets surround four raked wheelhouse panes.
  plate(0, 6.126, 1.835, 4.15, 0.109, 0.42, gasket);
  plate(0, 5.28, 2.764, 4.19, 0.096, 0.15, gasket);
  for (let i = -2; i <= 2; i++)
    rod([i * 1.035, 5.26, 2.78], [i * 0.99, 6.15, 1.76], 0.055, gasket);
  for (const k of [-1.5, -0.5, 0.5, 1.5]) {
    const x = k * 1.02,
      inward = -Math.sign(k);
    const pivot = x - inward * 0.23;
    for (const offset of [-0.034, 0.034])
      rod(
        [pivot + offset, 5.305, 2.78],
        [x + inward * 0.18 + offset, 5.87, 2.116],
        0.016,
        gasket,
      );
    const blade = x + inward * 0.19;
    rod([blade, 5.426, 2.63], [blade, 6.046, 1.916], 0.026, gasket);
    rod([pivot, 5.305, 2.735], [pivot, 5.305, 2.79], 0.057, gasket);
  }
  for (const sign of [-1, 1]) {
    for (let j = 0; j <= 4; j++)
      rod(
        [sign * 2.09, 5.26, -2.445 + (j * 5.21) / 4],
        [sign * 2, 6.15, -2.255 + (j * 4.01) / 4],
        j === 0 || j === 4 ? 0.104 : 0.042,
        orange,
      );
    rod([sign * 0.97, 6.2, -1.27], [sign * 0.43, 8.65, -1.66], 0.062, white);
    rod([sign * 0.43, 8.65, -1.66], [sign * 0.43, 9.6, -1.66], 0.029, white);
  }
  for (const h of [6.85, 7.7, 8.49]) {
    const z = -1.27 - (0.39 * (h - 6.2)) / 2.45;
    rod([-1.26, h, z], [1.26, h, z], 0.052, white);
  }
  plate(0, 7, -1.38, 1.72, 0.25, 0.47, white);
  rod([0, 6.23, 0.54], [0, 6.74, 0.54], 0.39, white, 12);
  // Fender rub strip, foredeck anchoring gear and ventilation grilles.
  for (const sign of [-1, 1]) {
    rod([sign * 4.2, 2.1, -9.6], [sign * 4.2, 2.1, 5.45], 0.063, navy);
    rod([sign * 2.58, 2.34, 9.52], [sign * 2.58, 2.66, 9.52], 0.084, navy);
    plate(sign * 2.58, 2.7, 9.52, 0.36, 0.085, 0.16, navy);
    for (let j = 0; j < 5; j++)
      plate(sign * 2.162, 4.72 + j * 0.083, -0.39, 0.12, 0.04, 1.32, navy);
    rod([sign * 1.9, 4.55, 3.81], [sign * 1.41, 5.27, 2.78], 0.043, white);
    // Local -X is starboard when looking out over the foredeck.
    plate(sign * 2.49, 6.126, 2.02, 0.28, 0.065, 0.33, navy);
    rod(
      [sign * 2.52, 6.15, 2.02],
      [sign * 2.52, 6.35, 2.02],
      0.087,
      sign < 0 ? 0x158064 : 0xaa2316,
      10,
    );
    plate(sign * 2.52, 6.36, 2.02, 0.19, 0.036, 0.19, navy);
  }
  plate(0, 2.5, 9.23, 1.34, 0.33, 0.79, 0x667274);
  rod([-0.62, 2.81, 9.23], [0.62, 2.81, 9.23], 0.21, navy, 12);
}

// A fine stem rises ahead of the submerged bow. Paint follows the
// changing breadth and sheer of each demi-hull without a stepped edge.
function demiHull({ loft, quad, vertices }: Yard, side: number) {
  const first = vertices.length;
  const stations = [
    [-10.96, 0.76, 2.27],
    [-9.5, 0.97, 2.27],
    [5.86, 0.97, 2.27],
    [8.2, 0.89, 2.36],
    [9.93, 0.65, 2.44],
    [10.65, 0.33, 2.56],
    [10.99, 0.024, 2.62],
  ] as const;
  loft(
    stations.map(([z, w, h]) => [z, w, -0.84, h]),
    0x394656,
    0,
    side * 3.24,
  );
  for (let j = 1; j < stations.length; j++) {
    const [z0, w0, h0] = stations[j - 1]!,
      [z1, w1, h1] = stations[j]!;
    function edge(t: number, k: number): Point {
      const z = z0 + (z1 - z0) * t;
      const band = Math.sin(0.351 * z - 0.76);
      const bow = Math.max(0, Math.min(1, (z - 4.15) / 3.7));
      const sweep = bow * bow * (3 - 2 * bow);
      const heights = [
        -0.64,
        0.59 + 0.33 * band,
        0.73 + 0.31 * band,
        1.09 + 0.34 * band,
        1.27 + 0.38 * band,
        Math.min(
          h0 + (h1 - h0) * t - 0.046,
          1.62 + 0.33 * band + sweep * (0.71 - 0.27 * band),
        ),
        h0 + (h1 - h0) * t,
      ];
      return [side * (3.24 + w0 + (w1 - w0) * t + 0.016), heights[k]!, z];
    }
    const shades = [navy, foam, blue, white, blue, white];
    const steps = Math.ceil((z1 - z0) * 2);
    for (let i = 0; i < steps; i++)
      for (let k = 0; k < shades.length; k++) {
        const a = (i + (side > 0 ? 1 : 0)) / steps,
          b = (i + (side > 0 ? 0 : 1)) / steps;
        quad(
          edge(a, k),
          edge(b, k),
          edge(b, k + 1),
          edge(a, k + 1),
          shades[k]!,
        );
      }
  }
  // Rake the stem continuously toward the keel, preserving paint
  // registration across each stripe. Transform normals by inverse transpose.
  for (let i = first; i < vertices.length; i += 10) {
    const z = vertices[i + 2]!;
    if (z <= 5.86) continue;
    const shear = 0.13 * (z - 5.86);
    const scale = 1 + 0.13 * (vertices[i + 1]! - 2.62);
    vertices[i + 2] = 5.86 + (z - 5.86) * scale;
    const nz = vertices[i + 5]! / scale;
    vertices[i + 4] = vertices[i + 4]! - nz * shear;
    vertices[i + 5] = nz;
  }
}

// Describe the side lights and swept brow together so that each pane,
// its gasket and the white cheek above it share the same stations.
function passengerCabin({ quad, rod, loft }: Yard) {
  // longitudinal station, half beam, top of glass, aft sweep at roof
  const outline = [
    [-7.28, 3.82, 4.24, 0],
    [1.2, 3.82, 4.24, 0],
    [2.12, 3.82, 4.16, 0.04],
    [2.96, 3.82, 3.97, 0.11],
    [3.67, 3.82, 3.68, 0.19],
    [4.18, 3.82, 3.32, 0.32],
    [4.44, 3.82, 2.94, 0.41],
    [4.81, 3.74, 2.94, 0.55],
    [5.22, 3.57, 4.24, 0.76],
    [5.51, 3.22, 4.24, 0.91],
    [5.76, 2.49, 4.24, 0.97],
  ] as const;
  loft(
    outline.map(([z, w]) => [z, w, 2.26, 2.94]),
    white,
    0.035,
  );
  loft(
    [
      [-9.47, 4.07, 4.39, 4.56],
      [-7.28, 4.07, 4.23, 4.56],
      [4.12, 4.07, 4.23, 4.56],
      [4.98, 3.75, 4.23, 4.56],
      [5.08, 3.12, 4.23, 4.56],
      [5.19, 2.49, 4.23, 4.56],
    ],
    white,
    0.08,
  );
  for (const side of [-1, 1]) {
    function at(j: number, y: number): Point {
      const [z, w, , sweep] = outline[j]!;
      const t = (y - 2.94) / 1.3;
      return [side * (w - 0.09 * t), y, z - sweep * t];
    }
    for (let j = 1; j < outline.length; j++) {
      const a = side > 0 ? j : j - 1,
        b = side > 0 ? j - 1 : j;
      const ha = outline[a]![2],
        hb = outline[b]![2];
      // Put the non-degenerate edge first on either triangular end.
      if (ha > 2.94)
        quad(
          at(a, 2.94),
          at(b, 2.94),
          at(b, hb),
          at(a, ha),
          glass,
          surface.tinted,
        );
      else if (hb > 2.94)
        quad(
          at(b, hb),
          at(a, ha),
          at(a, 2.94),
          at(b, 2.94),
          glass,
          surface.tinted,
        );
      if (ha < 4.24)
        quad(at(a, ha), at(b, hb), at(b, 4.24), at(a, 4.24), white);
      else if (hb < 4.24)
        quad(at(b, 4.24), at(a, 4.24), at(a, ha), at(b, hb), white);
      if (ha !== hb) rod(at(a, ha), at(b, hb), 0.033, white);
      if (j > 8) rod(at(j, 2.94), at(j, 4.24), 0.042, white);
    }
    for (let i = 0; i < 7; i++) {
      const z = -7.21 + 1.31 * i;
      rod(
        [side * 3.82, 2.92, z],
        [side * 3.73, 4.25, z],
        i ? 0.031 : 0.1,
        i ? navy : white,
      );
    }
  }
  quad(
    [-2.49, 2.94, 5.76],
    [2.49, 2.94, 5.76],
    [2.4, 4.24, 4.79],
    [-2.4, 4.24, 4.79],
    glass,
    surface.tinted,
  );
  quad(
    [3.82, 2.94, -7.28],
    [-3.82, 2.94, -7.28],
    [-3.73, 4.24, -7.28],
    [3.73, 4.24, -7.28],
    white,
  );
  for (let i = -2; i <= 2; i++)
    rod([i, 2.94, 5.76], [i * 0.96, 4.24, 4.79], 0.038, white);
}
