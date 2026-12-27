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
