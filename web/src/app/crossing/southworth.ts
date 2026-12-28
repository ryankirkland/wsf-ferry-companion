import { frame } from "./slip";
import { waitingBodies, waitingVehicle } from "./waitingVehicle";
import type { boxes } from "./boxes";

type Add = ReturnType<typeof boxes>["add"];
const timber = 0x534437,
  zinc = 0xb3bdbb,
  yellow = 0xf4be4c,
  blue = 0x34475e,
  white = 0xebeae1;

// A simplified location board on the sea-facing fascia. From the boat,
// text reads toward negative v. Rotate the strokes in the vertical plane.
function nameboard(add: Add) {
  add(-41.32, 7.46, 21, 0.24, 1, 8.72, blue);
  const strokes = [
    ["480804444000"], // S
    ["0008484000"],
    ["08004048"],
    ["0848", "2820"],
    ["0800", "0444", "4840"],
    ["0810243048"],
    ["0008484000"],
    ["0008484404", "2440"],
    ["0848", "2820"],
    ["0800", "0444", "4840"],
  ];
  strokes.forEach((letter, index) => {
    for (const line of letter) {
      for (let j = 2; j < line.length; j += 2) {
        const x = Number(line[j - 2]);
        const y = Number(line[j - 1]);
        const dv = (x - Number(line[j])) * 0.12;
        const dy = (Number(line[j + 1]) - y) * 0.08;
        add(
          -41.17,
          7.14 + y * 0.08 + dy / 2,
          24.75 - index * 0.78 - x * 0.12 + dv / 2,
          0.09,
          0.103,
          Math.hypot(dv, dy) + 0.075,
          white,
          Math.atan2(dy, dv),
          -1,
        );
      }
    }
  });
}

function waitingRoof(add: Add) {
  // Lapped membrane, with duller metal and accumulated dirt along the
  // inside of the parapet. The sheet returns sit below the coping.
  add(-50, 7.75, 19.2, 17.3, 0.14, 16.8, 0xd8d7cd);
  for (let i = -4; i <= 4; i++)
    add(-50, 7.826, 19.2 + i * 1.73, 16.19, 0.055, 0.086, 0xb0afa3);
  for (const side of [-1, 1]) {
    add(-50 + side * 8.5, 7.91, 19.2, 0.16, 0.23, 16.7, zinc);
    add(-50 + side * 8.25, 7.835, 19.2, 0.36, 0.064, 16.31, 0xaaa99a);
    add(-50, 7.91, 19.2 + side * 8.3, 17.3, 0.23, 0.16, zinc);
    add(-50, 7.834, 19.2 + side * 8.03, 16.14, 0.058, 0.41, 0xb9b7a9);
  }
  // Flashing boots with a short, discoloured downslope apron.
  for (const v of [18, 23, 25]) {
    add(-54.72, 7.855, v, 1.48, 0.075, 0.82, 0xb4b1a4);
    add(-55, 7.9, v, 0.77, 0.1, 0.74, 0x858780);
    add(-55, 8.14, v, 0.38, 0.7, 0.38, 0x7a7873);
    add(-55, 8.52, v, 0.62, 0.12, 0.62, zinc);
  }
  // Raised access hatch with a dark gasket and two weathered leaves.
  add(-44.9, 7.87, 18, 3.89, 0.09, 4.84, 0xb4af9e);
  add(-44.9, 7.97, 18, 3.4, 0.28, 4.3, 0x646867);
  for (const side of [-1, 1])
    add(-44.9, 8.12, 18 + side * 1.08, 3.46, 0.08, 2.06, 0xa5a59c);
}

