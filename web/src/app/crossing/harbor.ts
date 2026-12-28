import { transferTower } from "./transferTower";
import { passengerFloat } from "./landings";
import { mooring } from "./marina";
import type { boxes } from "./boxes";
type Add = ReturnType<typeof boxes>["add"];

// Bremerton's float fingers are mapped as lines, with no recorded width.
// Keep the floating decks low, with timber piles and separate mooring slips.
export function harbor(
  add: Add,
  x: number,
  z: number,
  w: number,
  d: number,
  a: number,
  empty = false,
) {
  const c = Math.cos(a),
    s = Math.sin(a);
  function place(
    u: number,
    y: number,
    v: number,
    length: number,
    h: number,
    width: number,
    paint: number,
    taper = 0,
    style = 0,
  ) {
    add(
      x + c * u - s * v,
      y,
      z + s * u + c * v,
      length,
      h,
      width,
      paint,
      a,
      style,
      taper,
    );
  }
  if (x === 145 && z === 37) return passengerFloat(add, empty);
  // The four outer rows and split D dock are assembled together
  // from their endpoints in marinaRows. Ignore the coarse rectangles.
  if (
    (x === 238 && z === -160) ||
    (x === 205 && z === -109) ||
    (x === 243 && z === -261) ||
    (x === 199 && z === -222) ||
    (x === 293 && z === -199) ||
    (x === 244 && z === -76)
  )
    return;
  const timber = 0x554942,
    white = 0xf1eee1;
  if (w < 10 && d > 2) {
    for (const i of [-1, 1])
      for (const j of [-1, 1]) {
        place(i * w * 0.31, 1.9, j * d * 0.31, 0.86, 6, 0.86, 0x342f2b);
        place(i * w * 0.31, 4.96, j * d * 0.31, 0.93, 0.19, 0.93, white);
      }
    place(0, 3.38, 0, w * 0.85, 0.62, d * 0.85, timber);
    for (const i of [-1, 1])
      place(0, 1.64, i * d * 0.42, w * 0.7, 4.2, 0.45, 0x20262a);
    place(0, 4.21, 0, 1.25, 1.1, 1.25, 0xb9822c);
    return;
  }
  if (d <= 1 || w < 10) {
    place(0, 0.53, 0, w, 0.56, Math.max(1.25, d), 0x9b8d79);
    for (let i = 1; i < w; i += 11)
      place(i - w / 2, 1.56, 0, 0.48, 4, 0.48, timber);
    // Keep the same side of each finger even when the mapped line reverses.
    if (w >= 17 && w < 29 && z < -42) {
      const side = c > 0 ? 1 : -1;
      // The inner fingers cross a main float at their midpoint.
      const along = x < 180 ? side * 7.25 : 0;
      mooring(
        add,
        x + along * c - side * 3.16 * s,
        z + along * s + side * 3.16 * c,
        a,
        x,
        1,
        z > -106 ? -side * (3.16 - Math.max(1.25, d) / 2) : 0,
      );
    }
    // Guest berths on the inside of the southern float. Keep the
    // outside face free and leave the first two fingers open.
    if (x === 154 && z === -70) {
      for (let j = 0; j < 8; j++) {
        const u = 10 + j * 8.3;
        place(u - 3.8, 0.61, -6.26, 1.07, 0.52, 11.8, 0xaea18b);
        place(u - 3.8, 1.37, -11.37, 0.46, 4.5, 0.46, timber);
        if (j < 2 || j === 5) continue;
        mooring(
          add,
          x + c * u + 8.1 * s,
          z + s * u - 8.1 * c,
          a - Math.PI / 2,
          j * 9 + 8,
          1,
          -3.8 + 1.07 / 2,
        );
      }
    }
    return;
  }
  place(0, 2.45, 0, w, 1.1, d, 0x8b8377);
  for (const side of [-1, 1]) {
    const edge = side * (d / 2 - 0.35);
    place(0, 2.6, edge, w, 0.45, 1.02, timber);

    const rail = (start: number, end: number) => {
      for (let i = 0; i < 3; i++)
        place(
          (start + end) / 2,
          3.18 + i * 0.4,
          edge,
          end - start,
          0.075,
          0.09,
          0xc2c6b7,
        );
      for (let u = start + 0.4; u < end; u += 3.1)
        place(u, 3.52, edge, 0.11, 1.1, 0.11, white);
    };
    const passage = x === 68 && z === -38 && side < 0;
    // Rail breaks align with the four landings in marinaRows.
    const gates =
      x === 137 && z === -197 && side === -1
        ? [-39.67, -5.71, 47.78]
        : x === 133 && z === -232 && side === 1
          ? [50.58]
          : [];
    let from = -w / 2;
    for (const gate of gates) {
      rail(from, gate - 1.78);
      from = gate + 1.78;
    }
    rail(from, passage ? 39 : w / 2);
    if (passage) {
      place(43.55, 2.41, -13, 9.1, 1.16, 6.64, 0x877d6c);
      for (const u of [39.1, 47.74]) {
        place(u, 3.47, -11.2, 0.11, 1.18, 0.11, white);
        place(u, 3.98, -10.4, 0.11, 0.081, 1.81, white);
      }
    }
    for (let j = 2; j < w; j += 7) {
      if (passage && j - w / 2 > 38) continue;
      if (gates.some((gate) => Math.abs(j - w / 2 - gate) < 2.54)) continue;
      place(j - w / 2, 1, edge, 1.1, 4, 1, timber);
      place(j - w / 2, 2.25, edge + side * 0.53, 0.92, 3.9, 0.64, 0x28282a);
      place(j - w / 2, 4.27, edge + side * 0.53, 0.94, 0.24, 0.68, 0xdfaa51);
    }
    if (d >= 16) place(0, 3.03, side * d * 0.26, w, 0.05, 0.12, 0xe0d8a8);
  }
  if (x === 68 && z === -38) {
    // Covered passenger walkway, fascia, framing and glazed waiting room.
    place(-w * 0.14, 5.5, 0, w * 0.64, 4.9, 6, 0x425869, 0, 5);
    place(-w * 0.14, 7.92, 0, w * 0.66, 0.47, 7.7, 0xcac6b9);
    place(-w * 0.14, 8.57, 0, w * 0.66, 1.1, 7.7, 0x335765, 0.18);
    // Keep the folds on the flat crown inside the tapered hips.
    const crown = w * 0.66 * 0.82;
    const panels = Math.round(crown / 2.36);
    for (let i = 1; i < panels; i++)
      place(
        -w * 0.14 + crown * (i / panels - 0.5),
        9.14,
        0,
        0.093,
        0.061,
        6.29,
        0x577583,
      );
    for (const side of [-1, 1]) {
      place(-w * 0.14, 8.067, side * 3.84, w * 0.66, 0.128, 0.114, 0x84969d);
      place(-w * 0.14, 7.642, side * 3.046, w * 0.64, 0.108, 0.123, 0x263941);
    }
    for (let i = 0; i < w * 0.64; i += 2.9)
      place(i - w * 0.46, 5.4, 0, 0.16, 5.2, 6.3, 0xadb2ad);
    for (let i = 0; i < 4; i++)
      place(-w * 0.14, 3.4 + 1.23 * i, 0, w * 0.64, 0.11, 6.19, 0xd3d5ce);

    // The route stripe from footGangway terminates at the original
    // glass line. Return the side lights out beneath the roof overhang
    // and leave the double exit recessed behind their leading edges.
    const end = w * 0.18,
      jamb = end + 0.81,
      metal = 0xc4cbc4,
      teal = 0x234150;
    place(end + 0.68, 3.023, 0, 1.37, 0.055, 3.48, 0x394447);
    place(end + 0.35, 3.068, 0, 0.32, 0.048, 3.14, 0xefbc58);
    place(end + 0.49, 5.97, 0, 1.04, 0.29, 3.36, teal);
    place(jamb + 0.19, 6.09, 0, 0.16, 0.14, 3.46, 0xeabd61);
    place(end + 0.13, 6.91, 0, 0.19, 1.59, 3.04, 0x587382, 0, 6);
    place(end + 0.24, 6.91, 0, 0.12, 1.59, 0.1, metal);
    for (const side of [-1, 1]) {
      const edge = side * 1.58;
      place(end + 0.4, 5.36, edge, 0.84, 4.72, 0.21, teal);
      place(jamb, 5.36, edge, 0.2, 4.72, 0.19, metal);
      place(jamb, 5.36, side * 2.33, 0.14, 4.72, 1.32, 0x66818d, 0, 6);
      place(jamb, 4.09, side * 2.33, 0.19, 0.13, 1.4, metal);
      place(end + 0.36, 5.36, side * 3, 0.82, 4.72, 0.13, 0x597581, 0, 6);
      place(jamb, 5.36, side * 3, 0.18, 4.72, 0.16, metal);
      // Painted kick plates, reflective leaves and panic hardware.
      const leaf = side * 0.74;
      place(end + 0.12, 4.45, leaf, 0.19, 2.77, 1.47, teal);
      place(end + 0.22, 4.56, leaf, 0.1, 2.22, 1.26, 0x344f5e, 0, 6);
      place(end + 0.24, 3.26, leaf, 0.09, 0.31, 1.25, 0x819194);
      place(end + 0.28, 4.44, side * 0.061, 0.12, 2.73, 0.11, metal);
      place(end + 0.33, 4.12, leaf, 0.19, 0.13, 1.21, 0xe1e1cd);
    }
  }
}

