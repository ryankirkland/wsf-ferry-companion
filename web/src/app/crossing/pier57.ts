import type { boxes } from "./boxes";
type Add = ReturnType<typeof boxes>["add"];
const red = 0x994330,
  iron = 0x443632,
  cream = 0xe9d4a6,
  wood = 0x805338,
  roof = 0x65463e;

// Keep the walking surface at 3.35 m. Open water shows between
// the pile bents below it, with an outer row of taller fenders.
export function timberDeck(add: Add) {
  add(21323, 3.03, -4902, 162, 0.64, 45, 0x79634f);
  for (let i = 0; i < 27; i++) {
    const x = 21245 + i * 6;
    add(x, 2.48, -4902, 0.66, 0.5, 44.7, 0x483a30);
    for (const v of [-21, -12, -4, 4, 12, 21])
      add(x, 0.63, -4902 + v, 0.65, 3.4, 0.65, 0x312d27);
  }
  for (const sign of [-1, 1]) {
    const z = -4902 + sign * 22.5;
    add(21323, 2.43, z, 162, 0.66, 0.34, 0x614631);
    add(21323, 3.18, z, 162, 0.19, 0.44, 0x906446);
    // Leave a three metre break on the south face for serviceFloat.
    for (const y of [3.68, 4.38]) {
      if (sign < 0) add(21323, y, z, 162, 0.16, 0.18, wood);
      else {
        add(21273.5, y, z, 63, 0.16, 0.18, wood);
        add(21356, y, z, 96, 0.16, 0.18, wood);
      }
    }
    for (let j = 0; j <= 54; j++) {
      const x = 21242 + j * 3;
      const cap = 3.74 + 0.24 * Math.sin(3.7 * j + sign);
      add(x, 3.85, z, 0.15, 1.14, 0.17, wood);
      if ((j % 2 && sign < 0) || (sign > 0 && (x === 21305 || x === 21308)))
        continue;
      add(x, cap / 2 - 0.52, z + sign * 0.38, 0.49, cap + 1.04, 0.52, 0x564538);
      add(x, cap, z + sign * 0.38, 0.52, 0.084, 0.54, 0x99866b);
      add(x, 2.78, z + sign * 0.38, 0.55, 0.19, 0.57, 0x647070);
    }
  }
  for (let i = 0; i < 15; i++) {
    const z = -4923 + 3 * i;
    // Overlapping diagonal braces are visible through the west bents.
    if (i < 14)
      add(
        21242.48,
        1.35,
        z + 1.5,
        0.35,
        0.32,
        3.68,
        0x3a3027,
        i % 2 ? 0.61 : -0.61,
        -1,
      );
    add(21242, 0.85, z, 0.76, 4.51, 0.76, 0x44382d);
    add(21242, 3.9, z, 0.18, 1.13, 0.18, wood);
  }
  for (const y of [2.47, 3.68, 4.38])
    add(21242, y, -4902, 0.24, y < 3 ? 0.63 : 0.16, 45, wood);
}