// The existing waiting room is on piles beside the transfer span. Its
// square white roof and dark fascia are prominent on the approach from sea.
function waitingRoom(add: Add) {
  nameboard(add);
  add(-50, 3.12, 19.5, 20, 0.9, 18, 0x978e7e);
  for (let u = -59; u <= -41; u += 3) {
    add(u, 2.43, 19.5, 0.56, 0.55, 18, timber);
    for (let v = 11; v <= 28; v += 3.4) {
      add(u, 0.38, v, 0.53, 4.4, 0.53, timber);
      add(u, 0.1, v, 0.56, 1.12, 0.56, 0x302f2a);
    }
  }
  for (const u of [-59.8, -40.2]) {
    for (const y of [4.14, 4.72]) add(u, y, 19.5, 0.1, 0.1, 18, zinc);
    for (let v = 10.5; v <= 28.5; v += 3)
      add(u, 4.15, v, 0.11, 1.2, 0.11, zinc);
  }
  for (const y of [4.14, 4.72]) add(-50, y, 28.4, 20, 0.1, 0.1, zinc);
  for (let u = -58; u <= -42; u += 2) add(u, 4.15, 28.4, 0.11, 1.2, 0.11, zinc);

  // Alternating diagonal timber braces below the seaward stringer.
  for (let bay = 0; bay < 5; bay++)
    add(
      -40.7,
      1.26,
      12.7 + bay * 3.4,
      0.25,
      0.24,
      4.09,
      timber,
      bay % 2 ? 0.57 : -0.57,
      -1,
    );

  // Keep the arcade open along the lane side of the room.
  add(-50, 5.42, 20, 15, 3.7, 13.6, 0xdcdad0);
  add(-50, 7.39, 19.2, 17.2, 0.6, 16.7, blue);
  waitingRoof(add);
  // The waterfront glass shader reflects the horizon above a softly
  // lit room. Separate panes give the blinds and room depth independent
  // origins without adding another pass for transparent windows.
  for (const u of [-57.5, -42.5]) {
    const outward = u === -57.5 ? -1 : 1;
    for (const v of [17, 19.8, 22.6, 25.4]) {
      add(u, 5.78, v, 0.16, 1.69, 2.62, blue);
      for (const side of [-1, 1])
        add(
          u + outward * 0.084,
          5.78,
          v + side * 0.63,
          0.13,
          1.48,
          1.19,
          0x506b74,
          0,
          14,
        );
      add(u + outward * 0.15, 5.78, v, 0.089, 1.57, 0.091, 0x718187);
      add(u + outward * 0.15, 6.31, v, 0.08, 0.079, 2.46, zinc);
    }
    add(u, 4.91, 21.2, 0.36, 0.14, 11.3, zinc);
  }
  // Service entrance on the narrow apron between the windows and arcade.
  add(-42.43, 4.99, 14.5, 0.22, 2.84, 1.66, blue);
  add(-42.29, 5.44, 14.5, 0.1, 1.5, 1.18, 0x42606b, 0, 6);
  add(-42.2, 4.62, 14.5, 0.12, 0.11, 1.31, zinc);
  add(-42.21, 6.57, 14.5, 0.66, 0.13, 2.17, white);
  for (let u = -57; u <= -43; u += 3.5) {
    add(u, 5.41, 11.23, 0.17, 3.7, 0.17, blue);
    add(u, 5.74, 26.8, 2.47, 1.6, 0.16, 0x2d4954, 0, 14);
  }
  for (const u of [-54, -46]) {
    add(u, 5, 13.17, 2.68, 2.86, 0.16, blue);
    for (const side of [-1, 1])
      add(u + side * 0.64, 5.22, 13.07, 1.11, 2.04, 0.09, 0x49646b, 0, 14);
  }
}

