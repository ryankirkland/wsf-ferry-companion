import type { boxes } from "./boxes";

// One bit per parking space. The deck shader projects the same
// occupied spaces along the sun vector without a second car draw.
export const occupiedBays = Array.from({ length: 6 }, (_, row) => {
  let mask = 0;
  for (let i = 0; i < 28; i++) {
    const seed = Math.sin(57.17 * i + 81.21 * row) * 4318.9;
    if (seed - Math.floor(seed) <= 0.31 + 0.19 * Math.cos(row * 2.3))
      mask |= 1 << i;
  }
  return mask;
});

// One group per vehicle in the terminal queue. A group gets at
// most five bays per row, so all six rows fit in 30 transforms.
export function parking(angle: number) {
  const c = Math.cos(angle),
    s = Math.sin(angle);
  const rows = Array.from({ length: 6 }, () => [] as number[]);
  for (let row = 0; row < 6; row++) {
    for (let i = 0; i < 28; i++) {
      // Use a different occupancy pattern down each aisle. The same
      // transforms also place the contact shadows in the static pass.
      if (!(occupiedBays[row]! & (1 << i))) continue;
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
    yaw = 0,
  ) {
    add(
      21606 + c * u - s * v,
      y,
      -4239 + s * u + c * v,
      w,
      h,
      d,
      paint,
      angle + yaw,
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
        for (let j = -1; j <= 1; j++)
          part(
            u + j * 0.37,
            side * (v + 0.74),
            3.393,
            0.062,
            0.66,
            0.018,
            0x767879,
          );
      }
    }
  }
  for (let j = -10; j <= 10; j++)
    part(j * 11, 0, 3.38, 4.9, 0.18, 0.03, 0xe1c072);

  // The asphalt shader already draws patches with continuous aggregate.
  // Leave that surface exposed at the head of the parking bays. Follow
  // one 5.6 m paving course with a narrow, broken strip of sealant.
  for (const [u, length, width, paint] of [
    [-9.2, 5.6, 0.48, 0x555451],
    [-3.5, 5.8, 0.76, 0x5b5956],
    [1.2, 3.6, 0.32, 0x545250],
  ] as const)
    part(u, 44.8, 3.37, length, width, 0.04, paint);

  // Paired wheel wear on the service turns.
  for (const [u, v, sign] of [
    [-11, 16, 1],
    [-73, -16, -1],
  ] as const)
    for (const radius of [12.8, 14.6]) {
      const step = Math.PI / 24;
      for (let j = 0; j < 12; j++) {
        const t = (j + 0.5) * step;
        part(
          u + radius * Math.sin(t),
          v - sign * radius * Math.cos(t),
          3.37,
          radius * step - 0.04,
          0.54,
          0.042,
          j % 3 ? 0x53514e : 0x5b5956,
          0,
          sign * t,
        );
      }
    }

  // Illustrative storage along the service edge. Corrugations, door
  // bars and corner castings share the deck's local coordinates.
  const paints = [0x8b4d3d, 0x42626d, 0xb2b0a4, 0x516461, 0x955f40];
  for (const [u, v, level, paint] of [
    [31, -56, 0, 1],
    [45, -56, 0, 4],
    [59, -56, 0, 0],
    [45, -56, 1, 2],
    [59, -56, 1, 1],
    [31, -52, 0, 3],
    [45, -52, 0, 1],
    [82, -23, 0, 2],
    [96, -23, 0, 0],
    [96, -19, 0, 3],
    [-82, -63, 0, 0],
    [-68, -63, 0, 2],
    [-54, -63, 0, 3],
    [-68, -63, 1, 1],
    [-29, 61, 0, 4],
    [-15, 61, 0, 1],
    [-29, 57, 0, 2],
  ] as const) {
    const y = 4.66 + 2.6 * level;
    part(u, v, y, 12.2, 2.44, 2.6, paints[paint]!);
    if (!level) {
      part(u, v, 3.366, 13.26, 3.54, 0.018, 0x51504e);
      part(u, v, 3.375, 12.63, 2.96, 0.028, 0x383938);
    }
    for (const side of [-1, 1]) {
      part(u + 6.14, v + side * 0.54, y, 0.11, 0.085, 2.5, 0xaaa89d);
      for (let j = -4; j <= 4; j++)
        part(
          u + j * 1.29,
          v + side * 1.22,
          y,
          0.14,
          0.09,
          2.41,
          paints[paint]!,
        );
    }
  }
  // The 2025 AdaptSea report describes occasional overflow parking
  // and laydown at Pier 48. Leave the turning areas and spine clear.
  // Stacks sit on transverse timber sleepers above the weathered deck.
  const steel = [0x48565c, 0x755448, 0x675044, 0x5c696c];
  for (const [u, v, span, rows, yaw] of [
    [-82, 46, 23, 3, 0.04],
    [-60, 47, 17, 2, Math.PI / 2],
    [-79, 38, 14, 1, 0.04],
    [-28, -43, 21, 3, 0],
    [-50, -43, 16, 2, 0],
    [3, -54, 24, 1, Math.PI / 2],
    [58, -35, 19, 2, 0],
    [36, -35, 16, 1, 0],
  ] as const) {
    const cos = Math.cos(yaw),
      sin = Math.sin(yaw);
    const member = (
      x: number,
      z: number,
      y: number,
      w: number,
      d: number,
      h: number,
      paint: number,
    ) =>
      part(
        u + cos * x - sin * z,
        v + sin * x + cos * z,
        y,
        w,
        d,
        h,
        paint,
        0,
        yaw,
      );
    member(0, 0, 3.367, span + 0.63, 5.39, 0.021, 0x504e4a);
    member(0, 0, 3.377, span - 0.45, 4.47, 0.029, 0x393a39);
    for (const sign of [-1, 1])
      member(sign * span * 0.33, 0, 3.49, 0.49, 5.1, 0.28, 0x755d46);
    for (let row = 0; row < rows; row++) {
      // Stagger successive courses so that each pipe rests on two below.
      for (let j = 0; j < 5 - row; j++) {
        const y = 4.06 + row * 0.76;
        const z = (j + row * 0.5 - 2) * 0.88;
        const paint = steel[(j + 2 * row + rows) % steel.length]!;
        const length = span - 0.37 * ((row + j * 3) % 4);
        member(0, z, y, length, 0.86, 0.62, paint);
        member(0, z, y, length - 0.074, 0.59, 0.87, paint);
        member(length * 0.5 + 0.014, z, y, 0.046, 0.57, 0.57, 0x242829);
      }
    }
  }
  // Forklift aisles separate the storage banks. The low precast dividers
  // stop well short of the vehicle turns at either end.
  for (const [u, v, count] of [
    [-99, 13, 6],
    [-67, 13, 8],
    [-96, -13, 8],
    [-43, -13, 7],
    [20, -13, 9],
    [73, -13, 6],
    [-103, 53, 4],
  ] as const) {
    for (let i = 0; i < count; i++) {
      const x = u + 3.79 * i;
      part(x, v, 3.79, 3.65, 0.76, 0.87, i % 3 ? 0xaba99d : 0x91948d, 0.18);
      if (i === 0 || i === count - 1)
        part(x, v, 4.245, 2.87, 0.57, 0.072, 0xe4b747);
    }
  }
  // A striped buffer protects the pedestrian side of the parking area.
  for (let i = 0; i < 17; i++) {
    const u = 23 + 5.4 * i;
    add(
      21606 + c * u - s * 7.54,
      3.38,
      -4239 + s * u + c * 7.54,
      5.9,
      0.032,
      0.39,
      0xb5a571,
      angle + 0.76,
    );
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
