import type { boxes } from "./boxes";

// One group per vehicle in the terminal queue. A group gets at
// most five bays per row, so all six rows fit in 30 transforms.
export function parking(angle: number) {
  const c = Math.cos(angle),
    s = Math.sin(angle);
  const rows = Array.from({ length: 6 }, () => [] as number[]);
  for (let row = 0; row < 6; row++) {
    for (let i = 0; i < 28; i++) {
      if (Math.sin(53 * i + row * 17) < 0.45) continue;
      const u = 23.6 + i * 3.21 + 0.17 * Math.sin(i * 3 + row);
      const v = 15 + row * 9.4 + 0.29 * Math.cos(i * 6.1 + row);
      const yaw =
        angle +
        0.064 * Math.sin(i + row) +
        (Math.cos(i * 1.31 + row) < 0 ? Math.PI : 0);
      const model = (i * 5 + row) % 6;
      rows[model]!.push(
        21606 + c * u - s * v,
        -4239 + s * u + c * v,
        Math.cos(yaw),
        Math.sin(yaw),
      );
    }
  }
  return rows.map((row) => new Float32Array(row));
}

// Mapped footprint, with illustrative overflow parking and timber bents.
// Set the deck from one offshore datum so its edge stays level over the tide.
export function pier48({ anchored }: ReturnType<typeof boxes>, angle: number) {
  const add = anchored(20700, -4500),
    c = Math.cos(angle),
    s = Math.sin(angle);
  function part(
    u: number,
    v: number,
    y: number,
    w: number,
    d: number,
    h: number,
    paint: number,
    taper = 0,
  ) {
    add(
      21606 + c * u - s * v,
      y,
      -4239 + s * u + c * v,
      w,
      h,
      d,
      paint,
      angle,
      0,
      taper,
    );
  }
  part(0, 0, 2.74, 267, 156, 1.24, 0x656361);
  for (let j = -21; j <= 21; j++) {
    const u = j * 6.28;
    part(u, 0, 1.94, 1.08, 155, 0.69, 0x51493f);
    for (const v of [-76, -69, 69, 76])
      part(u, v, 0.24, 0.8, 0.83, 3.8, 0x3e3931);
  }
  for (const v of [-77.6, 77.6]) {
    part(0, v, 3.53, 267, 0.74, 0.34, 0xb6b4a5);
    for (let j = -21; j <= 21; j++)
      part(j * 6.28, v, 4.25, 0.12, 0.12, 1.48, 0x777a75);
    part(0, v, 4.92, 267, 0.1, 0.11, 0x9e9e94);
  }
  for (let j = -12; j <= 12; j++) {
    const v = j * 6.38;
    for (const u of [132, 126, 120])
      part(u, v, 0.39, 0.87, 0.87, 4.24, 0x39332d);
    part(132.9, v, 1, 1.34, 1.32, 5.12, 0x4e453c);
    part(132.9, v, 3.63, 1.42, 1.39, 0.18, 0xb6b1a4);
    if (j % 4 === 0) {
      part(127, v, 8.55, 0.31, 0.31, 10.42, 0x62605a);
      part(127, v, 13.83, 2.34, 0.73, 0.38, 0xd8d4cb);
    }
  }
  part(132, 0, 3.55, 0.87, 156, 0.41, 0xc5c3b1);
  for (let row = 0; row < 6; row++)
    for (let i = 0; i <= 28; i++)
      part(22 + i * 3.21, 15 + row * 9.4, 3.38, 0.11, 5.9, 0.03, 0xcebf92);
  // Access from the landward end, with a clear two-way aisle between
  // the overflow bays and equipment stacks. Keep the gate open.
  for (const side of [-1, 1]) {
    part(-131, side * 41, 4.52, 0.12, 71, 0.12, 0x676963);
    for (let j = 0; j < 18; j++)
      part(-131, side * (5.5 + j * 4.16), 4.49, 0.13, 0.13, 2.26, 0x60605c);
    part(-119, side * 6.6, 3.84, 16, 0.78, 0.97, 0xb3afa3, 0.29);
    part(-128, side * 5.5, 5.71, 0.43, 0.43, 4.7, 0x454c4c);
    part(-128, side * 5.5, 4.11, 0.52, 0.52, 1.5, 0xdda548);
    part(-128, side * 5.5, 8.1, 1.62, 0.73, 0.22, 0xe4decc);
    part(-128, side * 5.5, 5.98, 0.19, 2.3, 1.06, 0x255065);
    for (const v of [10, 66]) {
      part(66.9, v * side, 3.38, 91, 0.18, 0.03, 0xc7b690);
      for (let i = 0; i < 6; i++) {
        const u = 24 + i * 17;
        part(u, side * (v + 0.74), 3.375, 1.4, 0.68, 0.022, 0x313336);
        for (let j = -3; j <= 3; j++)
          part(u + j * 0.18, side * (v + 0.74), 3.393, 0.062, 0.66, 0.018, 0x767879);
      }
    }
  }
  for (let j = -10; j <= 10; j++)
    part(j * 11, 0, 3.38, 4.9, 0.18, 0.03, 0xe1c072);

  // Illustrative storage along the service edge. Corrugations, door
  // bars and corner castings share the deck's local coordinates.
  const paints = [0x8b4d3d, 0x42626d, 0xb2b0a4, 0x516461, 0x955f40];
  for (const [u, v, level, paint] of [
    [31, -56, 0, 1], [45, -56, 0, 4], [59, -56, 0, 0],
    [45, -56, 1, 2], [59, -56, 1, 1], [31, -52, 0, 3],
    [45, -52, 0, 1], [82, -23, 0, 2], [96, -23, 0, 0],
    [96, -19, 0, 3], [-82, -63, 0, 0], [-68, -63, 0, 2],
    [-54, -63, 0, 3], [-68, -63, 1, 1], [-29, 61, 0, 4],
    [-15, 61, 0, 1], [-29, 57, 0, 2],
  ] as const) {
    const y = 4.66 + 2.6 * level;
    part(u, v, y, 12.2, 2.44, 2.6, paints[paint]!);
    if (!level) part(u, v, 3.374, 12.55, 2.86, 0.022, 0x383938);
    for (const side of [-1, 1]) {
      part(u + 6.14, v + side * 0.54, y, 0.11, 0.085, 2.5, 0xaaa89d);
      for (let j = -9; j <= 9; j++)
        part(u + j * 0.64, v + side * 1.22, y, 0.14, 0.09, 2.41, paints[paint]!);
    }
  }
  // Short contact shadows under parked cars beyond the ship shadow map.
  for (const group of parking(angle))
    for (let j = 0; j < group.length; j += 4)
      add(
        group[j]!,
        3.372,
        group[j + 1]!,
        1.85,
        0.018,
        4.15,
        0x2a2927,
        Math.atan2(group[j + 3]!, group[j + 2]!),
      );
}