function boardingGate(add: Add) {
  // Windsock above the seaward corner, clear of the gate and tower.
  add(-40.53, 9.12, 27.9, 0.14, 11.1, 0.14, zinc);
  add(-40.53, 14.18, 28.25, 0.09, 0.09, 0.79, blue);
  for (let i = 0; i < 5; i++) {
    const width = 0.82 - i * 0.11;
    add(
      -40.53,
      14.17 - i * 0.12,
      28.96 + i * 0.61,
      width,
      width,
      0.65,
      i % 2 ? white : 0xf26a29,
      -0.19,
      -1,
    );
  }

  // Flexible posts at the head of the vehicle queue and a striped
  // pedestrian refuge where the walk-on line turns onto the shared span.
  for (let u = -65; u < -47; u += 3) {
    add(u, 4.44, 7.42, 0.14, 1, 0.14, 0xeb7628);
    add(u, 4.76, 7.42, 0.16, 0.15, 0.16, white);
  }
  for (let u = -43.4; u < -40.3; u += 0.72)
    add(u, 3.746, 8.91, 0.3, 0.05, 2.65, white);
  // Red stop lights face the waiting cars. Cantilever from the curb to
  // keep the centre of the deck clear for vehicles merging onto the ramp.
  add(-47, 7, 7.42, 0.21, 6.5, 0.21, zinc);
  add(-47, 10.18, 4.36, 0.2, 0.2, 6.3, zinc);
  for (const v of [1.77, 5.31]) {
    add(-47, 9.45, v, 0.43, 1.41, 0.62, 0x292e30);
    add(-47.26, 9.75, v, 0.15, 0.38, 0.38, 0xf6402a);
    add(-47.26, 9.15, v, 0.15, 0.38, 0.38, 0x153e36);
  }
  // Walk-ons follow the painted curb to a gate beside the loading lanes.
  add(-98, 3.64, 8.94, 116, 0.16, 3.08, 0xaaa69b);
  add(-101, 3.78, 7.42, 110, 0.32, 0.28, yellow);
  for (const y of [4.27, 4.86]) add(-108, y, 10.32, 96, 0.12, 0.14, zinc);
  for (let u = -156; u <= -60; u += 3) {
    add(u, 4.24, 10.32, 0.14, 1.3, 0.14, zinc);
    add(u, 0.49, 9.96, 0.49, 4.93, 0.49, timber);
    if ((u + 150) % 24 === 0) {
      add(u, 7.47, 10.32, 0.19, 7.68, 0.19, blue);
      add(u, 11.3, 9.43, 0.56, 0.24, 1.97, zinc);
    }
  }
  for (const v of [7.47, 10.34]) {
    add(-44, 5.12, v, 0.2, 3.03, 0.2, blue);
    add(-44, 4.1, v, 0.35, 0.96, 0.35, yellow);
  }
  add(-44, 6.56, 8.91, 0.34, 0.73, 3.36, blue);
  add(-44, 6.97, 8.91, 0.51, 0.12, 3.54, zinc);
  add(-44, 4.35, 8.91, 0.14, 0.18, 2.8, white);
  for (const v of [7.91, 8.91, 9.91])
    add(-44, 4.35, v, 0.16, 0.2, 0.38, 0xca5036);
}

// The mapped parking aisles turn around behind the holding lanes.
// Follow the 13 m corner radius of the pavement in forest.ts. Leave
// the west side open to the road and the east side open to the span.
function parkingLot(add: Add) {
  const concrete = 0xaca89c;
  add(-36, 3, 61.72, 154, 1.2, 0.46, concrete);
  add(53.72, 3, 36, 0.46, 1.2, 26, concrete);
  for (const side of [-1, 1]) {
    for (let i = 0; i < 10; i++) {
      const angle = ((i + 0.5) * Math.PI) / 20;
      add(
        -36 + side * (77 + 12.72 * Math.cos(angle)),
        3,
        49 + 12.72 * Math.sin(angle),
        2.04,
        1.2,
        0.46,
        concrete,
        -side * (Math.PI / 2 - angle),
      );
    }
  }

  // Match the 2.8 m stall spacing on the graded surface. Park in
  // small groups near the walk-on entrance, clear of each drive aisle.
  for (const [row, slots] of [
    [20.6, [-20, -19, -15, -14, -7, -6, -5, 3, 4, 7, 8]],
    [30.75, [-25, -21, -20, -19, -10, -9, 1, 2, 5]],
    [36.25, [-15, -11, -10, -8, 2, 3, 4]],
  ] as const) {
    for (const slot of slots) {
      const heading = ((slot % 3 === 0 ? -1 : 1) * Math.PI) / 2;
      const stall = frame(add, (slot + 0.5) * 2.8, row, heading);
      waitingVehicle(stall, 0, 0, Math.round(row * 10) + slot, 3.39);
    }
  }
}

// Lead drivers from the shore road into the four gaps in the toll
// canopy. Stop the paint either side of the raised zebra crossing.
function entrance(add: Add) {
  for (let i = 0; i <= 4; i++) {
    const lane = -10.075 + i * 5;
    const start = -6 + i * 3.5;
    const angle = Math.atan2(lane - start, 38);
    const color = i === 0 ? yellow : white;
    add(
      -98,
      3.393,
      (start + lane) / 2,
      Math.hypot(38, lane - start),
      0.088,
      0.22,
      color,
      angle,
    );
    add(-65, 3.393, lane, 28, 0.088, 0.22, color);
    add(-42.5, 3.531, lane, 5, 0.075, 0.21, color);
    if (i === 4) break;
    // A short stop bar and an arrow with a split head.
    const center = lane + 2.5;
    add(-53, 3.4, center, 0.48, 0.1, 4.1, white);
    add(-61, 3.4, center, 4.6, 0.1, 0.46, white);
    for (const side of [-1, 1])
      add(
        -59.59,
        3.422,
        center + side * 0.695,
        2,
        0.1,
        0.39,
        white,
        -side * 0.55,
      );
  }
  // Separate the through lane beside the seawall from the queues.
  add(-44, 3.39, -22, 128, 0.094, 0.22, white);
  for (let x = -105; x < 21; x += 8)
    add(x, 3.39, -18.5, 3.6, 0.094, 0.22, yellow);
}

