import type { boxes } from "./boxes";

type Add = ReturnType<typeof boxes>["add"];
const iron = 0x3d4c50,
  concrete = 0xb5b6af,
  zinc = 0x94a1a4,
  glass = 0x587882;

// WSDOT Terminal Design Manual, Appendix R, Seattle site plan. The
// passenger-only building connects to the south end of the upper hall.
// Fit the short span to the modeled hall and keep the vehicle lanes clear.
export function pierAccess(add: Add) {
  const upper = 9.81,
    deck = 3.295,
    west = 21522,
    east = 21526.5,
    center = (west + east) / 2;
  add(center, upper - 0.33, -4403.6, 4.5, 0.66, 16.84, concrete);
  // The existing upper concourse slab extends beyond its south doors.
  // Wrap the guard around that lip, keeping the door threshold open.
  for (const x of [east, west]) {
    const depth = x === east ? 4.18 : 3.56;
    for (const h of [10.07, 10.46, 11.04])
      add(x, h, -4412 - depth / 2, 0.1, 0.1, depth, zinc);
    add(x, 10.42, -4412 - depth, 0.11, 1.32, 0.11, iron);
  }
  for (const h of [10.07, 10.46, 11.04])
    add(21525.25, h, -4416.18, 2.5, 0.1, 0.1, zinc);
  for (const x of [west, east]) {
    // Bearings under the landing, outside the line of the stair.
    for (const z of [-4402.45, -4395.56]) {
      add(x, 6.25, z, 0.41, 5.93, 0.41, iron);
      add(x, 3.53, z, 0.72, 0.48, 0.72, concrete);
      add(x, 8.98, z, 0.63, 0.51, 0.72, zinc);
    }
    add(x, 9.44, -4406.7, 0.36, 0.91, 10.69, iron);
    // Lift doors open onto the west side of the landing. Leave the
    // eastern parapet open at the stair head.
    const end = x === west ? -4402.3 : -4399.53;
    const length = end + 4412;
    for (const h of [10.07, 10.46, 11.04])
      add(x, h, -4412 + length / 2, 0.1, 0.1, length, zinc);
    for (let i = 0; i <= 5; i++)
      add(x, 10.42, -4412 + (length * i) / 5, 0.11, 1.32, 0.11, iron);
  }
  for (const y of [10.07, 10.46, 11.04])
    add(center, y, -4395.36, 4.5, 0.1, 0.11, zinc);
  for (const x of [west, center, east])
    add(x, 10.42, -4395.36, 0.11, 1.32, 0.11, iron);

  // Glazed elevator shaft with a recessed door at each landing.
  // Set the reflective panes back behind the guides and landing beams.
  add(21519.93, 6.47, -4398.98, 3.94, 6.37, 6.44, 0x405e68, 0, 6);
  add(21519.93, 11.94, -4398.98, 3.94, 4.57, 6.44, glass, 0, 6);
  const frame = 0x24353d;
  add(21519.8, upper - 0.45, -4398.85, 4.36, 0.42, 6.83, frame);
  for (const side of [-1, 1]) {
    add(
      21517.84,
      6.43,
      -4398.85 + side * 1.68,
      0.15,
      0.2,
      Math.hypot(5.72, 3.1),
      frame,
      0,
      -5,
      side * Math.atan2(5.72, 3.1),
    );
    add(21519.8 + side * 1.28, 8.76, -4395.65, 0.18, 10.93, 0.16, frame);
  }
  for (const h of [upper + 0.13, upper + 2.51])
    add(21519.8, h, -4395.65, 2.65, 0.16, 0.18, frame);
  for (const x of [21517.7, 21521.92])
    for (const z of [-4402.21, -4398.85, -4395.49])
      add(x, 8.76, z, 0.19, 10.95, 0.21, iron);
  for (const y of [3.57, 6.15, 7.79, 9.66, 12.59, 14.13])
    add(21519.8, y, -4398.85, 4.53, 0.22, 6.99, iron);
  add(21519.8, 14.43, -4398.85, 4.98, 0.41, 7.47, zinc);
  add(21519.8, 14.73, -4398.85, 3.51, 0.23, 5.86, 0x62696a);
  for (const x of [21518.64, 21520.87])
    add(x, 8.76, -4395.45, 0.083, 10.93, 0.12, iron);
  for (const z of [-4400.52, -4397.13])
    add(21517.64, 8.76, z, 0.13, 10.93, 0.097, iron);
  for (const h of [deck, upper]) {
    add(21522, h + 1.26, -4397.29, 0.15, 2.52, 2.68, iron);
    for (const side of [-1, 1])
      add(21522.09, h + 1.14, -4397.29 + side * 0.52, 0.07, 2.27, 1, zinc);
  }
  // Two straight flights with a level break. Compute both the handrail
  // and the stringer from the tread run to keep the ends on the posts.
  const count = 19,
    run = 6.08,
    rise = (upper - deck) / 2,
    landing = 2.1,
    mid = upper - rise,
    z = -4397.69;
  add(east + run + landing / 2, mid - 0.19, z, landing, 0.38, 3.45, concrete);
  for (const side of [-1, 1]) {
    const edge = z + side * 1.64;
    add(
      east + run + landing / 2,
      (mid + deck) / 2,
      edge,
      0.26,
      rise,
      0.26,
      iron,
    );
    add(east + run + landing / 2, mid + 1.04, edge, landing, 0.089, 0.09, zinc);
  }
  for (const flight of [0, 1]) {
    const x = east + flight * (run + landing),
      h = upper - flight * rise;
    for (let i = 0; i < count; i++)
      add(
        x + ((i + 0.5) * run) / count,
        h - (i * rise) / count - 0.105,
        z,
        run / count,
        0.21,
        3.34,
        concrete,
      );
    for (const side of [-1, 1]) {
      const edge = z + side * 1.64;
      for (let i = 0; i <= 4; i++)
        add(
          x + (run * i) / 4,
          h - (rise * i) / 4 + 0.49,
          edge,
          0.091,
          1.16,
          0.096,
          iron,
        );
      for (const offset of [-0.13, 1.04])
        add(
          x + run / 2,
          h - rise / 2 + offset,
          edge,
          Math.hypot(run, rise),
          offset < 0 ? 0.37 : 0.084,
          0.13,
          offset < 0 ? iron : zinc,
          0,
          -6,
          -Math.atan2(rise, run),
        );
    }
  }
}