// Follow the stepped seawall south of the Bremerton apron.
export function promenade(add: Add) {
  const edge = [
    [-42, 8],
    [-14, 49],
    [-14, 59],
    [-91, 133],
    [-132, 138],
  ] as const;
  for (let i = 1; i < edge.length; i++) {
    const [x, z] = edge[i - 1]!,
      [tx, tz] = edge[i]!;
    const a = Math.atan2(tz - z, tx - x),
      c = Math.cos(a),
      s = Math.sin(a),
      length = Math.hypot(tx - x, tz - z);
    const place = (
      u: number,
      v: number,
      y: number,
      w: number,
      h: number,
      d: number,
      color: number,
    ) => add(x + c * u - s * v, y, z + s * u + c * v, w, h, d, color, a);
    place(length / 2, 2.6, 1.15, length + 2, 4.1, 6, 0x777369);
    place(length / 2, 2.6, 3.24, length + 2, 0.22, 6.4, 0xb2a58f);
    for (let j = 0; j < 4; j++)
      place(length / 2, 0, 3.5 + j * 0.29, length, 0.065, 0.09, 0x414648);
    for (let j = 0; j < length; j += 2.7) {
      place(j, 0, 3.83, 0.11, 1.22, 0.11, 0x33434a);
      place(j, -0.58, 1, 0.52, 4.5, 0.48, 0x454039);
    }
    // Riprap below the outer park path, clear of the loading span.
    if (i >= 3)
      for (let j = 0; j < length; j += 1.36) {
        for (let k = 0; k < 3; k++) {
          const r = 0.54 + 0.39 * Math.sin(j * 9.38 + k * 63.7);
          add(
            x + c * (j + 0.41 * k) + s * (k + 1),
            2.09 - k * 0.94 + r * 0.36,
            z + s * (j + 0.41 * k) - c * (k + 1),
            1.61 + r,
            0.98 + r,
            1.73 + r * 0.4,
            k === 2 ? 0x434641 : r < 0.5 ? 0x67645a : 0x89847a,
            a + r,
            0,
            0.52,
          );
        }
      }
    for (let j = 6; j < length; j += 15) {
      place(j, 1.3, 6, 0.16, 5.6, 0.16, 0x313a40);
      place(j, 1.3, 8.79, 0.58, 0.7, 0.58, 0xf4e2b9);
      place(j, 1.3, 9.23, 0.74, 0.21, 0.74, 0x253841);
      // Slatted timber seating facing the Sound, on two cast feet.
      for (const offset of [-0.91, 0.91]) {
        place(j + 2 + offset, 4, 3.58, 0.11, 0.49, 0.55, 0x252e30);
        place(j + 2 + offset, 4.27, 3.89, 0.095, 0.78, 0.08, 0x303638);
      }
      for (let k = 0; k < 4; k++) {
        place(j + 2, 3.76 + k * 0.14, 3.83, 2.53, 0.079, 0.116, 0x986543);
        place(j + 2, 4.22, 3.97 + k * 0.112, 2.53, 0.092, 0.061, 0x794227);
      }
      if (j + 7 > length) continue;
      // A pair of low planters flanks each seating area inland.
      for (const end of [-1, 1]) {
        const u = j + 2 + end * 2.1;
        place(u, 4, 3.59, 1.21, 0.52, 1.02, 0x928778);
        place(u, 4, 3.86, 1.28, 0.1, 1.09, 0xc6b69f);
        for (let k = 0; k < 12; k++) {
          const t = k * 2.4 + j;
          const h = 0.21 + 0.31 * (0.5 + 0.5 * Math.sin(t * 4));
          const along = u + 0.41 * Math.cos(t),
            across = 4 + 0.36 * Math.sin(t);
          add(
            x + c * along - s * across,
            3.88 + h * 0.5,
            z + s * along + c * across,
            0.51,
            h,
            0.39,
            k % 3 === 1 ? 0x677534 : 0x3e542c,
            t,
            0,
            0.84,
          );
          if (k % 3 === 0)
            place(
              along,
              across,
              3.88 + h,
              0.17,
              0.107,
              0.14,
              end < 0 ? 0xc98a68 : 0xb4aac7,
            );
        }
      }
    }
  }
}

