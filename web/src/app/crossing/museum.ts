import { shipyard } from "./shipyard";

type Point = [number, number, number];

// Museum ship beside Bremerton Marina. Local +Z runs along the
// destroyer's foredeck. Transform into the pier visitors' world buffer
// so the ship shares both the reflected and the shadow view.
export function museumShip(yard: ReturnType<typeof shipyard>) {
  const { loft, plate, rod, vertices } = yard;
  const first = vertices.length;
  const steel = 0x8d979b,
    deck = 0x495155,
    white = 0xc8cccc,
    black = 0x222b32;
  // [station, half breadth, sheer], metres. The stern has a transom.
  const sections = [
    [-63.8, 2.7, 3.5],
    [-60, 4.54, 3.55],
    [-53, 5.56, 3.65],
    [-39, 6.43, 3.8],
    [-24, 6.85, 3.94],
    [12, 6.85, 4.29],
    [28, 6.58, 4.66],
    [40, 5.57, 5.12],
    [49, 4.12, 5.67],
    [57, 2.05, 6.27],
    [63.8, 0.18, 7.05],
  ] as const;
  loft(
    sections.map(([z, w, h]) => [z, w, 0.51, h]),
    steel,
    0.14,
  );
  loft(
    sections.map(([z, w]) => [z, w - 0.13, -1, 0.55]),
    black,
  );
  loft(
    sections.map(([z, w, h]) => [z, w, h, h + 0.13]),
    deck,
  );
  for (let i = 1; i < sections.length; i++) {
    const [a, w, h] = sections[i - 1]!,
      [b, v, k] = sections[i]!;
    for (const side of [-1, 1]) {
      for (const y of [0.54, 1.12])
        rod([side * w, h + y, a], [side * v, k + y, b], 0.041, white);
      for (let j = 0; j < b - a; j += 3) {
        const t = j / (b - a),
          x = side * (w * (1 - t) + v * t),
          base = h * (1 - t) + k * t;
        rod([x, base, a + j], [x, base + 1.12, a + j], 0.05, steel);
      }
    }
  }
  plate(0, 5.66, -4, 10.8, 3.82, 64, steel);
  plate(0, 7.66, -4, 11.48, 0.22, 65, deck);
  plate(0, 9.12, 17, 8, 3, 15, steel);
  plate(0, 10.84, 20, 11, 0.53, 9, white);
  plate(0, 11.72, 20, 8.8, 1.35, 7.56, black);
  plate(0, 12.51, 20, 9.62, 0.27, 8.17, steel);
  for (let i = -4; i <= 4; i++) plate(i, 11.71, 23.82, 0.1, 1.39, 0.16, steel);
  for (const z of [-15, 4]) {
    rod([0, 7.66, z], [0, 16.1, z - 1.5], 2.37, steel, 16);
    rod([0, 16.1, z - 1.5], [0, 17.39, z - 1.73], 2.4, black, 16);
    for (const side of [-1, 1]) {
      plate(4.71 * side, 8.53, z, 0.9, 1.76, 7.2, deck);
      for (let j = -2; j <= 2; j++)
        plate(5.2 * side, 8.59, z + j * 1.32, 0.2, 1.85, 0.16, steel);
    }
  }
  for (const z of [-48, -31, 41]) {
    const y = z === -48 ? 3.77 : z === -31 ? 7.77 : 5.32;
    rod([0, y, z], [0, y + 1, z], 2.84, deck, 16);
    plate(0, y + 2.55, z, 5.91, 3.21, 6.2, steel, 0, 4.3, 4.44);
    rod(
      [0, y + 2.5, z + Math.sign(z) * 2],
      [0, y + 3.6, z + Math.sign(z) * 9],
      0.196,
      deck,
    );
  }
  // Shadowed passageways, coamings and the boat deck break up
  // the long flat stretch of grey between the funnels.
  for (const side of [-1, 1]) {
    for (let j = 0; j < 12; j++) {
      const z = -31 + j * 4.9;
      plate(side * 5.45, 6.79, z, 0.16, 0.54, 1.16, black);
      plate(side * 5.52, 7.16, z, 0.29, 0.092, 1.4, white);
      if (j % 3 === 0) {
        plate(side * 5.46, 5.72, z + 1.67, 0.21, 2.17, 1.17, deck);
        plate(side * 5.58, 5.72, z + 1.67, 0.11, 1.93, 0.94, steel);
      }
    }
    for (const z of [-22, -6, 12]) {
      plate(side * 5.21, 8.56, z, 1.42, 1.13, 5.75, white, 0, 1.12, 4.71);
      for (const dz of [-1.84, 1.84]) {
        rod(
          [side * 4.61, 7.72, z + dz],
          [side * 5.25, 9.51, z + dz],
          0.108,
          deck,
        );
        plate(side * 5.24, 8.64, z + dz, 1.48, 1.29, 0.18, deck);
      }
    }
    for (const z of [-14, 4]) {
      rod([side * 2.47, 8.05, z], [side * 2.47, 15.83, z - 1.5], 0.137, deck);
      for (const y of [12.8, 15.66])
        plate(side * 2.31, y, z - 1, 0.42, 0.16, 3.38, black);
    }
    for (let j = -2; j <= 2; j++)
      plate(side * 4.45, 11.72, 20 + j * 1.42, 0.14, 1.46, 0.14, white);
    rod([side * 2.25, 28.9, 11], [side * 4.6, 7.73, -34], 0.044, deck);
    rod([side * 2.25, 28.9, 11], [side * 3.65, 5.51, 45], 0.044, deck);
  }
  const node = (x: number, z: number, j: number): Point => [
    x * (2.46 - 0.24 * j),
    7.7 + j * 2.65,
    11 + z * (2.19 - 0.21 * j),
  ];
  for (const x of [-1, 1])
    for (const z of [-1, 1]) {
      rod(node(x, z, 0), node(x, z, 9), 0.15, deck);
      for (let j = 0; j < 9; j++) {
        rod(node(x, z, j), node(-x, z, j + 1), 0.071, steel);
        rod(node(x, z, j), node(x, -z, j + 1), 0.071, steel);
      }
    }
  for (const j of [4, 6, 8])
    plate(0, 7.7 + 2.65 * j, 11, 21 - j, 0.26, 2 * (2.27 - 0.21 * j), deck);
  plate(0, 32.28, 11, 5.19, 1.65, 1.02, steel);
  rod([0, 31.54, 11], [0, 36.2, 11], 0.11, deck);
  const c = Math.cos(0.047),
    s = Math.sin(0.047);
  for (let i = first; i < vertices.length; i += 10) {
    const x = vertices[i]!,
      z = vertices[i + 2]!,
      nx = vertices[i + 3]!,
      nz = vertices[i + 5]!;
    vertices[i] = 243 + c * z + s * x;
    vertices[i + 2] = -308 + s * z - c * x;
    vertices[i + 3] = c * nz + s * nx;
    vertices[i + 5] = s * nz - c * nx;
  }
}
