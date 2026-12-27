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
  const { plate, rod, vertices, loft } = yard;
  const first = vertices.length;
  for (const side of [-1, 1]) demiHull(yard, side);
  loft(
    [
      [-10.82, 4.13, 1.57, 2.27],
      [6.8, 4.13, 1.57, 2.27],
      [9.55, 4.08, 1.61, 2.39],
      [10.37, 4.01, 1.91, 2.47],
    ],
    white,
    0.19,
  );
  const salon = vertices.length;
  const plan = [
    [-7.28, 3.82],
    [4.72, 3.82],
    [5.9, 3.65],
    [6.98, 3.05],
    [7.54, 2.29],
  ] as const;
  loft(
    plan.map(([z, w]) => [z, w, 2.26, 2.92]),
    white,
    0.035,
  );
  loft(
    plan.map(([z, w]) => [z, w, 2.92, 4.24]),
    glass,
    -0.09,
    0,
    surface.tinted,
    surface.tinted,
  );
  loft(
    [
      [-9.47, 4.07, 4.39, 4.56],
      [-7.28, 4.07, 4.23, 4.56],
      [4.96, 4.07, 4.23, 4.56],
      [6.43, 3.79, 4.23, 4.56],
      [7.41, 3.09, 4.23, 4.56],
      [7.91, 2.48, 4.23, 4.56],
    ],
    white,
    0.08,
  );
  const roofEnd = vertices.length;
  for (const sign of [-1, 1]) {
    for (let i = 0; i < 10; i++) {
      const z = -7.22 + i * 1.32;
      rod(
        [sign * 3.91, 2.89, z],
        [sign * 3.82, 4.26, z],
        i === 0 ? 0.092 : 0.038,
        i === 0 ? white : navy,
      );
    }
    for (const [z, w] of plan.slice(2))
      rod([sign * (w + 0.07), 2.91, z], [sign * w, 4.26, z], 0.046, white);
    rod([sign * 3.74, 2.27, -9.03], [sign * 3.74, 4.43, -9.03], 0.077, white);
    plate(sign * 3.86, 2.61, -0.74, 0.1, 0.55, 12.89, white);
    // Rail returns stop short of the boarding gate on the float side.
    for (const h of [2.76, 3.28]) {
      rod([sign * 4, h, 5.35], [sign * 4, h + 0.13, 10.12], 0.035, white);
      rod([sign * 4, h + 0.13, 10.12], [0, h + 0.13, 10.12], 0.035, white);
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
        [sign * 4, z > 8 ? 2.36 : 2.27, z],
        [sign * 4, 3.28 + Math.max(0, z - 5.35) * 0.028, z],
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
  for (let i = -2; i <= 2; i++)
    rod([i * 1.02, 2.92, 7.57], [i * 1.02, 4.25, 7.57], 0.045, white);
  // Sloping brows and raked wheelhouse panes.
  plate(0, 5, 1.22, 4.48, 0.92, 7.71, orange, 0, 4.18, 5.25, -0.55);
  plate(0, 5.94, 0.67, 4.18, 1.02, 5.25, glass, surface.tinted, 4, 4.32, -0.29);
  plate(0, 6.51, 0.38, 4.62, 0.17, 4.99, orange);
  for (let i = -2; i <= 2; i++)
    rod([i * 0.83, 5.39, 3.32], [i * 0.8, 6.49, 2.55], 0.051, orange);
  for (const sign of [-1, 1]) {
    for (let j = 0; j < 5; j++)
      rod(
        [sign * 2.09, 5.39, -1.95 + j * 1.31],
        [sign * 2, 6.47, -1.78 + j * 1.08],
        0.047,
        orange,
      );
    rod([sign * 0.97, 6.51, -0.64], [sign * 0.43, 8.96, -1.03], 0.062, white);
    rod([sign * 0.43, 8.96, -1.03], [sign * 0.43, 9.91, -1.03], 0.029, white);
  }
  for (const h of [7.16, 8.01, 8.8])
    rod([-1.26, h, -0.91], [1.26, h, -0.91], 0.052, white);
  plate(0, 7.34, -0.92, 1.72, 0.25, 0.47, white);
  rod([0, 6.54, 1.17], [0, 7.05, 1.17], 0.39, white, 12);
  // Fender rub strip, foredeck anchoring gear and ventilation grilles.
  for (const sign of [-1, 1]) {
    rod([sign * 4.2, 2.1, -9.6], [sign * 4.2, 2.1, 5.45], 0.063, navy);
    rod([sign * 2.58, 2.34, 9.52], [sign * 2.58, 2.66, 9.52], 0.084, navy);
    plate(sign * 2.58, 2.7, 9.52, 0.36, 0.085, 0.16, navy);
    for (let j = 0; j < 5; j++)
      plate(sign * 2.162, 4.83 + j * 0.083, -0.39, 0.12, 0.04, 1.32, navy);
    rod([sign * 1.9, 4.55, 4.11], [sign * 1.41, 5.43, 3.32], 0.043, white);
    plate(
      sign * 2.2,
      6.55,
      0.3,
      0.13,
      0.11,
      0.42,
      sign > 0 ? 0x158064 : 0xaa2316,
    );
  }
  plate(0, 2.54, 9.23, 1.34, 0.25, 0.79, 0x667274);
  rod([-0.62, 2.81, 9.23], [0.62, 2.81, 9.23], 0.21, navy, 12);
  // Pull the windscreen aft toward the roof. Keep the foredeck
  // stanchions and ground tackle forward of the glazing.
  for (let i = salon; i < vertices.length; i += 10) {
    const h = vertices[i + 1]!,
      z = vertices[i + 2]!;
    if (z > 4.6 && z < 8 && (i < roofEnd || Math.abs(vertices[i]!) < 3.95)) {
      const amount = Math.min(1, (z - 4.6) / 2.4);
      const rake = 0.41 + 0.32 * (h - 2.26);
      vertices[i + 2] = z - rake * amount;
      const nz = vertices[i + 5]! / (amount < 1 ? 1 - rake / 2.4 : 1);
      vertices[i + 4] = vertices[i + 4]! + 0.32 * amount * nz;
      vertices[i + 5] = nz;
    }
  }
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
      const heights = [
        -0.64,
        0.59 + 0.33 * band,
        0.73 + 0.31 * band,
        1.09 + 0.34 * band,
        1.27 + 0.38 * band,
        1.62 + 0.33 * band,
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
    const shear = 0.102 * (z - 5.86);
    const scale = 1 + 0.102 * (vertices[i + 1]! - 2.62);
    vertices[i + 2] = 5.86 + (z - 5.86) * scale;
    const nz = vertices[i + 5]! / scale;
    vertices[i + 4] = vertices[i + 4]! - nz * shear;
    vertices[i + 5] = nz;
  }
}