export function terminals(add: Add, island = false) {
  // Terminal sheds, aprons, transfer spans and timber dolphins.
  for (const [x, z, a] of [
    [21531, -4466, 0],
    [-49, -26, 0.8],
  ] as const) {
    add(x, x < 0 ? 1.9 : 2, z, 120, 2, 112, 0x736e67, a);
    if (x > 0) continue;
    // Holding lanes beside the passenger concourse. The vehicle
    // instances in hull.ts use this same terminal frame.
    const c = Math.cos(a),
      s = Math.sin(a);
    const onApron = (
      u: number,
      v: number,
      y: number,
      l: number,
      w: number,
      h: number,
      color: number,
    ) => {
      add(x + c * u - s * v, y, z + s * u + c * v, l, h, w, color, a);
    };
    // A one-way sweep from the holding rows around the passenger
    // building. The strips follow the inside and outside curb.
    for (const radius of [5.16, 8.84, 12.52, 16.2, 19.88]) {
      for (let j = 0; j < 17; j++) {
        const t = ((j + 0.5) * Math.PI) / 34;
        const u = 39 + radius * Math.sin(t),
          v = -13 - radius * Math.cos(t);
        add(
          x + c * u - s * v,
          2.937,
          z + s * u + c * v,
          radius * 0.093,
          0.044,
          0.17,
          0xe2d8b2,
          a + t,
        );
      }
    }
    for (let i = 0; i <= 4; i++)
      onApron(-6.25, -18.16 - i * 3.68, 2.933, 90.5, 0.14, 0.04, 0xe8dfbf);
    for (let j = 0; j < 6; j++)
      onApron(-2, -19.5 - j * 2.3, 2.937, 3.7, 1.16, 0.05, 0xe4e1d4);
    for (let i = -3; i <= 3; i++) {
      onApron(-16 + i * 4.1, -16.7, 3.63, 0.24, 0.24, 1.5, 0xedb64b);
      onApron(-16 + i * 4.1, -16.7, 4.11, 0.28, 0.28, 0.18, 0xf1eee3);
    }
    for (let i = -4; i <= 4; i++) {
      onApron(10 * i, 0, 15.31, 4.62, 3.08, 0.68, 0x8c9896);
      onApron(10 * i, 0, 15.71, 4.85, 3.3, 0.18, 0xbac0bc);
    }
    // Leave an open drive-through under the passenger level.
    add(x, 11, z, 85, 4, 32, 0xc1bdb1, a, 5);
    add(x, 8.7, z, 87, 0.62, 34, 0x9a9d98, a);
    for (let i = -3; i <= 3; i++)
      for (const side of [-1, 1]) {
        add(
          x + 12 * i * Math.cos(a) - 14 * side * Math.sin(a),
          5.6,
          z + 12 * i * Math.sin(a) + 14 * side * Math.cos(a),
          1.3,
          6,
          1.3,
          0x898579,
          a,
        );
      }
    add(x, 14, z, 92, 2, 39, 0x42616a, a);
    // Deep canopy, split clerestory and curbside protection beneath
    // the elevated Bremerton passenger hall.
    for (const side of [-1, 1]) {
      onApron(0, side * 16.3, 10.39, 85, 0.32, 0.19, 0xb6b5a4);
      onApron(0, side * 17.18, 12.92, 87, 2.7, 0.31, 0x657477);
      for (let j = -3; j <= 3; j++) {
        onApron(j * 12, side * 16.34, 10.98, 0.41, 0.87, 4.39, 0xd4cbb7);
        onApron(j * 12, side * 14, 3.28, 1.61, 1.68, 0.76, 0xe2af42);
      }
    }
    for (let j = -2; j <= 2; j++) {
      onApron(42.7, j * 6.25, 10.93, 0.59, 0.24, 4.17, 0xc6b8a5);
      onApron(42.9, j * 6.25, 8.49, 0.57, 4.87, 0.18, 0xf3d5a4);
    }
  }
  // Pile-supported marshalling apron and holding lanes.
  add(21533, 2, -4498, 124, 2.96, 176, 0x686867);
  // Exposed edge of the south apron seen across the wing wall.
  for (let i = 0; i < 6; i++) {
    const z = -4411 - 3.6 * i;
    add(21470.72, 1.09, z, 0.63, 4.11, 0.78, 0x504943);
    add(21470.62, 2.76, z, 0.91, 0.65, 1.21, 0x938c7e);
    add(21470.46, 1.77, z, 0.16, 0.143, 0.86, 0x756a59);
  }
  add(21470.71, 3.241, -4420.5, 0.63, 0.46, 20.92, 0x9c988e);
  for (const z of [-4570, -4506, -4435])
    add(21589, 3.93, z, 1.21, 1.14, 26, 0xb3ac9a);
  for (let i = 0; i < 33; i++) {
    const z = -4582 + i * 5.2;
    if (![-4450, -4506, -4547].some((station) => Math.abs(z - station) < 9))
      add(21486, 1.28, z, 1.58, 4.35, 1.36, 0x393734);
    if ([-4450, -4506, -4547].some((station) => Math.abs(z - station) < 11))
      continue;
    add(21540, 3.51, z, 91, 0.035, 0.13, 0xe4cf8e);
  }
  // A cross street, perimeter fence and exit booths beyond the lanes.
  add(21579, 3.52, -4498, 17, 0.12, 171, 0x595f5f);
  for (let j = 0; j < 38; j++) {
    const z = -4582 + j * 4.52;
    if (Math.abs(z + 4470) > 12 && Math.abs(z + 4540) > 12)
      add(21589, 5.04, z, 0.16, 3.35, 0.16, 0x464c4c);
    if (j % 2) add(21579, 3.61, z, 0.15, 0.03, 3.64, 0xe3d7aa);
  }
  for (const z of [-4470, -4540]) {
    add(21597, 3.44, z, 32, 0.28, 17, 0x555758);
    for (const offset of [-7, 0, 7])
      add(21597, 3.6, z + offset, 32, 0.03, 0.18, 0xe4d7a9);
  }
  for (const z of [-4570, -4506, -4435])
    for (const h of [4.75, 5.7, 6.51])
      add(21589, h, z, 0.14, 0.12, 26, 0x727879);
  for (const z of [-4450, -4506, -4547]) {
    for (const sign of [-1, 1]) {
      add(21563, 4.45, z + sign * 7.89, 6.2, 2.1, 2.26, 0xb9b5a3);
      add(21563, 6.13, z + sign * 7.89, 5.9, 1.32, 2.19, 0x41565f);
      add(21563, 7.29, z + sign * 7.89, 0.38, 2.84, 0.38, 0xe3dbbf);
    }
    add(21563, 8.38, z, 9, 0.88, 18, 0x536969);
    add(21558, 7.99, z, 0.51, 0.81, 18, 0xc7c4b8);
  }
  for (const z of [-4480, -4433, -4518, island ? -4564 : -4561]) {
    for (let j = 0; j < 5; j++) add(21441 + j * 8, 4, z, 2, 10, 2, 0x555046);
    for (let i = 0; i < 16; i++) {
      const x = 21441 + i * 2.09;
      add(x, 5, z, 1.02, 8.6, 1.45, 0x3a3432);
      add(x, 9.39, z, 1.07, 0.21, 1.48, 0xe3dac3);
      add(x, 9.98, z, 0.09, 1.48, 0.09, 0x90958e);
    }
    for (const h of [2.5, 6.2, 9.65, 10.6])
      add(21457, h, z, 33.74, 0.13, 1.62, 0x9d9181);
    add(21457, 8, z, 36, 0.8, 2.3, 0xe4b458);
    // End brackets below the overhanging wale.
    for (const side of [-1, 1])
      add(
        21439.84,
        7.276,
        z + 0.62 * side,
        1.28,
        0.16,
        0.14,
        0x655644,
        0,
        -6,
        -0.63,
      );
    // A galvanized shoe closes the end grain. Two strips of
    // reflective tape sit between the four recessed fasteners.
    add(21438.96, 8, z, 0.094, 0.74, 2.22, 0x766958);
    for (const side of [-1, 1]) {
      add(21438.904, 8, z + side * 0.54, 0.023, 0.186, 0.71, 0xd9c285);
    }
    // Paired through-bolts and backing plates on the wing-wall wale.
    for (let i = 0; i < 16; i++) {
      const x = 21441 + i * 2.09;
      for (const side of [-1, 1]) {
        add(x, 8, z + side * 1.16, 0.234, 0.62, 0.044, 0x906635);
        for (const offset of [-0.19, 0.19])
          add(x, 8 + offset, z + side * 1.194, 0.117, 0.113, 0.058, 0x584b3d);
      }
    }
  }
  for (const [slip, z] of [-4450, -4506, -4547].entries()) {
    add(21514, 3, z, 114, 1.1, 15, 0x63696a);
    // Apron hinge plates, marker stripes and operator cabinets.
    for (const side of [-1, 1]) {
      add(21475.5, 4.45, z + side * 7.79, 1.22, 2.4, 1.1, 0x517273);
      add(21475.5, 5.72, z + side * 7.79, 1.46, 0.18, 1.26, 0xf4ebd4);
      for (let j = 0; j < 4; j++) {
        // Cones stay on the lane margins. Slips two and three have
        // shorter runs near the hinge and different working gaps.
        if ((slip === 1 && j === 2) || (slip === 2 && j > 1)) continue;
        const x =
          21459.2 +
          j * 3.7 +
          0.43 * Math.sin(3.4 * j + side * 1.7 + slip * 2.6);
        add(x, 3.6, z + side * 5.54, 0.37, 0.1, 0.37, 0x272727);
        add(x, 3.96, z + side * 5.54, 0.29, 0.67, 0.29, 0xf46421, 0, 0, 0.87);
        add(
          x,
          4.024,
          z + side * 5.54,
          0.166,
          0.107,
          0.166,
          0xffefd3,
          0,
          0,
          0.26,
        );
      }
    }
    for (let i = -7; i <= 7; i++) {
      add(21457.55, 3.58, z + i * 0.92, 1.06, 0.087, 0.86, 0x797974);
      add(21457.09, 3.63, z + i * 0.92, 0.15, 0.03, 0.83, 0xe1af47);
    }
    for (let i = -7; i <= 7; i++) {
      const v = z + 0.94 * i;
      add(21457.2, 2.98, v, 0.25, 0.96, 0.85, 0x464947);
      add(21457.16, 3.43, v, 0.45, 0.22, 0.74, 0xc69341);
      add(21459.1, 2.18, v, 4.12, 0.77, 0.16, 0x373e41);
      for (const side of [-1, 1])
        add(21457.05, 3.03, v + 0.28 * side, 0.14, 0.12, 0.12, 0xb3b09c);
    }
    for (let lane = -2; lane <= 2; lane++)
      for (let j = 3; j < 12; j++)
        add(21460 + 8 * j, 3.57, z + lane * 3, 4.7, 0.032, 0.14, 0xe7d6a8);
    const paint = 0xebe6cc;
    add(21568.6, 3.588, z, 0.58, 0.036, 13.64, paint);
    for (const sign of [-1, 1]) {
      const lane = z + sign * 2.57;
      add(21560, 3.59, lane, 5.2, 0.04, 0.37, paint);
      add(21562.46, 3.59, lane + sign * 0.96, 0.37, 0.04, 2.13, paint);
      for (const arm of [-1, 1])
        add(
          21562.46 + arm * 0.43,
          3.59,
          lane + sign * 1.68,
          1.32,
          0.04,
          0.33,
          paint,
          -sign * arm * 0.73,
        );
    }
    transferTower(add, z, slip + 1);
  }
  // Passenger concourse set behind the three vehicle transfer spans.
  add(21508, 9.43, -4498, 39, 0.76, 172, 0xa6a196);
  add(21508, 12, -4498, 32, 4.5, 165, 0xd1cabb, 0, 5);
  add(21508, 14.61, -4498, 39, 0.85, 173, 0x515556);
  add(21508, 15.36, -4498, 38, 0.72, 173, 0x4b5659);
  for (let j = -14; j <= 14; j++) {
    const z = -4498 + j * 5.77;
    if (![-4450, -4506, -4547].some((station) => Math.abs(z - station) < 8.5)) {
      add(21490, 4.43, z, 1.33, 10, 1.26, 0x373837);
      add(21490, 3.67, z, 1.97, 0.42, 1.91, 0x938e83);
      add(21490, 3.95, z, 1.57, 0.19, 1.49, 0x646c6c);
      add(21490, 5.5, z, 1.39, 0.65, 1.33, 0xe3dcd2);
    }
    add(21490, 12, z, 0.38, 5.1, 0.37, 0x475055);
    add(21491, 13.71, z, 1.1, 0.61, 5.75, 0xb5884a);
  }
  // Bays of timber louvers alternate with exposed glass under the
  // deep fascia. Steel cross-braces run back to the concourse slab.
  for (let i = -14; i < 14; i++) {
    const z = -4498 + (i + 0.5) * 5.77;
    if (i < -5 || i > 10) {
      for (let j = -4; j <= 4; j++)
        add(21490.3, 12.32, z + j * 0.605, 0.56, 3.78, 0.34, 0xd69c5d, 0.29);
    } else {
      add(21490.5, 10.21, z, 2.1, 0.93, 5.76, 0xded9cc);
      add(21490.2, 13.72, z, 1.45, 0.084, 5.75, 0xffdf94);
    }
    if (i % 3 === 0) {
      add(21490, 12.02, z, 0.19, 0.18, 7.21, 0x424342, 0.668, -1);
      add(21490, 12.02, z, 0.19, 0.18, 7.21, 0x424342, -0.668, -1);
    }
  }
  for (let i = 0; i < 8; i++) {
    const z = -4570 + i * 20;
    add(21508, 15.93, z, 7, 0.6, 4, 0x727978);
    add(21508, 16.32, z, 7.2, 0.21, 4.2, 0x949d98);
    for (const side of [-1, 1])
      add(21508 + side * 1.58, 16.47, z, 2.5, 0.16, 2.5, 0x455258);
  }
  for (const h of [9.4, 10.8, 13.9])
    add(21489, h, -4498, 0.41, 0.35, 169, 0xf1ecda);
}
