import type { shipyard } from "./shipyard";

// Illustrative harbor cruiser at the Pier 55 tour dock. Local +Z points
// west into Elliott Bay. Share the Seattle visitor mesh and its shadows.
export function harborCruiser(yard: ReturnType<typeof shipyard>) {
  const { plate, loft, rod, vertices } = yard;
  const first = vertices.length;
  const white = 0xeeeae0,
    navy = 0x193452,
    red = 0xb43128,
    glass = 0x243f4b;
  const stations = [
    [-16, 3.5],
    [-14, 4.15],
    [6, 4.15],
    [10, 3.65],
    [13, 2.6],
    [15, 1.47],
    [17, 0.22],
  ] as const;
  function strake(
    bottom: number,
    top: number,
    color: number,
    extra = 0,
    flare = 0,
  ) {
    loft(
      stations.map(([z, w]) => {
        const rise = Math.max(0, z - 8) * 0.08;
        return [z, w + extra, bottom + rise, top + rise];
      }),
      color,
      flare,
    );
  }
  strake(-1, 0.63, navy, 0, 0.19);
  strake(0.63, 2.32, white);
  strake(1.52, 1.74, navy, 0.06);
  strake(2.32, 2.42, white, 0.09);
  for (const i of [0, 1, 2]) {
    const y = 2.42 + i * 2.68;
    const from = [-14, -12, 5][i]!,
      to = [11, 10, 9][i]!,
      w = [7.42, 6.95, 4.23][i]!;
    const z = (from + to) / 2,
      d = to - from;
    plate(0, y + 0.47, z, w, 0.94, d, white);
    plate(0, y + 1.71, z, w, 1.54, d, glass, 0, w + 0.08, d + 0.51, 0.22);
    plate(0, y + 2.55, z, w + 0.65, 0.26, d + 1.25, white);
    plate(0, y + 2.57, z, w + 0.67, 0.13, d + 1.28, red);
    for (const s of [-1, 1]) {
      for (let j = 0; j <= Math.ceil(d / 2); j++) {
        const a = from + (j * d) / Math.ceil(d / 2);
        rod(
          [(s * w) / 2, y + 0.88, a],
          [s * (w / 2 + 0.05), y + 2.48, a],
          0.079,
          white,
          4,
        );
      }
    }
    for (let j = -2; j <= 2; j++) {
      const x = (w * j) / 6;
      rod([x, y + 0.89, to], [x, y + 2.51, to + 0.48], 0.069, white, 4);
    }
  }
  plate(0, 7.64, -2, 7.8, 0.28, 25, white);
  for (const s of [-1, 1]) {
    for (const y of [8.23, 8.82])
      rod([s * 3.76, y, -14.3], [s * 3.76, y, 10.31], 0.052, white);
    for (let z = -14; z <= 10; z += 2)
      rod([s * 3.76, 7.77, z], [s * 3.76, 8.82, z], 0.047, white);
    for (let z = -12; z < 1; z += 1.45)
      plate(s * 1.98, 8.12, z, 2.45, 0.71, 0.49, 0xced6cf);
    rod([s * 3.44, 5.08, -14.2], [s * 3.44, 7.65, -14.2], 0.1, white);
    rod([s * 3.52, 2.42, -15.5], [s * 3.52, 5.08, -14.2], 0.1, white);
    plate(s * 1.22, 8.72, 2.67, 1.04, 1.88, 1.57, red, 0, 0.88, 1.43, -0.5);
    plate(s * 1.22, 9.79, 2.17, 0.95, 0.33, 1.51, navy);
    rod([s * 4.1, 2.22, -14], [s * 4.1, 0.86, -14], 0.21, navy);
  }
  rod([0, 10.45, 6], [0, 14.36, 6], 0.116, white);
  plate(0, 11.51, 6, 2, 0.23, 0.44, white);
  for (let i = first; i < vertices.length; i += 10) {
    const x = vertices[i]!,
      nx = vertices[i + 3]!;
    vertices[i] = 21379 - vertices[i + 2]!;
    vertices[i + 2] = -4746 + x;
    vertices[i + 3] = -vertices[i + 5]!;
    vertices[i + 5] = nx;
  }
}

export function tourFloat({ plate, rod, quad }: ReturnType<typeof shipyard>) {
  const steel = 0x9ea6a4;
  plate(21377.5, 0.38, -4754.5, 39, 1.76, 7, 0x333839);
  plate(21377.5, 1.33, -4754.5, 39, 0.18, 7, 0x92877a);
  for (const z of [-4757.7, -4751.3]) {
    for (const x of [21359, 21377, 21395]) {
      rod([x, -1, z], [x, 4.3, z], 0.31, 0x363635);
      rod([x, 4.3, z], [x, 4.59, z], 0.32, 0xe4dfd5);
    }
  }
  for (const z of [-4756, -4753]) {
    for (const h of [0, 0.55, 1.08])
      rod([21396, 1.42 + h, z], [21407, 3.23 + h, z], 0.074, steel);
    for (let i = 0; i <= 5; i++) {
      const x = 21396 + 2.2 * i,
        y = 1.42 + 0.362 * i;
      rod([x, y, z], [x, y + 1.08, z], 0.056, steel);
    }
  }
  quad(
    [21396, 1.42, -4756],
    [21396, 1.42, -4753],
    [21407, 3.23, -4753],
    [21407, 3.23, -4756],
    steel,
  );
}