function walkOnAccess(add: Add) {
  // Curbed planting strips divide parking from the approach road.
  // The two gaps line up with the walk-on crossing and the return lane.
  for (const [x, z, length] of [
    [-79, 14.5, 49],
    [-79, -13.6, 49],
    [-12, -24.8, 56],
    [-80, 59, 62],
    [0, 59, 70],
  ] as const) {
    add(x, 3.28, z, length, 0.64, 2.8, 0xb2ab97);
    add(x, 3.6, z, length - 0.58, 0.12, 2.24, 0x495537);
    for (const side of [-1, 1]) {
      const pole = x + side * (length / 2 - 4);
      add(pole, 6.65, z, 0.17, 6.45, 0.17, blue);
      add(pole, 9.9, z, 1.68, 0.18, 0.48, zinc);
    }
  }

  // Pedestrian refuges between drive aisles. This 3.6 m strip is
  // left clear of parked vehicles all the way to the uphill row.
  for (const z of [19.65, 33.5, 48.5]) {
    const depth = z < 20 ? 5.5 : 9;
    add(-48, 3.35, z, 3.6, 0.28, depth, 0xb6b09f);
    for (const side of [-1, 1])
      add(-48 + side * 1.66, 3.49, z, 0.24, 0.23, depth, yellow);
  }
  for (const aisle of [25.7, 41])
    for (let i = -3; i <= 3; i++)
      add(-48, 3.39, aisle + i * 0.79, 3.25, 0.095, 0.39, white);
  // Rise from the crossing to the 3.775 m sidewalk without a step.
  add(-46.49, 3.5, 15.36, 3.05, 0.27, 3.06, 0xaaa799, Math.atan2(0.275, 3), -3);
}

// Guide the holding lanes toward the trestle on tangent curves.
// The walk-on endpoint is 8.94 m off the trestle center line.
function laneBend(add: Add, u: number, v: number) {
  const turn = Math.atan2(-127.62, 104.49) - 0.04;
  const c = Math.cos(turn),
    s = Math.sin(turn);
  for (let lane = -2; lane <= 2; lane++) {
    const start = 3.45 * lane - 1.725;
    const across = 3.54 * lane - 8.94;
    const endX = u - s * across,
      endZ = v + c * across;
    let x = 44.5,
      z = start;
    for (let i = 1; i <= 12; i++) {
      const t = i / 12,
        a = 1 - t;
      const nextX =
        a * a * a * 44.5 +
        3 * a * a * t * 52 +
        3 * a * t * t * (endX - 5 * c) +
        t * t * t * endX;
      const nextZ =
        a * a * (1 + 2 * t) * start +
        3 * a * t * t * (endZ - 5 * s) +
        t * t * t * endZ;
      const dx = nextX - x,
        dz = nextZ - z;
      add(
        (x + nextX) / 2,
        3.53,
        (z + nextZ) / 2,
        Math.hypot(dx, dz) + 0.025,
        0.065,
        0.18,
        lane === -2 ? yellow : white,
        Math.atan2(dz, dx),
      );
      x = nextX;
      z = nextZ;
    }
  }
}