// Miners Landing seen from south of the Wheel. The long glazed monitor
// follows the ridge, above an open deck on the restaurant side.
export function minersLanding(add: Add) {
  timberDeck(add);
  // Set the ground floor back a metre behind the glass. At the
  // Colman approach a coplanar backing can bleed through the windows.
  add(21340, 5.5, -4900.5, 113, 4.4, 26, iron);
  add(21340, 9.45, -4900, 113, 3.5, 27, red);
  add(21340, 13.29, -4900, 114, 4.3, 28, roof, 0, 0, -0.98);
  add(21337, 15.02, -4900, 104, 2.72, 4.8, iron);
  add(21337, 16.73, -4900, 105, 0.81, 5.7, roof, 0, 0, -0.96);
  for (let i = 0; i < 38; i++) {
    const x = 21287.05 + i * 2.7;
    add(x, 15.42, -4897.58, 2.34, 1.39, 0.13, i % 4 ? 0x475159 : 0x2e363d);
    add(x - 1.25, 15.37, -4897.51, 0.17, 1.86, 0.15, red);
  }
  for (const [x, w, h] of [
    [21296, 1.2, 0.83],
    [21309, 1.71, 1.4],
    [21324, 1.2, 0.91],
    [21339, 1.6, 1.26],
    [21364, 1.8, 1.31],
    [21377, 1.1, 0.89],
  ] as const) {
    add(x, 12.21 + h / 2, -4891.22, w, 0.88 + h, 1.52, 0x737374);
    add(x, 12.65 + h, -4891.22, w + 0.15, 0.17, 1.64, 0x98978f);
    add(x, 12.52 + h / 2, -4890.45, w * 0.76, h * 0.7, 0.12, 0x444545);
  }
  sign(add);
  // Taller squared parapet at the shore end.
  add(21386, 11.34, -4887.11, 21.3, 7.34, 2.31, red);
  add(21386, 14.98, -4887.11, 21.67, 0.42, 2.57, 0x722f22);
  for (let j = 0; j < 5; j++)
    add(21378 + 4 * j, 11.16, -4885.88, 2.44, 2.48, 0.27, 0x364149);
  for (let i = 0; i < 22; i++) {
    const x = 21286.5 + 5.1 * i;
    const front = i < 18 ? -4886.5 : -4885.95;
    add(x, 5.52, front, 4.7, 4.27, 0.19, i % 3 ? 0x242525 : 0x383938);
    add(x, 5.52, front + 0.16, 0.095, 4.32, 0.22, iron);
    add(x, 6.84, front + 0.18, 4.79, 0.14, 0.22, wood);
    add(x - 2.49, 5.63, front + 0.33, 0.46, 4.68, 0.75, wood);
    add(x, 7.88, front + 1.14, 5.16, 0.47, 3.21, 0x47595d);
    add(x, 7.65, front + 2.68, 5.14, 0.27, 0.2, 0xbea78a);
    if (i < 18) {
      add(x, 10.94, front + 0.13, 5.12, 0.36, 0.46, iron);
      if (i < 7 || i > 13)
        add(x, 9.51, front + 0.29, 4.33, 1.78, 0.64, 0x353f43);
    }
  }
  for (let i = 0; i < 12; i++) {
    const x = 21320 + i * 4.24 + 0.14 * Math.sin(i * 2.21);
    const h = 6.14 + 0.15 * Math.sin(i * 7.74);
    const blue = i % 3 ? 0x0878c7 : 0x2596d7;
    add(x, (3.35 + h) / 2, -4882.44, 0.104, h - 3.35, 0.104, cream);
    // Two crossed tapered panels per course leave a small gap
    // between the octagonal valances, even from water level.
    for (const a of [0, Math.PI / 4]) {
      add(x, h, -4882.44, 2.58, 0.21, 2.58, blue, a);
      add(x, h + 0.28, -4882.44, 2.58, 0.39, 2.58, blue, a, 0, 0.35);
      add(x, h + 0.62, -4882.44, 1.68, 0.34, 1.68, blue, a, 0, 0.91);
    }
    add(x, h + 0.84, -4882.44, 0.14, 0.15, 0.14, cream);
    add(x, 4.13, -4882.44, 1.66, 0.15, 1.34, wood);
    for (const side of [-1, 1]) {
      add(x + side * 1.17, 3.74, -4882.44, 0.49, 0.78, 0.53, 0x593b2b);
      add(x + side * 1.38, 4.29, -4882.44, 0.09, 0.61, 0.53, wood);
    }
  }
  // Deep-set west windows and the ticket pavilion under a separate roof.
  for (let j = 0; j < 6; j++) {
    const z = -4911.25 + 4.5 * j;
    add(21283.41, 6.31, z, 0.23, 4.96, 3.72, 0x273539);
    add(21283.12, 9.56, z, 0.94, 0.51, 4.51, cream);
  }
  add(21276, 5.52, -4906, 15, 4.4, 19, 0x803728);
  add(21276, 8.87, -4906, 16.1, 2.41, 20.2, roof, 0, 0, -0.98);
  add(21275.74, 5.81, -4896.46, 13.55, 2.15, 0.31, 0x293639);
  add(21276, 7.21, -4895.68, 15.47, 0.44, 2.6, 0x893129);
  // Keep the boarding line clear of the lowest suspended cabins.
  for (let j = 0; j < 5; j++) {
    const z = -4894 + j * 2.46;
    for (const x of [21254, 21259, 21264, 21269, 21274, 21279])
      add(x, 3.91, z, 0.12, 1.14, 0.12, iron);
    add(21266.5, 4.4, z, 25.1, 0.1, 0.11, cream);
    for (let i = 0; i < 7; i++) {
      const x = 21255.2 + i * 3.42 + Math.sin(j * 82 + i) * 1.1;
      const v = z + 1.22 + 0.51 * Math.sin(i * 12 + j * 4);
      add(x, 3.78, v, 0.34, 0.89, 0.32, 0x2c2828);
      add(
        x,
        4.52,
        v,
        0.49,
        0.79,
        0.48,
        [0x3f5060, 0x782b22, 0xc4aa72, 0x252833][(i + 3 * j) % 4]!,
      );
      add(x, 5.03, v, 0.28, 0.33, 0.31, 0x865946);
    }
  }
}

