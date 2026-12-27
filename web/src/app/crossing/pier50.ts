import type { boxes } from "./boxes";
type Add = ReturnType<typeof boxes>["add"];

const concrete = 0xc0bcb2,
  frame = 0x475459,
  ivory = 0xe3ded3;

// Keep daylight under the pier and between the two sheltered queues.
export function passengerPier(add: Add) {
  add(21533.5, 2.92, -4382, 123, 0.75, 45, concrete);
  for (let i = 0; i <= 12; i++) {
    const x = 21473.5 + 10 * i;
    add(x, 2.33, -4382, 1.16, 0.52, 44, 0x77736b);
    for (const z of [-4402, -4391, -4378, -4362]) {
      add(x, 0.67, z, 1.26, 3.31, 1.26, 0x444541);
      add(x, 1.93, z, 2.24, 1.22, 2.3, 0x99958a);
    }
  }
  for (const side of [-1, 1]) {
    const z = -4384 + side * 5;
    add(21534, 8.98, z, 122, 0.46, 10, frame);
    for (const sign of [-1, 1]) {
      const edge = z + sign * 4.75;
      for (let i = 0; i <= 12; i++) {
        const x = 21474 + i * 10;
        add(x, 6.06, edge, 0.34, 5.55, 0.33, frame);
        if (i === 12) continue;
        add(x + 5, 8.62, edge, 9.75, 0.33, 0.3, frame);
        if (sign === side) {
          add(
            x + 5,
            7.54,
            edge,
            9.68,
            1.84,
            0.16,
            side < 0 ? 0xb18d5e : 0x73919a,
          );
          for (let j = 1; j < 5; j++)
            add(x + 2 * j, 7.54, edge, 0.12, 1.86, 0.23, frame);
          if (i === 3 || i === 10)
            add(x + 5, 4.99, edge, 9.68, 3.4, 0.19, ivory);
          else add(x + 5, 3.9, edge, 9.68, 1.21, 0.19, concrete);
        }
      }
    }
    for (let i = 0; i < 6; i++) {
      const x = 21480 + i * 20;
      add(x, 3.78, z, 5, 0.96, 0.78, 0x867054);
      add(x, 8.65, z, 7, 0.22, 0.43, ivory);
    }
  }
  for (const z of [-4404, -4359.8]) {
    for (let i = 0; i < 30; i++) {
      const x = 21474 + 4 * i;
      if (z === -4359.8 && x > 21511 && x < 21532) continue;
      add(x, 3.87, z, 0.1, 1.19, 0.1, frame);
      add(x + 2, 4.42, z, 4.08, 0.1, 0.1, frame);
    }
  }
}

// The mapped diagonal extends only to the head of the boarding float.
// Project the last span from that same endpoint to avoid a water gap.
export function boardingFloat(add: Add, x: number, z: number, a: number) {
  const endX = x + 39 * Math.cos(a),
    endZ = z + 39 * Math.sin(a);
  add(endX, 2.684, endZ, 11, 1.23, 11, concrete);
  add(endX - 6, 0.46, endZ + 4.7, 44, 1.81, 9, 0x393936);
  add(endX - 6, 1.46, endZ + 4.7, 44, 0.19, 9.1, 0xa9a79e);
  for (const sign of [-1, 1]) {
    for (let i = 0; i < 10; i++) {
      const height = 3.31 - (i + 1) * 0.1755;
      add(
        endX + sign * (5.68 + i * 0.36),
        height - 0.14,
        endZ + 3,
        0.37,
        0.28,
        4,
        concrete,
      );
    }
    for (const u of [-4, 4])
      add(endX + u, 1, endZ + sign * 4, 1, 3.8, 1, frame);
  }
  for (const u of [-27, -16, -5, 6, 15]) {
    add(endX + u, 1.65, endZ + 8.87, 0.66, 5.22, 0.72, 0x383731);
    add(endX + u, 4.36, endZ + 8.87, 0.69, 0.21, 0.76, ivory);
  }
}