function approach(add: Add, u: number, v: number) {
  parkingLot(add);
  walkOnAccess(add);
  entrance(add);
  laneBend(add, u, v);
  // Flare into the vacant stall between the last cars and the aisle.
  // The curb cut descends from the walk onto the first parking aisle.
  add(26.6, 3.53, 17.85, 5.34, 0.48, 2.12, 0xb4afa1);
  add(
    26.6,
    3.46,
    20.82,
    3.66,
    0.24,
    3.89,
    0xb4afa1,
    -Math.atan2(0.38, 3.87),
    -1,
  );
  for (const side of [-1, 1]) {
    add(26.6 + side * 2.57, 3.82, 17.85, 0.17, 0.16, 2.09, yellow);
    add(
      26.6 + side * 1.74,
      3.62,
      20.82,
      0.16,
      0.14,
      3.89,
      yellow,
      -Math.atan2(0.38, 3.87),
      -1,
    );
    add(26.6 + side * 1.72, 3.44, 25.7, 0.12, 0.09, 5.86, white);
  }
  for (let i = -3; i <= 3; i++)
    add(26.6, 3.42, 25.7 + 0.79 * i, 3.04, 0.09, 0.41, white);
  // Connect the oblique trestle to the holding lanes in plaza coordinates.
  add((u + 43) / 2, 1, 0, u - 41, 4.94, 28, 0x595a58);
  const length = Math.hypot(u - 27, v - 15.36);
  const angle = Math.atan2(v - 15.36, u - 27);
  const x = (u + 27) / 2,
    z = (v + 15.36) / 2;
  add(x, 2.53, z, length + 0.48, 2.5, 3.14, 0xada99c, angle);
  add(x, 3.82, z - 1.43, length, 0.22, 0.21, yellow, angle);
  add(-9, 2.55, 15.36, 72, 2.45, 3.18, 0xaaa799);
  add(-9, 3.83, 13.89, 72, 0.16, 0.19, yellow);
  for (const y of [4.34, 4.92]) {
    add(
      x + 1.15 * Math.cos(angle),
      y,
      z + 1.51 + 1.15 * Math.sin(angle),
      length - 2.3,
      0.097,
      0.095,
      zinc,
      angle,
    );
    add(-10.5, y, 16.87, 69, 0.097, 0.095, zinc);
  }
  for (let i = -45; i <= 24; i += 4)
    add(i, 4.32, 16.87, 0.13, 1.29, 0.13, zinc);
  add(24, 4.32, 16.87, 0.13, 1.29, 0.13, zinc);
  add(
    27 + 2.3 * Math.cos(angle),
    4.32,
    16.87 + 2.3 * Math.sin(angle),
    0.13,
    1.29,
    0.13,
    zinc,
  );
  const spans = Math.ceil(length / 4);
  for (let i = 1; i <= spans; i++)
    add(
      27 + ((u - 27) * i) / spans,
      4.32,
      16.87 + ((v - 15.36) * i) / spans,
      0.13,
      1.29,
      0.13,
      zinc,
    );
  add(-48, 2.05, 1.13, 6, 2.9, 31.61, 0x535657);
  for (let i = 2; i < 24; i++)
    add(-48, 3.53, 15.21 - 1.22 * i, 3.47, 0.048, 0.46, white);
  for (const edge of [-50.21, -45.79])
    add(edge, 3.53, -0.15, 0.13, 0.048, 26.66, white);
}

export function southworth(add: Add, plaza: Add, u: number, v: number) {
  waitingRoom(add);
  approach(plaza, u, v);
  boardingGate(add);

  // Bumper gaps are independent of vehicle length, so the two queues
  // drift out of alignment without creeping into the crosswalk.
  const lines = [
    [
      ["pickup", 0x33688a, 1.2],
      ["hatch", 0xd2c9ba, 0.86],
      ["sedan", 0x454a4c, 3.64],
      ["van", 0xe2e4d9, 1.31],
      ["utility", 0x396150, 2.35],
      ["sedan", 0xa5322a, 1.04],
      ["utility", 0xb6b9b7, 1.21],
      ["hatch", 0x445262, 3.27],
      ["pickup", 0xe4dfcd, 1.56],
      ["sedan", 0x848c8d, 0.93],
      ["utility", 0x34363b, 2.61],
    ],
    [
      ["hatch", 0xb24232, 3.34],
      ["utility", 0x889393, 1.52],
      ["pickup", 0xd6d7cf, 1.07],
      ["sedan", 0x373d47, 2.42],
      ["hatch", 0x457693, 1.47],
      ["van", 0xc3b594, 3.42],
      ["utility", 0x643333, 1.3],
      ["sedan", 0xc8d0d1, 2.56],
    ],
  ] as const;
  lines.forEach((line, lane) => {
    const v = 1.77 + lane * 3.54;
    add(-68, 3.58, v, 0.44, 0.05, 3.29, white);
    let bumper = -68.22;
    line.forEach(([model, paint, gap], i) => {
      const { length } = waitingBodies[model];
      const seed = 17 * i + lane * 23 + 4;
      const u = bumper - gap - length / 2;
      const parked = frame(
        add,
        u,
        v + 0.31 * Math.sin(seed),
        0.041 * Math.cos(seed * 1.37),
      );
      waitingVehicle(parked, 0, 0, seed, 3.55, model, paint);
      bumper = u - length / 2;
    });
  });
}

