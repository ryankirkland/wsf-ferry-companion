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
    // Project the two outer pile caps beyond the bearer. Leave
    // daylight through each span below the concrete fascia.
    for (const edge of [-1, 1]) {
      const outer = -4382 + edge * 21.8;
      add(x, 2.12, outer, 2.64, 1.17, 1.67, 0xb4afa2);
      add(x, 0.21, outer - edge * 0.49, 1.52, 2.92, 1.18, 0x757572);
      if (i < 12) {
        // Inclined steel struts run from the inboard faces of the
        // outer piles to the longitudinal bearer under the slab.
        const line = outer - edge * 0.76;
        add(x + 5, 2.37, line, 10, 0.35, 0.38, 0x827e74);
        for (const s of [-1, 1]) {
          add(
            x + 5 + s * 3.13,
            1.36,
            line,
            Math.hypot(2.57, 1.99),
            0.23,
            0.26,
            0x989993,
            0,
            -6,
            -s * Math.atan2(1.99, 2.57),
          );
          add(x + 5 + s * 4.32, 0.43, line, 0.32, 0.53, 0.43, 0x565753);
        }
        add(x + 5, 2.61, outer + edge * 0.66, 9.97, 0.25, 0.26, 0x544e42);
        add(x + 5, 3.14, outer + edge * 0.71, 9.97, 0.081, 0.11, ivory);
      }
    }
    for (const z of [-4402, -4391, -4378, -4362]) {
      if (i === 0) {
        for (const sign of [-1, 1]) {
          if ((z === -4402 && sign < 0) || (z === -4362 && sign > 0)) continue;
          add(
            x,
            1.33,
            z + sign * 1.78,
            0.32,
            0.29,
            Math.hypot(2.47, 1.85),
            0xb6b9b1,
            0,
            -5,
            sign * Math.atan2(1.85, 2.47),
          );
        }
      }
      add(x, 0.67, z, 1.26, 3.31, 1.26, 0x444541);
      add(x, 1.93, z, 2.24, 1.22, 2.3, 0x99958a);
    }
  }
  for (const side of [-1, 1]) {
    const z = -4384 + side * 5;
    // Lower link between the two waiting sheds, with exposed end beams.
    for (const [x, length, rise] of [
      [21503.5, 61, 0.63],
      [21538, 8, 0],
      [21568.5, 53, 0.34],
    ] as const) {
      add(x, 8.98 + rise, z, length, 0.46, 10, frame);
      add(x, 8.93 + rise, z + side * 4.94, length, 0.15, 0.23, 0x9fadae);
      // Mount each strip light directly under its own roof panel.
      for (let lamp = 21480; lamp < 21595; lamp += 20) {
        if (Math.abs(lamp - x) < length * 0.5)
          add(lamp, 8.65 + rise, z, 7, 0.22, 0.43, ivory);
      }
      if (rise > 0) {
        for (const edge of [-1, 1]) {
          add(x, 8.75 + rise * 0.5, z + edge * 4.75, length, rise, 0.32, frame);
          add(
            x + edge * (length * 0.5 - 0.21),
            8.75 + rise * 0.5,
            z,
            0.42,
            rise,
            9.6,
            frame,
          );
        }
      }
    }
    // The monitor and outer gutters cast a thin line above the
    // clerestories. Separate standing seams catch the low sun.
    for (const [x, length, top] of [
      [21503.5, 61, 9.84],
      [21538, 8, 9.21],
      [21568.5, 53, 9.55],
    ] as const) {
      add(x, top, z + side * 4.91, length, 0.22, 0.23, 0x929793);
      for (let j = 1; j < length; j += 2)
        add(x - length / 2 + j, top + 0.032, z, 0.086, 0.088, 9.82, 0x637174);
    }
    // West-facing bays catch the light when approached from the water.
    add(21474, 3.94, z, 0.25, 1.29, 9.6, ivory);
    add(
      21474,
      7.58,
      z,
      0.2,
      1.89,
      9.56,
      side === -1 ? 0xd7ab68 : 0x788f99,
      0,
      6,
    );
    // The service enclosure backs onto the screened end. Above
    // the open queue the raised sash admits a clear view through.
    if (side < 0) {
      add(21474, 5.61, z + 2.98, 0.26, 1.97, 3.42, ivory);
      add(21473.83, 5.93, z + 2.94, 0.096, 0.45, 1.42, frame);
    } else {
      add(21474, 6.22, z, 0.19, 0.73, 9.52, 0x81929d, 0, 6);
      add(21474, 5.83, z, 0.33, 0.11, 9.57, frame);
    }
    for (const h of [4.63, 6.62, 8.66])
      add(21474, h, z, 0.43, 0.2, 9.72, frame);
    for (let j = -2; j <= 2; j++)
      add(21474, 6.58, z + 1.58 * j, 0.32, 4.12, 0.15, frame);
    for (const sign of [-1, 1]) {
      const edge = z + sign * 4.75;
      for (let i = 0; i <= 12; i++) {
        const x = 21474 + i * 10;
        add(x, 6.06, edge, 0.34, 5.55, 0.33, frame);
        if (i === 12) continue;
        add(x + 5, 8.62, edge, 9.75, 0.33, 0.3, frame);
        if (sign === side) {
          // A lower open connector separates the warm screened
          // waiting area from the glazed, operable eastern bays.
          const screened = i < 6;
          const enclosed = i === 4 || i === 5 || i === 11;
          const out = edge + side * 0.12;
          if (screened || enclosed) {
            add(
              x + 5,
              7.54,
              edge,
              9.68,
              1.84,
              0.16,
              screened ? 0xe1ac58 : 0x82949c,
              0,
              6,
            );
            add(x + 5, 6.62, edge, 9.73, 0.16, 0.26, frame);
            for (let j = 1; j < 5; j++)
              add(x + 2 * j, 7.54, edge, 0.115, 1.86, 0.26, frame);
          } else if (i !== 6) {
            // Raised sash and pull bar. The view through the open
            // lower bays reveals the queue and the far columns.
            add(x + 5, 8.03, edge, 9.68, 0.84, 0.13, 0x90a4ab, 0, 6);
            add(x + 5, 7.56, edge, 9.72, 0.15, 0.24, frame);
            for (let j = 1; j < 5; j++)
              add(x + 2 * j, 8.02, edge, 0.095, 0.94, 0.2, frame);
            for (const u of [3.3, 6.6])
              add(x + u, 6.02, edge, 0.114, 3.2, 0.16, frame);
          }
          if (screened || enclosed) {
            // Set glazing stops and vents behind the outer frame.
            for (let bay = 0; bay < 5; bay++) {
              const center = x + 1 + 2 * bay;
              add(center, 8.35, out, 1.88, 0.11, 0.12, 0x657072);
              if ((i + bay) % 4 === 0)
                add(center, 8.14, out, 1.75, 0.29, 0.09, 0x586268);
            }
          }
          if (enclosed) {
            add(x + 5, 4.99, edge, 9.68, 3.4, 0.19, ivory);
            for (let j = 1; j < 10; j++)
              add(x + j, 4.98, out, 0.035, 3.29, 0.052, 0xa5a396);
            add(x + 2.36, 5.77, out + side * 0.05, 2.75, 0.74, 0.13, 0x313b42);
            add(x + 2.36, 5.77, out + side * 0.12, 2.37, 0.19, 0.03, 0xa7b9ad);
          } else if (i !== 6) {
            add(x + 5, 3.9, edge, 9.68, 1.21, 0.19, concrete);
            add(x + 5, 4.53, edge, 9.68, 0.09, 0.31, ivory);
          }
          if (i === 2 || i === 8) {
            add(x + 5, 4.29, edge - side * 1.62, 0.93, 2.01, 0.57, 0x464f52);
            add(x + 5, 4.71, edge - side * 1.33, 0.72, 0.66, 0.057, 0x789eac);
            add(x + 5, 4.17, edge - side * 1.29, 0.68, 0.082, 0.18, 0xc3c4bc);
          }
        }
      }
    }
    for (let i = 0; i < 6; i++) {
      const x = 21480 + i * 20;
      // Slatted seat backs and pairs of steel legs leave a shadow
      // gap underneath. Keep the middle of the connector unobstructed.
      for (const end of [-1, 1]) {
        add(x + end * 1.94, 3.53, z, 0.13, 0.49, 0.66, frame);
        add(x + end * 1.94, 3.99, z + side * 0.33, 0.11, 0.65, 0.095, frame);
      }
      add(x, 3.76, z, 5, 0.116, 0.78, 0x867054);
      for (let k = 0; k < 4; k++)
        add(x, 3.91 + 0.126 * k, z + side * 0.33, 5, 0.102, 0.066, 0xa3855f);
      if (i === 0 || i === 2 || i === 5) {
        const u = x + 5.6;
        add(u, 3.96, z, 0.18, 1.39, 0.19, frame);
        add(u, 5.32, z, 0.28, 1.63, 2.47, 0x344247);
        add(u - 0.15, 5.31, z, 0.04, 1.34, 2.18, 0xb7b7a8, 0, 9);
        add(u - 0.18, 5.73, z, 0.03, 0.34, 2.18, 0x2d5e69);
      }
    }
  }
  for (const z of [-4404, -4359.8]) {
    for (let i = 0; i <= 30; i++) {
      const x = 21474 + 4 * i;
      // Keep a post at each end of the gangway opening.
      if (z === -4359.8 && x > 21514 && x < 21534) continue;
      add(x, 3.87, z, 0.1, 1.19, 0.1, frame);
      add(x, 3.345, z, 0.23, 0.107, 0.24, 0x656464);
      if (i === 30 || (z === -4359.8 && x === 21514)) continue;
      add(x + 2, 4.42, z, 4.08, 0.1, 0.1, frame);
      for (const h of [3.54, 3.89, 4.17])
        add(x + 2, h, z, 4.04, 0.031, 0.031, 0x898985);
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
  // Shore power cabinets and guard rails leave both stair exits open.
  for (const u of [-25, 13]) {
    add(endX + u, 2.16, endZ + 2, 1.16, 1.23, 0.84, ivory);
    add(endX + u, 2.81, endZ + 2, 1.27, 0.13, 0.96, frame);
  }
  for (const u of [-27, -22, -17, -12, -7, -2, 3, 8, 13, 15]) {
    add(endX + u, 2.09, endZ + 0.37, 0.1, 1.11, 0.12, frame);
  }
  for (const h of [2.09, 2.63])
    add(endX - 6, h, endZ + 0.37, 42, 0.09, 0.11, frame);
  for (const u of [-27, -16, -5, 6, 15]) {
    add(endX + u, 1.65, endZ + 8.87, 0.66, 5.22, 0.72, 0x383731);
    add(endX + u, 4.36, endZ + 8.87, 0.69, 0.21, 0.76, ivory);
  }
}
