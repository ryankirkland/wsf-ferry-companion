import type { boxes } from "./boxes";
type Add = ReturnType<typeof boxes>["add"];

const spruce = 0x25443c,
  verdigris = 0x466258,
  glazing = 0x769499,
  oak = 0x84654b,
  butter = 0xe8be72,
  tar = 0x3c3732;

// Pier 56 has a continuous office floor over the restaurant. Set upper
// panes back from the eave so individual posts shadow the glass from
// the side. The gable windows face west, toward the arriving ferry.
export function pier56(add: Add) {
  const x = 21378,
    z = -4831,
    west = x - 62.5;
  add(x, 2.82, z, 139, 0.82, 41, oak);
  add(x, 7.3, z, 125, 8.2, 30.6, spruce);
  add(x, 14.65, z, 128, 6.4, 33.6, 0x424641, 0, 0, -0.98);
  add(x, 17.9, z, 128, 0.31, 0.7, 0x767775);
  add(x, 17.81, z, 87.5, 2.43, 4.91, 0x33434a);
  add(x, 19.12, z, 90, 0.42, 5.72, 0xb5b7aa);
  for (let j = -10; j <= 10; j++)
    add(x + j * 4.23, 18.22, z, 0.22, 1.47, 5.06, verdigris);
  for (const side of [-1, 1]) {
    const face = z + side * 15.6;
    add(x, 11.35, face, 128, 0.6, 2.4, spruce);
    add(x, 8.35, face, 126, 0.57, 1.78, 0x24362f);
    add(x, 9.68, face, 125, 2.38, 0.68, glazing, 0, 14);
    for (let j = 0; j <= 52; j++) {
      add(
        west + (j * 125) / 52,
        9.74,
        face + side * 0.45,
        j % 4 ? 0.125 : 0.36,
        2.49,
        0.39,
        verdigris,
      );
    }
    const bay = 125 / 18;
    for (let j = 0; j < 18; j++) {
      const u = west + (j + 0.5) * bay;
      const restaurant = j < 14;
      add(u, 5.69, face, bay, 4.93, 0.72, restaurant ? butter : verdigris);
      add(u, 5.94, face + side * 0.43, bay - 0.8, 3.5, 0.32, 0x4f6a6b, 0, 14);
      add(u, 6.97, face + side * 0.66, bay - 0.65, 0.14, 0.18, oak);
      for (const k of [-1, 1])
        add(u + k * 1.05, 5.94, face + side * 0.69, 0.125, 3.42, 0.16, oak);
      if (restaurant) {
        add(u, 7.71, face + side * 1.36, bay - 0.05, 0.25, 2.58, 0xedc977);
        add(u, 7.45, face + side * 2.59, bay - 0.06, 0.56, 0.15, 0xf8d784);
      }
    }
    add(west - 0.5, 5.6, z + side * 9.88, 1.2, 4.8, 12.24, butter);
    add(west - 1.21, 5.95, z + side * 10, 0.35, 3.11, 9.77, 0x597070, 0, 14);
    add(west - 2, 7.76, z + side * 9.9, 3.67, 0.56, 11.96, 0xf5d183);
    for (let i = 0; i < 5; i++)
      add(west - 1.48, 5.91, z + side * (5.2 + i * 2.4), 0.32, 3.64, 0.14, oak);
    add(
      west - 1.73,
      14.64,
      z + side * 8.4,
      0.41,
      0.55,
      17.99,
      spruce,
      -side * Math.atan2(6.4, 16.8),
      -1,
    );
    add(west - 2, 10.2, z + side * 10, 0.4, 2.52, 10.5, glazing, 0, 14);
    for (let i = 0; i < 6; i++)
      add(
        west - 2.21,
        10.2,
        z + side * (4.82 + i * 2.07),
        0.22,
        2.9,
        0.23,
        spruce,
      );
  }
  add(west - 1, 9.81, z, 1.8, 3.66, 32, spruce);
  add(west - 1.16, 12.13, z, 2.13, 6.01, 9.63, spruce);
  add(west - 2.27, 12.99, z, 0.32, 3.28, 8.6, 0x92aead, 0, 14);
  for (let j = -2; j <= 2; j++)
    add(west - 2.53, 13, z + j * 2.12, 0.24, 3.39, 0.17, spruce);
  // Recess the glazed entrance between two timber jambs.
  add(west - 0.23, 5.71, z, 0.5, 5.04, 7.61, 0x3b3833);
  for (const sign of [-1, 1]) {
    add(west - 1.22, 5.71, z + sign * 3.61, 2.56, 5.04, 0.39, oak);
    add(west - 0.63, 4.69, z + sign * 0.82, 0.24, 2.87, 1.54, glazing, 0, 14);
    add(west - 0.88, 4.54, z + sign * 0.19, 0.09, 0.87, 0.055, 0xd4c6a3);
    add(west - 0.77, 6.85, z + sign * 1.66, 0.18, 1.07, 3.21, glazing, 0, 14);
    for (const k of [1, 2, 3])
      add(west - 0.73, 4.8, z + sign * (1.41 + 0.55 * k), 0.19, 3.1, 0.24, oak);
  }
  add(west - 2.85, 8.33, z, 2.06, 0.46, 9.7, 0x272e2d);
  pierSupports(add, x, z);
}