// Continuous gold strokes on the south parapet. The negative material
// code rotates a member in the facade plane about its local Z axis.
function sign(add: Add) {
  const strokes: Record<string, string[]> = {
    M: ["0008244840"],
    I: ["0848", "2820", "0040"],
    N: ["00084048"],
    E: ["48080040", "0434"],
    R: ["00083847453404", "2440"],
    S: ["480805434000"],
    L: ["080040"],
    A: ["002840", "1333"],
    D: ["00082846312000"],
    G: ["4818070130404424"],
  };
  const text = "MINERS LANDING";
  for (let j = 0; j < text.length; j++) {
    for (const stroke of strokes[text[j]!] ?? []) {
      for (let k = 2; k < stroke.length; k += 2) {
        const x = Number(stroke[k - 2]),
          y = Number(stroke[k - 1]);
        const dx = Number(stroke[k]) - x,
          dy = Number(stroke[k + 1]) - y;
        add(
          21376.94 + j * 1.33 + (x + dx / 2) * 0.226,
          12.91 + (y + dy / 2) * 0.17,
          -4885.84,
          Math.hypot(dx * 0.226, dy * 0.17) + 0.095,
          0.226,
          0.263,
          0xf5c85c,
          Math.atan2(dy * 0.17, dx * 0.226),
          -3,
        );
      }
    }
  }
}

// Small service float below the public deck. The sloped rails and truss
// braces use the same two landing elevations as the walking surface.
export function serviceFloat(add: Add) {
  add(21292, 0.45, -4873.8, 18, 0.72, 4.38, 0x53483e);
  add(21292, 0.84, -4873.8, 18.1, 0.16, 4.5, 0xa19680);
  add(21306.5, 3.16, -4877.17, 3, 0.38, 4.82, wood);
  for (const x of [21285, 21300]) {
    add(x, 1.48, -4871.41, 0.44, 6.7, 0.44, 0x55463b);
    add(x, 4.81, -4871.41, 0.47, 0.28, 0.47, cream);
    add(x, 0.96, -4871.41, 0.61, 0.43, 0.61, iron);
  }
  for (const x of [21305.3, 21307.7])
    add(x, 1.11, -4876.8, 0.42, 4.38, 0.42, wood);
  add(21294.5, 0.66, -4876.36, 1.65, 0.52, 1.02, iron);
  // A dark lifting frame straddles the lower end of the gangway.
  // Both posts sit on the float, outside the rails.
  for (const z of [-4876.63, -4874.53]) {
    add(21294.5, 3.25, z, 0.19, 4.78, 0.19, 0x2e3534);
    add(21294.5, 1.12, z, 0.33, 0.5, 0.33, 0x50544e);
  }
  add(21294.5, 5.65, -4875.58, 0.27, 0.23, 2.42, 0x272c2d);
  add(21294.5, 5.43, -4875.58, 0.43, 0.34, 0.49, 0x434d4e);
  const span = 11,
    rise = 2.43,
    a = Math.atan2(rise, span);
  add(
    21299.5,
    2.03,
    -4875.58,
    Math.hypot(span, rise) + 0.2,
    0.23,
    1.56,
    cream,
    a,
    -3,
  );
  for (const z of [-4876.31, -4874.85]) {
    add(
      21299.5,
      3.12,
      z,
      Math.hypot(span, rise) + 0.13,
      0.115,
      0.12,
      cream,
      a,
      -3,
    );
    for (let i = 0; i <= 8; i++) {
      const x = 21294 + (span * i) / 8,
        y = 0.83 + (rise * i) / 8;
      add(x, y + 0.49, z, 0.085, 1.12, 0.094, cream);
      if (i === 8) continue;
      const dy = rise / 8 + (i % 2 === 0 ? 1 : -1);
      add(
        x + span / 16,
        y + 0.515 + rise / 16,
        z,
        Math.hypot(span / 8, dy),
        0.081,
        0.083,
        cream,
        Math.atan2(dy, span / 8),
        -3,
      );
    }
  }
}
