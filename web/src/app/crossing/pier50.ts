export { boardingFloat } from "./pier50Float";
import { pierAccess, shoreAccess } from "./pier50Access";
import type { boxes } from "./boxes";
type Add = ReturnType<typeof boxes>["add"];

const concrete = 0xc0bcb2,
  frame = 0x475459,
  ivory = 0xe3ded3;

// Salt-darkened splash line. The exposed faces dry at different heights,
// leaving shorter patches of green growth on the side facing the slip.
function tideMark(
  add: Add,
  x: number,
  z: number,
  width: number,
  depth: number,
) {
  const level = 0.88 + 0.19 * Math.cos(x * 2.7 + z);
  add(
    x,
    level / 2 - 0.1,
    z,
    width + 0.064,
    level + 0.2,
    depth + 0.067,
    0x433f35,
  );
  const growth = 0.41 + 0.11 * Math.sin(z * 4.1 - x);
  add(
    x,
    growth / 2 - 0.09,
    z,
    width + 0.103,
    growth + 0.18,
    depth + 0.106,
    0x303c32,
  );
  const patch = growth + 0.17;
  add(
    x - width / 2 - 0.042,
    patch / 2 - 0.04,
    z + depth * 0.17,
    0.068,
    patch + 0.08,
    depth * 0.51,
    0x394536,
  );
}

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
      if (i === 0 || edge > 0)
        tideMark(add, x, outer - edge * 0.49, 1.52, 1.18);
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
      if (i === 0) tideMark(add, x, z, 1.26, 1.26);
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
    // The shallow gable, timber soffits and exposed steel match the
    // passenger shelter in Kitsap Transit's July 2019 opening photos.
    const pitch = 0.126;
    const slope = -side * Math.atan(pitch);
    const span = 10 * Math.hypot(1, pitch);
    for (const [x, length, top] of [
      [21503.5, 61, 9.84],
      [21538, 8, 9.21],
      [21568.5, 53, 9.55],
    ] as const) {
      const y = top + 0.08 + 5 * pitch;
      // The roof finish in city.ts shades the sheets between these folds.
      add(x, y, z, length, 0.18, span, 0x5c646a, 0, -5, slope);
      const count = Math.round(length / 2.5);
      for (let j = 1; j < count; j++) {
        const seam = x - length / 2 + (j * length) / count;
        add(seam, y + 0.126, z, 0.088, 0.108, span, 0x778489, 0, -5, slope);
      }
      add(x, top - 0.47, z, length, 0.045, 9.37, 0x9b6f44);
      // Dark open gutter, turned outer lip and exposed fascia.
      const drip = z + side * 5;
      add(x, top - 0.085, drip, length, 0.42, 0.18, 0x384345);
      add(x, top - 0.12, drip + side * 0.24, length, 0.13, 0.38, 0x283437);
      add(x, top + 0.01, drip + side * 0.44, length, 0.35, 0.095, 0x536267);
      add(x, top + 0.185, drip + side * 0.44, length, 0.064, 0.135, 0x89959a);
      // Raised vent curb with folded flashing and overlapping end joints.
      if (side > 0) {
        add(x, top + 1.505, -4384, length, 0.34, 0.89, 0x2e3e44);
        for (let joint = 3.6; joint < length - 0.4; joint += 6)
          add(
            x - length / 2 + joint,
            top + 1.698,
            -4384,
            0.145,
            0.203,
            1.26,
            0x879195,
          );
      }
      add(
        x,
        top + 1.683,
        -4384 + side * 0.31,
        length,
        0.121,
        0.63,
        side > 0 ? 0x6f7f85 : 0x819096,
        0,
        -5,
        -side * 0.19,
      );
      for (const end of [-1, 1]) {
        const u = x + end * (length / 2 - 0.15);
        const inner = u > 21533 && u < 21543;
        // Overlapping galvanized flashing at the two steps in the
        // roof. Bridge the vertical gap below the higher sheet lip.
        add(
          u,
          y - 0.03,
          z,
          inner ? 0.19 : 0.34,
          0.29,
          span,
          inner ? 0x77848a : frame,
          0,
          -5,
          slope,
        );
        if (inner && length !== 8) {
          const drop = top - 9.21;
          add(
            u + end * 0.135,
            y - drop / 2,
            z,
            0.095,
            drop,
            span,
            0x777f80,
            0,
            -5,
            slope,
          );
        }
        for (const offset of [1, 3, 5, 7]) {
          const height = pitch * (10 - offset);
          add(
            u,
            top + height / 2,
            -4384 + side * offset,
            0.14,
            height,
            0.13,
            frame,
          );
        }
      }
    }
    // West-facing bays catch the light when approached from the water.
    add(21474, 3.94, z, 0.25, 1.29, 9.6, 0x888984);
    add(21473.86, 3.47, z, 0.055, 0.35, 9.56, 0x535f61);
    const westGlass =
      side < 0
        ? [0x686d69, 0xb49b72, 0x9b865e, 0x657782, 0x706750, 0xa48d69]
        : [0x64808b, 0x516c79, 0x758b93, 0x90a2a8, 0x778e95, 0x537480];
    for (const [j, tint] of westGlass.entries())
      add(21474, 7.58, z + (j - 2.5) * 1.58, 0.2, 1.89, 1.58, tint, 0, 6);
    // The service enclosure backs onto the screened end. Above
    // the open queue the raised sash admits a clear view through.
    if (side < 0) {
      add(21474, 5.61, z + 2.98, 0.26, 1.97, 3.42, 0x8b8e88);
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
            // Timber-backed clerestory gives way to cool sky reflection
            // over the entrance. Keep the variation fixed per pane.
            const panes =
              screened && !(side > 0 && i >= 4)
                ? [0x88745a, 0x657685, 0xb99c6c, 0x5b615f, 0xad8b5a]
                : [0x718994, 0x59747e, 0x7c939d, 0x4b6876, 0x869a9d];
            for (let j = 0; j < 5; j++)
              add(
                x + 1 + 2 * j + (j === 0 ? 0.08 : j === 4 ? -0.08 : 0),
                7.54,
                edge,
                j === 0 || j === 4 ? 1.84 : 2,
                1.84,
                0.16,
                panes[(j + i * 2) % 5]!,
                0,
                6,
              );
            if (screened) {
              // Dark returns at the inner face of the clerestory.
              const jamb = x + (i % 2 ? 2 : 8);
              add(jamb, 7.54, edge, 0.29, 1.84, 0.19, 0x303e44);
            }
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
          if (side > 0 && i === 4) {
            boardingDoors(add, x + 5, edge);
          } else if (enclosed && !(side > 0 && i === 5)) {
            add(x + 5, 4.99, edge, 9.68, 3.4, 0.19, 0x90928b);
            for (let j = 1; j < 10; j++)
              add(x + j, 4.98, out, 0.035, 3.29, 0.052, 0xa5a396);
            add(x + 2.36, 5.77, out + side * 0.05, 2.75, 0.74, 0.13, 0x313b42);
            add(x + 2.36, 5.77, out + side * 0.12, 2.37, 0.19, 0.03, 0xa7b9ad);
          } else if (side > 0 && (i === 3 || i === 5)) {
            // Open the lower sash beside the doors for sightlines
            // across the timber seats and riders waiting inside.
            add(x + 5, 3.53, edge, 9.68, 0.47, 0.19, concrete);
            add(x + 5, 4.21, edge, 9.68, 0.095, 0.18, frame);
            for (const u of [2, 5, 8])
              add(x + u, 5.18, edge, 0.1, 2.88, 0.18, frame);
          } else if (i !== 6) {
            // The pale strip is the solid knee wall below the open
            // sash. Recess it below the sill and shade its plinth.
            add(
              x + 5,
              3.9,
              edge - side * 0.06,
              9.68,
              1.21,
              0.19,
              i % 3 === 1 ? 0x838682 : 0x91918b,
            );
            add(x + 5, 3.49, edge + side * 0.04, 9.68, 0.39, 0.055, 0x515b5c);
            add(x + 5, 4.53, edge, 9.68, 0.09, 0.31, 0x9b9c94);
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
  // Pile-shaped queue stanchions and blue mooring rope, set inside
  // the southern shelter so the apron and the cross aisle remain open.
  for (const z of [-4381.3, -4376.7]) {
    for (let i = 0; i <= 10; i++) {
      const x = 21476 + i * 3;
      add(x, 3.82, z, 0.17, 1.06, 0.17, 0x665447);
      add(x, 3.34, z, 0.35, 0.09, 0.35, frame);
      add(x, 4.28, z, 0.2, 0.11, 0.2, ivory);
      if (i === 10) continue;
      for (const sign of [-1, 1])
        add(
          x + 1.5 + sign * 0.75,
          4.03,
          z,
          1.54,
          0.058,
          0.058,
          0x16669a,
          0,
          -6,
          sign * 0.141,
        );
    }
  }
  apron(add);
  pierAccess(add);
  shoreAccess(add);
  // Continue the edge guard around the exposed west end of the apron.
  for (let i = 0; i <= 13; i++) {
    const z = -4403.35 + i * 3.3;
    add(21472.4, 3.86, z, 0.1, 1.21, 0.1, frame);
    add(21472.4, 3.337, z, 0.26, 0.094, 0.26, 0x6d6a65);
  }
  for (const h of [3.54, 3.89, 4.17, 4.42]) {
    const size = h === 4.42 ? 0.1 : 0.036;
    add(21472.4, h, -4381.9, size, size, 42.9, frame);
    for (const side of [-1, 1])
      add(
        21473.2,
        h,
        -4381.9 + side * 21.775,
        Math.hypot(1.6, 0.65),
        size,
        size,
        frame,
        side * Math.atan2(0.65, 1.6),
      );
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

// A recessed pair of sliding leaves opens to the apron. The upper
// glazing and side lights stay fixed. Keep the center clear for riders.
function boardingDoors(add: Add, x: number, z: number) {
  const inset = z - 1.1;
  for (const side of [-1, 1]) {
    const jamb = x + side * 3.26;
    add(jamb, 4.96, z - 0.55, 0.18, 3.33, 1.23, frame);
    add(x + side * 4.08, 4.98, z, 1.55, 3.34, 0.18, 0x557483, 0, 6);
    add(x + side * 4.08, 3.53, z, 1.55, 0.47, 0.25, frame);
    add(x + side * 2.43, 4.56, inset, 1.58, 2.52, 0.12, 0x425960, 0, 6);
    const door = x + side * 1.98;
    add(door, 4.56, inset + 0.17, 1.83, 2.51, 0.1, 0x60818f, 0, 6);
    for (const edge of [-1, 1])
      add(door + edge * 0.9, 4.56, inset + 0.17, 0.094, 2.52, 0.17, frame);
    for (const y of [3.42, 4.37, 5.76])
      add(door, y, inset + 0.17, 1.83, 0.127, 0.15, y === 4.37 ? ivory : frame);
  }
  add(x, 5.88, inset, 6.52, 0.23, 0.58, frame);
  add(x, 6.23, inset, 6.52, 0.52, 0.19, 0x4e6670, 0, 6);
  // Steel outriggers rise to the edge of the glazed canopy.
  add(x, 6.51, z + 1.14, 10.32, 0.18, 4.67, 0x537681, 0, 6);
  add(x, 6.44, z + 3.46, 10.42, 0.31, 0.18, frame);
  add(x, 6.16, z + 3.44, 6.51, 0.66, 0.19, 0x145476);
  add(x, 5.85, z + 3.46, 6.53, 0.094, 0.21, 0xe2b568);
  for (let i = -3; i <= 3; i++)
    add(x + i * 1.69, 6.48, z + 1.14, 0.11, 0.22, 4.7, frame);
  for (const side of [-1, 1]) {
    add(
      x + side * 4.98,
      7.35,
      z + 1.68,
      0.096,
      0.096,
      Math.hypot(1.7, 3.37),
      frame,
      0,
      -5,
      -Math.atan2(1.7, 3.37),
    );
    add(x + side * 2.62, 6.33, z + 1.18, 3.32, 0.07, 0.21, ivory);
  }
}

// Outside the shelter the queue turns toward the reader at the landing.
// Leave a clear cross aisle between the rail ends and the gate.
function apron(add: Add) {
  for (const z of [-4367.24, -4363.96]) {
    for (let i = 0; i < 10; i++) {
      const x = 21500 + 2.7 * i;
      add(x, 3.82, z, 0.093, 1.08, 0.093, frame);
      add(x, 3.34, z, 0.27, 0.083, 0.27, frame);
      if (i === 9 || i === 3) continue;
      add(x + 1.35, 4.34, z, 2.77, 0.1, 0.1, 0xbcc4c4);
      add(x + 1.35, 4.05, z, 2.7, 0.14, 0.053, 0x245577);
    }
  }
  for (const x of [21480, 21498, 21539, 21567, 21587]) {
    const z = -4361.53;
    add(x, 6.02, z, 0.145, 5.48, 0.145, frame);
    add(x, 3.76, z, 0.32, 0.96, 0.32, frame);
    add(x, 8.78, z - 0.54, 0.43, 0.16, 1.35, frame);
    add(x, 8.67, z - 0.93, 0.39, 0.084, 0.56, ivory);
    add(x + 1.04, 3.84, z, 0.71, 1.09, 0.72, 0x374348);
    add(x + 1.04, 4.36, z, 0.8, 0.11, 0.81, 0x829297);
    add(x + 1.04, 4.42, z, 0.48, 0.02, 0.39, 0x1a2124);
    for (const side of [-1, 1]) {
      const seat = x + side * 4.8;
      for (const end of [-1, 1]) {
        add(seat + end * 1.42, 3.55, z, 0.16, 0.52, 0.73, frame);
        add(seat + end * 1.42, 4, z + 0.33, 0.13, 0.66, 0.12, frame);
      }
      // Daylight between timber planks separates the seat from the
      // galvanized feet in the same depth pass as the adjacent lamps.
      for (const slat of [-1, 0, 1])
        add(
          seat,
          3.78,
          z + slat * 0.28,
          3.8,
          0.12,
          0.207,
          slat === 1 ? 0x80604a : 0x89654c,
        );
      for (let i = 0; i < 3; i++)
        add(seat, 3.97 + i * 0.14, z + 0.33, 3.8, 0.085, 0.083, 0xaf875e);
    }
  }
  // A contrasting guidance strip leads from the street past the
  // assistance point to the boarding reader and the open cross aisle.
  add(21571.7, 3.308, -4369.72, 89.4, 0.027, 0.36, 0xc2a363);
  add(21527, 3.308, -4366.55, 0.36, 0.027, 5.97, 0xc2a363);
  for (const x of [21527, 21539, 21592])
    add(x, 3.326, -4369.72, 0.78, 0.04, 0.77, 0xe8c372);
  add(21587, 4.07, -4373.46, 1.17, 1.57, 0.62, frame);
  add(21587, 4.54, -4373.12, 0.78, 0.37, 0.09, 0x4d8392);
  add(21587, 4.15, -4373.04, 1.29, 0.11, 0.51, 0xa6a9a2);
  add(21587, 5.71, -4373.49, 0.12, 1.77, 0.11, frame);
  add(21587, 6.21, -4373.44, 1.66, 0.72, 0.15, 0x184274);
  // Walkway beside the end of Alaskan Way. Tie the pavement into
  // the shed entrance and face the exposed fill with a retaining wall.
  add(21606.5, 2.94, -4369.75, 23, 0.71, 20.5, 0xa29e94);
  add(21606.5, 1.36, -4359.74, 23, 3.78, 0.69, 0x76746e);
  for (let i = 0; i < 6; i++) {
    const x = 21595.7 + i * 4.3;
    add(x, 3.316, -4370, 0.065, 0.044, 19.8, 0x77756f);
    add(x, 1.44, -4359.45, 0.86, 3.89, 0.68, 0x87847c);
    add(x, 3.93, -4360.1, 0.12, 1.29, 0.12, frame);
  }
  for (const y of [3.76, 4.12, 4.52])
    add(21606.45, y, -4360.1, 21.6, 0.09, 0.09, frame);
  // Low interlocking armor stones protect the foot of the seawall.
  const stone = [0x706e66, 0x817d76, 0x626463, 0x8e887e, 0x575959];
  for (let i = 0; i < 51; i++) {
    const x = 21596 + i * 1.32;
    const drift = Math.sin(i * 13.6);
    for (let row = 0; row < 3; row++) {
      const z = -4358.52 + row * 1.26 + drift * 0.52;
      add(
        x + row * 0.51,
        0.86 - row * 0.56,
        z,
        2.28 + 0.42 * drift,
        2.54 + 0.76 * Math.cos(i * 3.2 + row),
        2.4,
        stone[(i * 3 + row) % stone.length]!,
        i * 2.37 + row,
        0,
        0.49 + 0.23 * drift,
      );
    }
  }

  // Wayfinding above the landward entrance. Set the glyphs separately
  // on each face so the street and berth both read PIER 50 left to right.
  const sign = -4369.72;
  for (const side of [-1, 1]) {
    add(21599, 5.87, sign + side * 3.41, 0.27, 5.18, 0.27, frame);
    add(21599, 3.62, sign + side * 3.41, 0.44, 0.67, 0.44, frame);
  }
  add(21599, 7.64, sign, 0.39, 2.44, 7.31, 0x143f57);
  add(21599, 6.44, sign, 0.43, 0.13, 7.34, 0xd2ac5b);
  add(21599, 8.91, sign, 0.6, 0.13, 7.49, frame);
  for (const face of [-1, 1]) {
    const stroke = (z: number, y: number, w: number, h: number) =>
      add(
        21599 + face * 0.218,
        7.7 + y,
        sign - face * z,
        0.064,
        h,
        w,
        0xf7f5e8,
      );
    for (const z of [-3.22, -1.79, -0.86]) {
      stroke(z, 0, 0.17, 1.13);
      for (const y of [0, 0.48]) stroke(z + 0.35, y, 0.54, 0.17);
      if (z === -1.79) stroke(z + 0.35, -0.48, 0.54, 0.17);
      else stroke(z + 0.55, 0.24, 0.16, 0.34);
    }
    stroke(-2.22, 0, 0.17, 1.13);
    for (let k = 0; k < 3; k++)
      stroke(-0.57 + k * 0.13, -0.14 - k * 0.17, 0.21, 0.2);
    for (const y of [-0.77, 0, 0.77]) stroke(1.03, y, 1.08, 0.31);
    for (const side of [-1, 1]) {
      stroke(1.03 + side * 0.39, -side * 0.385, 0.3, 0.49);
      stroke(2.61 + side * 0.41, 0, 0.31, 1.75);
      stroke(2.61, side * 0.77, 0.54, 0.31);
    }
  }
}