// Slender outboard fenders catch direct light while the inner piles
// recede into shadow. Leave the gaps between bents open to the bay.
function pierSupports(add: Add, x: number, z: number) {
  // Return the seawall along the inner end of the south walk.
  // The face at 21446 continues as far as the Pier 55 apron.
  add(21412, 1.07, -4836, 1.26, 4.19, 48.5, 0x47403b);
  add(21446, 1.21, -4791.15, 1.54, 4.58, 32.5, 0x514b44);
  add(21446, 3.55, -4791.15, 1.78, 0.26, 32.5, 0xa39c8c);
  for (let j = 1; j < 8; j++) {
    const station = -4809 + j * 4.52;
    add(21445.02, 1.29, station, 0.78, 5.1, 0.68, 0x73624f);
    add(21445.02, 3.84, station, 0.81, 0.14, 0.74, 0x97938a);
    add(21445.02, 2.72, station, 0.86, 0.28, 0.77, 0x777775);
    add(21445.4, 4.01, station, 0.11, 1.24, 0.11, verdigris);
  }
  add(21445.42, 4.57, -4791.15, 0.13, 0.13, 32.5, verdigris);
  add(21445.42, 4.09, -4791.15, 0.084, 0.084, 32.5, verdigris);

  for (let j = -6; j <= 4; j++)
    add(21411.24, 1.05, z + 4.6 * j, 0.66, 4.27, 0.72, tar);
  for (let j = 0; j <= 17; j++) {
    const station = x - 68 + j * 6;
    add(station, 2.21, z, 0.73, 0.54, 40.8, 0x554334);
    for (const v of [-19.9, -12, -4, 4, 12, 19.9])
      add(station, 0.55, z + v, 0.64, 3.52, 0.64, tar);
  }
  for (const side of [-1, 1]) {
    const edge = z + side * 20.52;
    // The south rail turns onto the wider mapped walk at x=21336.
    const span = side === 1 ? 27.5 : 139;
    for (const y of [3.64, 4.26])
      add(x - 69.5 + span / 2, y, edge, span, 0.095, 0.125, verdigris);
    for (let i = 0; i <= (side === 1 ? 8 : 46); i++) {
      const u = x - 69 + i * 3;
      add(u, 3.74, edge, 0.128, 1.16, 0.134, verdigris);
      if (i % 2) continue;
      add(u, 1.12, edge + side * 0.32, 0.55, 5.15, 0.58, 0x705942);
      add(u, 3.7, edge + side * 0.32, 0.57, 0.12, 0.61, 0xb0a18a);
    }
  }
  const edge = x - 69.6;
  for (const h of [2.44, 3.68, 4.26])
    add(edge, h, z, 0.26, h < 3 ? 0.39 : 0.125, 41, oak);
  for (let i = -6; i <= 6; i++) {
    add(edge, 3.74, z + 3.35 * i, 0.15, 1.14, 0.15, verdigris);
    // Inboard piles sit behind the fenders, with short raking braces
    // from the waterline to the cap at alternate stations.
    if (i % 2 !== 0) {
      add(edge + 0.49, 0.69, z + 3.35 * i, 0.54, 3.55, 0.54, 0x655341);
      for (const dir of [-1, 1])
        add(
          edge + 0.49,
          1.43,
          z + 3.35 * i + dir * 1.65,
          0.24,
          0.28,
          3.86,
          0x604d3c,
          dir * 0.52,
          -1,
        );
    }
    if (i % 2 === 0) {
      add(edge, 1.15, z + 3.35 * i, 0.67, 5.19, 0.69, 0x6b5342);
      add(edge, 3.77, z + 3.35 * i, 0.68, 0.12, 0.7, 0xa9977c);
    }
  }
}

// Place the rail inside the walk edge and the full fender outside.
// Use the mapped angle for every post, including the short return.
export function southRail(
  add: Add,
  x: number,
  z: number,
  w: number,
  d: number,
  a: number,
) {
  const c = Math.cos(a),
    s = Math.sin(a);
  function part(
    u: number,
    v: number,
    y: number,
    width: number,
    height: number,
    depth: number,
    tint: number,
  ) {
    add(x + c * u - s * v, y, z + s * u + c * v, width, height, depth, tint, a);
  }
  const rail = d / 2 - 0.09;
  for (const h of [3.64, 4.26]) {
    part(0, rail, h, w, 0.095, 0.125, verdigris);
    part(-w / 2, rail - 0.9, h, 0.125, 0.095, 1.8, verdigris);
  }
  const spans = Math.ceil(w / 3);
  for (let j = 0; j <= spans; j++) {
    const at = (j / spans - 0.5) * (w - 0.2);
    part(at, rail, 3.74, 0.128, 1.16, 0.134, verdigris);
    if (j % 2 || j === 0) continue;
    part(at, d / 2 + 0.32, 1.12, 0.55, 5.15, 0.58, 0x705942);
    part(at, d / 2 + 0.32, 3.7, 0.57, 0.12, 0.61, 0xb0a18a);
  }
}