// Meet the south parcel plinth in dockFrontage and the existing zebra
// crossing at z = -4399 in alaskanWay. The pier datum is lower than the
// street. All exposed surfaces and the handrail share this grade.
export function shoreAccess(add: Add) {
  slipBank(add);
  const start = 21618,
    stop = 21628,
    end = 21670.5;
  const deck = 3.295,
    street = 3.735,
    rise = street - deck;
  const slope = Math.atan2(rise, stop - start);
  const length = Math.hypot(stop - start, rise);
  const curb = -4359.74;
  const grade = (x: number) =>
    deck + rise * Math.min(1, Math.max(0, (x - start) / (stop - start)));
  // The inclined cap bears on a solid wall that continues below the water.
  add((start + end) / 2, 1.17, -4366.25, end - start, 3.88, 13.5, 0x827f77);
  add(
    (start + stop) / 2 + 0.17 * Math.sin(slope),
    deck + rise / 2 - 0.17 * Math.cos(slope),
    -4366.25,
    length,
    0.34,
    13.5,
    0xaba799,
    0,
    -6,
    slope,
  );
  add(
    (stop + end) / 2,
    street - 0.4,
    -4366.25,
    end - stop,
    0.8,
    13.5,
    0xada99d,
  );
  add(
    (start + stop) / 2 + 0.14 * Math.sin(slope),
    deck + rise / 2,
    curb,
    length,
    0.28,
    0.85,
    concrete,
    0,
    -6,
    slope,
  );
  add((stop + end) / 2, street, curb, end - stop, 0.28, 0.85, concrete);
  add(21606.5, deck, curb, 23, 0.28, 0.85, concrete);
  // Tactile strip from the existing landing up to the turn toward the road.
  add(21617.2, deck + 0.013, -4369.72, 1.6, 0.028, 0.36, 0xc2a363);
  add(
    21623,
    deck + rise / 2 + 0.014,
    -4369.72,
    length,
    0.03,
    0.36,
    0xc2a363,
    0,
    -6,
    slope,
  );
  for (let i = 0; i <= 15; i++) {
    const x = stop + (i * (end - stop)) / 15;
    add(x, street / 2 - 0.11, curb + 0.28, 0.55, street + 0.25, 0.68, 0x797872);
    add(x, street + 0.65, -4360.1, 0.12, 1.32, 0.12, iron);
    if (i % 2 === 0)
      add(x, street + 0.007, -4366.5, 0.088, 0.026, 12.6, 0x747575);
  }
  for (const x of [21618, 21620.5, 21623, 21625.5]) {
    add(x, grade(x) + 0.65, -4360.1, 0.12, 1.32, 0.12, iron);
    add(
      x,
      grade(x) / 2 - 0.11,
      curb + 0.28,
      0.55,
      grade(x) + 0.25,
      0.68,
      0x797872,
    );
  }
  for (const offset of [0.465, 0.825, 1.225]) {
    add(21617.6, deck + offset, -4360.1, 0.8, 0.086, 0.086, iron);
    add(
      21623,
      deck + rise / 2 + offset,
      -4360.1,
      length,
      0.086,
      0.086,
      iron,
      0,
      -6,
      slope,
    );
    add(
      (stop + end) / 2,
      street + offset,
      -4360.1,
      end - stop,
      0.086,
      0.086,
      iron,
    );
    add(end, street + offset, -4366.5, 0.086, 0.086, 12.8, iron);
  }
  for (let i = 1; i <= 5; i++)
    add(end, street + 0.65, -4360.1 - i * 2.56, 0.12, 1.32, 0.12, iron);

  // Carry the sidewalk across the brick frontage. A separate approach
  // meets the existing concrete curb at its actual top elevation.
  add(21644.25, street - 0.18, -4387, 52.5, 0.36, 28, 0xb7b1a5);
  add(21616.9, 1.78, -4390.75, 2.2, 3.91, 21.5, 0xa29e94);
  add(21617.75, 1.78, -4376.5, 0.5, 3.91, 7, 0xa29e94);
  for (let i = 1; i < 13; i++)
    add(21618 + i * 4, street + 0.007, -4387, 0.083, 0.024, 28, 0x87847e);
  for (let i = 1; i < 7; i++)
    add(21644, street + 0.006, -4373 - i * 4, 52, 0.018, 0.09, 0x918f87);
  add(21630.5, street + 0.021, -4369.72, 5, 0.042, 0.36, 0xc2a363);
  add(21633, street + 0.021, -4384.36, 0.36, 0.042, 29.28, 0xc2a363);
  add(21624.9, street + 0.021, -4399, 16.2, 0.042, 0.36, 0xc2a363);
  for (const z of [-4369.72, -4399])
    add(21633, street + 0.041, z, 0.81, 0.049, 0.81, 0xe8bf68);
  // The final stretch of the crossing rises to the east curb. The
  // top edge of the ramp goes from road height 3.6 to the sidewalk.
  const rampAngle = Math.atan2(street - 3.6, 1.95);
  add(
    21613.23,
    (street + 3.6) / 2 - 0.1,
    -4399,
    Math.hypot(1.95, street - 3.6),
    0.2,
    4.61,
    0x969690,
    0,
    -6,
    rampAngle,
  );
  add(21615.55, street + 0.014, -4399, 2.6, 0.036, 4.15, 0xe4b554);
  for (const z of [-4396.61, -4401.39]) {
    add(21616.1, street + 1.85, z, 0.18, 3.7, 0.18, iron);
    add(21616.1, street + 3.21, z, 0.54, 0.89, 0.59, iron);
    add(21615.82, street + 3.21, z, 0.051, 0.71, 0.41, 0x19242a);
  }
  // Frame the continuous accessible route with dark paving bands.
  // The bend opens toward the crossing, clear of the yellow tactile strip.
  const band = 0x6f7370;
  for (const side of [-1, 1]) {
    const edge = 21633 + side * 2.2,
      line = -4369.72 + side * 2.2;
    add(
      (21617 + edge) / 2,
      street + 0.013,
      -4399 - side * 2,
      edge - 21617,
      0.029,
      0.48,
      band,
    );
    add(
      edge,
      street + 0.014,
      (-4399 - side * 2 + line) / 2,
      0.48,
      0.032,
      line + 4399 + side * 2,
      band,
    );
    add(
      (stop + edge) / 2,
      street + 0.015,
      line,
      edge - stop,
      0.034,
      0.48,
      band,
    );
    add(
      21623,
      deck + rise / 2 + 0.014,
      line,
      length,
      0.03,
      0.48,
      band,
      0,
      -6,
      slope,
    );
    add(21606.5, deck + 0.015, line, 23, 0.034, 0.48, band);
  }
  // Low planted seating islands break up the large apron between the
  // crosswalk and the shopfront without screening the entrance.
  for (const z of [-4393, -4381, -4369]) {
    add(21645, street + 0.31, z, 10, 0.62, 3.3, 0x807d74);
    add(21645, street + 0.64, z, 10.12, 0.13, 3.42, 0xbdb9ac);
    add(21645, street + 0.71, z, 9.57, 0.07, 2.89, 0x52453b);
    add(21645, street + 0.47, z + 2.03, 8.78, 0.15, 0.77, 0xa27753);
    for (const dx of [-3, 0, 3])
      add(21645 + dx, street + 0.2, z + 2, 0.29, 0.4, 0.72, iron);
    for (let k = 0; k < 14; k++) {
      const seed = z * 0.29 + k * 4.17;
      add(
        21641.1 + 1.27 * Math.floor(k / 2),
        street + 0.85,
        z + (k % 2 ? 0.55 : -0.55),
        1.29,
        0.92 + 0.41 * Math.sin(seed),
        1.14,
        [0x606c45, 0x45593c, 0x787d50][k % 3]!,
        seed,
        0,
        0.52,
      );
    }
  }
  // Benches face the water. Keep the guidance strip and stair clear.
  for (const x of [21630, 21644, 21659]) {
    add(x, street + 2.76, -4361.52, 0.16, 5.52, 0.16, iron);
    add(x, street + 5.55, -4362.03, 0.51, 0.17, 1.28, iron);
    add(x, street + 5.44, -4362.34, 0.43, 0.095, 0.58, 0xeae5d9);
    for (const offset of [2, 5])
      add(x + offset, street + 0.21, -4362, 0.18, 0.42, 0.86, iron);
    add(x + 3.5, street + 0.47, -4362, 3.94, 0.12, 0.81, 0x926846);
    add(x + 3.5, street + 0.78, -4362.34, 3.94, 0.55, 0.09, 0xa97d57);
  }
}