// Fast service uses a narrow hinged bridge in the vehicle ramp's last bay.
// Its toe overlaps the foredeck to the yellow sill at 95% of half-length.
export function passengerApron(add: Add, setback: number) {
  const run = setback + 0.98;
  const drop = 3.585 - 2.73;
  const slope = -Math.atan2(drop, run);
  const length = Math.hypot(run, drop);
  const mid = -setback + run / 2;
  const height = 3.585 - drop / 2;
  const steel = 0x39494e;
  add(mid, height - 0.04, 0, length, 0.08, 2.43, 0x879395, slope, -3);
  add(-setback, 3.34, 0, 0.38, 0.45, 14.7, steel);
  add(0.88, 2.744, 0, 0.24, 0.038, 2.39, yellow, slope, -3);
  // A fixed sill and a sloping leaf meet at the knuckle. Run the
  // darker rubber bedding just beyond both plates at the transition.
  add(-setback - 0.31, 3.59, 0, 0.62, 0.046, 2.21, 0x292e30);
  add(-setback - 0.26, 3.616, 0, 0.45, 0.042, 2.08, 0xadb6af);
  add(-setback + 0.29, 3.57, 0, 0.58, 0.04, 2.16, 0x2c363b, slope, -3);
  add(-setback + 0.26, 3.598, 0, 0.4, 0.045, 2.07, 0xc7cdca, slope, -3);
  for (let pin = -3; pin <= 3; pin++)
    add(
      -setback,
      3.616,
      pin * 0.28,
      0.13,
      0.111,
      0.264,
      pin % 2 ? steel : zinc,
    );
  for (const side of [-1, 1]) {
    const edge = side * 1.16;
    // Side girders stop short of the bow so the thin toe can lie flat.
    add(
      mid - 0.65,
      height - 0.16,
      edge,
      length - 1.3,
      0.29,
      0.14,
      steel,
      slope,
      -3,
    );
    add(mid, height + 0.08, edge, length, 0.18, 0.12, yellow, slope, -3);
    // The safety-yellow handhold sits over a shadowed steel channel.
    add(mid, height + 0.58, edge, length, 0.089, 0.1, zinc, slope, -3);
    add(mid, height + 1.01, edge, length, 0.103, 0.136, steel, slope, -3);
    add(mid, height + 1.11, edge, length, 0.115, 0.135, yellow, slope, -3);
    for (let i = 0; i <= 6; i++) {
      const u = -setback + (run * i) / 6;
      const y = 3.585 - (drop * i) / 6;
      add(u, y + 0.56, edge, 0.133, 1.13, 0.13, 0x25343c);
      add(u, y + 0.18, edge, 0.18, 0.25, 0.16, steel);
      if (i === 0 || i === 6) add(u, y + 1.09, edge, 0.16, 0.16, 0.16, yellow);
    }
    // Safety gates across the unused vehicle lanes, leaving the aisle clear.
    for (const v of [1.43, 4.18, 6.9])
      add(-setback - 0.24, 4.15, side * v, 0.16, 1.16, 0.16, steel);
    for (const y of [4.06, 4.66])
      add(-setback - 0.24, y, side * 4.18, 0.14, 0.13, 5.56, yellow);
    add(-setback, 3.54, edge, 0.52, 0.26, 0.43, steel);
    add(-setback, 3.67, edge, 0.33, 0.21, 0.36, zinc);
    add(-setback, 3.66, side * 1.36, 0.17, 0.17, 0.072, yellow);
  }

  // Walk-ons turn inboard before the span rail starts at u = -40.
  function stripe(u: number, v: number, x: number, z: number) {
    const angle = Math.atan2(z - v, x - u);
    const length = Math.hypot(x - u, z - v);
    for (const side of [-1, 1]) {
      add(
        (u + x) / 2 - side * Math.sin(angle),
        3.634,
        (v + z) / 2 + side * Math.cos(angle),
        length + 0.42,
        0.038,
        0.16,
        yellow,
        angle,
      );
    }
  }
  stripe(-43.2, 5.32, -31, 5.32);
  stripe(-31, 5.32, -18, 0);
  stripe(-18, 0, -setback, 0);
  for (let u = -43.4; u < -40.3; u += 0.72)
    add(u, 3.62, 6.22, 0.3, 0.044, 2.36, white);
}