// Turn the armor stone around the east end of the plaza. The upper
// bank meets the 3.12 m capped terrain south of the brick frontage.
// The last course drops toward the north edge of Pier 48 at z=-4313.
function slipBank(add: Add) {
  const dry = [0x857c6f, 0x645f56, 0x716d65, 0x535557, 0x94887a];
  const wet = [0x353733, 0x3d423e, 0x383e3c, 0x464946, 0x43483e];
  // The gravel shoulder behind the boulders bears on the same datum as
  // the waterfront. Overlap the narrow returns below the stone course.
  add(21714, 1.31, -4343.5, 54, 4.06, 59, 0x726f62);
  add(21679, 1.28, -4366, 16, 4.01, 14, 0x71695c);
  for (let i = 0; i < 11; i++) {
    const t = (i + 0.5) / 11;
    const bank = 21669 + 20 * t + 2.3 * Math.sin(t * 6.1);
    add(
      (bank + 21690) / 2,
      1.27,
      -4357 + i * 4,
      21690 - bank,
      3.99,
      4,
      0x776e63,
    );
  }
  for (let i = 0; i < 34; i++) {
    const t = i / 33;
    const z = -4359 + 44 * t;
    const x = 21667 + 20 * t + 2.3 * Math.sin(t * 6.1);
    for (let row = 0; row < 4; row++) {
      const id = 4 * i + row,
        jitter = Math.sin(id * 7.48);
      const edge = row === 3;
      const y = [3.66, 2.92, 1.81, 0.54][row]! + 0.33 * jitter;
      const height = y + 1.04;
      const paint = edge ? wet : dry;
      add(
        x + 2.1 - row * 1.49 + 0.57 * Math.cos(id * 3.4),
        y - height / 2,
        z + 0.78 * jitter,
        3.23 + 0.56 * jitter,
        height,
        3.14 + 0.59 * Math.cos(id * 2.7),
        paint[(i * 3 + row) % 5]!,
        id * 1.51,
        0,
        0.34 + 0.23 * Math.sin(id * 3.2),
      );
    }
  }
  // Overlapping clumps cover the tree bases even where the cutout
  // trunk ends above the gravel. Leave open pockets between groups.
  const foliage = [0x515b3a, 0x384938, 0x696f43, 0x47583a, 0x58653a];
  for (const [x, z, radius] of [
    [21700.76, -4356.34, 5.8],
    [21714.52, -4349.85, 5.1],
    [21684.9, -4348.1, 3.8],
    [21689.4, -4328.5, 4.2],
    [21722.6, -4326.8, 5.1],
    [21734.4, -4356.4, 3.4],
    [21708.2, -4333.5, 3.6],
    [21692.7, -4366.7, 3.1],
  ] as const) {
    for (let i = 0; i < 11; i++) {
      const a = i * 2.399 + x;
      const r = radius * Math.sqrt(i / 11);
      const h = 0.86 + 0.89 * (1 - r / radius) + 0.35 * Math.cos(a * 1.72);
      const width = 2.4 + 0.74 * Math.sin(a * 2.33);
      add(
        x + r * Math.cos(a),
        3.09 + h * 0.5,
        z + r * 0.76 * Math.sin(a),
        width * 1.27,
        h,
        width,
        foliage[i % 5]!,
        a,
        0,
        0.49 + 0.21 * Math.cos(a),
      );
    }
  }
}
