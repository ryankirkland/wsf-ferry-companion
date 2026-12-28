import {
  arrivals,
  bremertonQueue,
  promenadePoint,
  queueScale,
} from "./bremertonQueue";
import { pier50Queue } from "./pier50Queue";
import { kingstonQueue } from "./kingstonQueue";
import { avenuePoint } from "./alaskan";
import { deckEdge } from "./ends";
import { surface, type shipyard } from "./shipyard";
import { figure, navy } from "./figure";
type Yard = ReturnType<typeof shipyard>;
export function riders(yard: Yard) {
  figure(
    yard,
    [-5.62, 2.92, 47.26],
    0.69,
    1.021,
    navy,
    navy,
    0xab795c,
    true,
    true,
    "ready",
    true,
  );
  figure(
    yard,
    [5.37, 2.92, -47.16],
    3.83159,
    0.986,
    navy,
    navy,
    0xe0b090,
    true,
    true,
    "rest",
    true,
  );
  figure(
    yard,
    [-6.11, 9.21, deckEdge(6.11) - 0.55],
    -0.54,
    0.965,
    0x843a2a,
    0x53321d,
    0xd9a078,
  );
  figure(
    yard,
    [-6.96, 9.21, deckEdge(6.96) - 0.62],
    -0.93,
    1.024,
    0x273642,
    0x2b2420,
    0xbb805d,
  );
  figure(
    yard,
    [7.68, 9.21, -deckEdge(7.68) + 0.6],
    2.59,
    0.958,
    0x33434a,
    0x544128,
    0xbb8859,
  );
  // Hands rest on the forward rail, 0.24 m inboard of the deck edge.
  figure(
    yard,
    [10.05, 9.21, deckEdge(10.05) - 0.24 - 0.394],
    0,
    1,
    0x723d43,
    0x392923,
    0xc58b66,
    false,
    false,
    "commuter",
  );
  // Small groups on the outer wings, clear of the ring and the
  // forward camera sightline. Keep the inboard boarding path free.
  for (const [x, end, setback, angle, scale, coat, tone] of [
    [-8.43, 1, 0.77, -0.28, 1.05, 0x3c4d57, 0xd4a67a],
    [-9.19, 1, 0.86, 0.42, 0.94, 0xb27243, 0xbd825e],
    [-9.33, 1, 1.75, 2.2, 0.99, 0x282c30, 0x956449],

    [8.62, -1, 0.76, 3.52, 0.94, 0x343639, 0xb67d5d],
    [-7.2, -1, 0.75, 2.88, 0.98, 0x516768, 0xdfb28e],
    [-8.08, -1, 0.81, 3.55, 1.04, 0x4c382f, 0xab714e],
  ] as const)
    figure(
      yard,
      [x, 9.21, end * (deckEdge(x) - setback)],
      angle,
      scale,
      coat,
      0x392923,
      tone,
      false,
      false,
      scale < 1 ? "rest" : "ready",
    );
  figure(yard, [10.34, 9.21, -17.45], -1.46, 1, 0x4b6354, 0x392923, 0xe5b986);
  figure(yard, [-10.34, 9.21, 14.3], 1.44, 0.93, 0x956640, 0x352521, 0xb67754);
}

// Small groups waiting at the two passenger piers. Use the same metric
// scale as the people on Kitsap so the gangway reads at a distance.
export function pierVisitors(yard: Yard, seattle: boolean) {
  // Ramp attendants face the approaching vessel from outside the
  // running lanes. Place their boots on the transfer span, not the apron.
  function attendant(
    x: number,
    y: number,
    z: number,
    angle: number,
    stance: "radio" | "hip" | "rest",
  ) {
    figure(
      yard,
      [x, y, z],
      angle,
      1 + 0.03 * Math.sin(z),
      navy,
      navy,
      0xbd8c69,
      true,
      stance === "radio",
      stance === "radio" ? "rest" : stance,
    );
  }
  if (seattle) {
    attendant(21461, 3.55, -4443.7, 1.52, "radio");
    attendant(21465.3, 3.55, -4456.62, 1.8, "hip");
    attendant(21479, 3.55, -4443.4, 2.79, "hip");
    attendant(21483, 3.55, -4512.3, 0.91, "rest");
  } else {
    for (const [u, v] of [
      [-5, 6.27],
      [-7, -6.23],
      [-16, 6.19],
    ] as const) {
      attendant(
        -3 + Math.cos(0.84) * u - Math.sin(0.84) * v,
        2.93,
        34 + Math.sin(0.84) * u + Math.cos(0.84) * v,
        u === -5 ? -1.09 : u === -7 ? -0.29 : -0.83,
        u === -5 ? "radio" : u === -7 ? "rest" : "hip",
      );
    }
  }
  const coats = [
    0x354359, 0x20212a, 0xb95229, 0x737641, 0xd8c9be, 0x305c64, 0x763a40,
  ];
  const tones = [0xd5a37a, 0x825a44, 0xd7ac8d, 0xb47854];
  if (seattle) {
    // Groups waiting on the east sidewalk, behind the curb furniture.
    for (const at of [-131, -42, 43, 139]) {
      for (let k = 0; k < 4; k++) {
        const [x, z] = avenuePoint(
          10.16 + 0.19 * Math.sin(k + at),
          at - 1.48 + k * 0.94,
        );
        figure(
          yard,
          [x, 3.675, z],
          1.03 + 0.36 * Math.cos(at + k),
          0.96 + 0.08 * Math.cos(k * 4 + at),
          coats[(Math.abs(at) + k) % 7]!,
          navy,
          tones[k]!,
        );
      }
    }
    for (const [x, z, count] of [
      [21317, -4812, 3],
      [21333, -4811.8, 2],
      [21346, -4812, 4],
      [21361, -4811.9, 2],
      [21385, -4812, 3],
      [21310, -4844, 3],
      [21310, -4821, 2],
      [21294, -4978, 4],
      [21312, -4989, 3],
      [21304, -4948, 2],
      [21297, -4969, 3],
      [21296, -4882, 3],
      [21319, -4884, 2],
      [21345, -4880.63, 4],
      [21373, -4883, 2],
      [21381, -4919, 3],
      [21337, -4918, 2],
      [21307, -4917, 4],
    ] as const) {
      for (let i = 0; i < count; i++) {
        const angle = i * 2.1 + x;
        figure(
          yard,
          [
            x + i * 0.91,
            z > -4850 ? 3.23 : z < -4926 ? 3.54 : 3.35,
            z + 0.56 * Math.cos(angle),
          ],
          angle,
          0.94 + 0.11 * Math.sin(angle),
          coats[(x + i) % 7]!,
          navy,
          tones[(x + i) % 4]!,
        );
      }
    }
  }
  // Watch the crossing from the seaward side of each promenade.
  // Each tuple gives a point on the railing, its heading and party size.
  const groups = seattle
    ? ([
        [21408.29, -4702, -Math.PI / 2, 3],
        [21408.29, -4679, -Math.PI / 2, 2],
        [21408.29, -4665, -Math.PI / 2, 2],
        [21407.8, -4760, -Math.PI / 2, 3],
        [21309.3, -4832, -Math.PI / 2, 2],
      ] as const)
    : ([
        [-42, 8, Math.atan2(41, 28), 1, 10],
        [-42, 8, Math.atan2(41, 28), 3, 27],
        [-42, 8, Math.atan2(41, 28), 2, 42.4],
        [-14, 59, Math.atan2(74, -77), 3, 14],
        [-14, 59, Math.atan2(74, -77), 2, 52],
      ] as const);
  for (const [x, z, heading, count, start = 0] of groups) {
    for (let j = 0; j < count; j++) {
      const id = Math.abs(Math.floor(z)) + j + Math.floor(3 * start);
      const u =
          start + j * (start === 42.4 ? 1.46 : 0.98 + 0.12 * Math.sin(start)),
        v = 1.03 + 0.34 * Math.cos(id * 1.98) + (j === 2 ? 0.49 : 0);
      figure(
        yard,
        [
          x + u * Math.cos(heading) - v * Math.sin(heading),
          seattle ? 3.23 : 3.35,
          z + u * Math.sin(heading) + v * Math.cos(heading),
        ],
        heading - Math.PI + (j === 2 ? 1.98 : 0.63 * Math.sin(id)),
        0.96 + 0.08 * Math.cos(id),
        coats[id % 7]!,
        j ? navy : 0x745340,
        tones[id % 4]!,
        false,
        false,
        j === 2 ? "hip" : id % 3 === 0 ? "rest" : "ready",
      );
    }
  }
  if (seattle) {
    // Split the queue between the shelter, entry and raised plaza.
    // Keep the center of the tactile strip and the sloped ramp clear.
    for (const [i, [x, z, heading]] of (
      [
        [21476.3, -4391.4, 2.5],
        [21477.2, -4391.7, -2.31],
        [21475.2, -4378.42, 1.41],
        [21475.9, -4379.35, 2.29],
        [21510.82, -4375.17, -0.71],
        [21511.82, -4375.53, 0.91],
        [21521.87, -4372.26, 0.19],
        [21522.65, -4371.53, 1.99],
        [21527.45, -4375.39, -0.28],
        [21607.4, -4368.55, 1.78],
        [21591.04, -4372.06, 1.41],
        [21613.4, -4370.52, 1.49],
        [21631.76, -4371.16, 1.19],
        [21640.48, -4364.04, 0.51],
        [21634.12, -4385.53, -0.84],
        [21626.97, -4398.1, -1.69],
      ] as const
    ).entries()) {
      figure(
        yard,
        [x, x >= 21628 || (z < -4380 && x > 21618) ? 3.735 : 3.295, z],
        heading,
        0.93 + 0.13 * Math.sin(i * 1.7),
        coats[i % 7]!,
        navy,
        tones[i % 4]!,
      );
    }
    // Backrests face the rail. Vary both how far riders lean over
    // their knees and how they turn toward a companion.
    seatedRider(yard, 21502.2, 0.23, 0.05, 0x315965, tones[0]!);
    seatedRider(yard, 21503.36, -0.37, 0.18, 0x913e33, tones[2]!);
    seatedRider(yard, 21534.62, 0.08, 0.24, 0x37394a, tones[1]!);
    seatedRider(yard, 21572.81, -0.11, 0.1, 0xbb9154, tones[3]!);
    for (const [i, [x, z, heading]] of pier50Queue.entries()) {
      figure(
        yard,
        [x, 3.295, z],
        heading,
        i === 10 ? 0.954 : 0.96 + 0.092 * Math.sin(i * 4.2),
        coats[(i * 5) % 7]!,
        i % 3 ? 0x281b14 : 0x856240,
        tones[i % 4]!,
        false,
        false,
        i === 2 || i === 7 ? "hip" : i % 3 ? "rest" : "ready",
      );
    }
    return;
  }
  const a = -2.159,
    c = Math.cos(a),
    s = Math.sin(a);
  for (const [i, [u, v, heading, scale, coat]] of arrivals.entries()) {
    const [x, z] = promenadePoint(u, v);
    figure(
      yard,
      [x, 3.02, z],
      heading,
      scale,
      coat,
      navy,
      tones[i]!,
      false,
      false,
      i === 1 ? "hip" : i === 2 ? "ready" : "rest",
    );
  }
  // Bremerton, on the bench nearest the diagonal finger. Both piers
  // have a 0.525 m seat height. Leave the middle armrest clear.
  const seatU = -25.03,
    seatV = -13.99;
  seatedRider(
    yard,
    145 + c * seatU - s * seatV,
    a - 0.19,
    0.146,
    0x913c32,
    tones[0]!,
    37 + s * seatU + c * seatV,
    3,
  );
  // Reuse the local axes of the truss and landing in footFerries.
  // Stagger the pair between uprights on the downward 2.64/33 grade.
  const visitors = [
    [24.14, -2.76, 1.65, 0.99, 0xc89448, "rest"],
    [25.72, -2.07, 1.33, 1.049, 0x47617a, "rest"],
    [51.76, -2.43, 1.58, 0.94, 0x833940, "hip"],
    // The passenger's grip is .351 m forward and 1.096 m above
    // their boots. Place both hands on the top rail at y=4.08.
    [-27.91, -21.364, Math.PI, 0.985, 0x3d6064, "commuter"],
    // Two arrivals beside the yellow stripe on the lower apron.
    [77.8, -20.16, 1.43, 1.04, 0x28526a, "ready"],
    [78.64, -18.82, 1.79, 0.96, 0xb74b2a, "hip"],
  ] as const;
  for (const [i, [u, v, heading, size, coat, stance]] of visitors.entries()) {
    const deck =
      u > 61 ? 3 : 3 + 2.64 * Math.max(0, Math.min(1, (u - 12) / 33));
    figure(
      yard,
      [145 + u * c - v * s, deck, 37 + u * s + v * c],
      a + heading,
      size,
      coat,
      i === 1 ? 0x865430 : navy,
      tones[i % tones.length]!,
      false,
      false,
      stance,
    );
  }
  for (const [i, [u, v, heading]] of bremertonQueue.entries()) {
    const first = yard.vertices.length;
    const base: [number, number, number] = [
      145 + u * c - v * s,
      3.042,
      37 + u * s + v * c,
    ];
    // Only the central grip strip is raised above the apron.
    if (v < -19.12 || v > -17.04) base[1] = 3;
    const size = queueScale(i);
    figure(
      yard,
      base,
      a + heading,
      size,
      coats[(i * 5) % 7]!,
      i % 3 ? 0x281b14 : 0x856240,
      tones[i % 4]!,
      false,
      false,
      i === 10 || i === 6
        ? "phone"
        : i === 13
          ? "talk"
          : i === 8 || i === 3 || i === 11 || i === 12 || i === 14
            ? "hip"
            : i % 3
              ? "ready"
              : "rest",
    );
    const tag = yard.vertices[first + 9]!;
    const strap = 0x413326;
    const point = (
      x: number,
      y: number,
      z: number,
    ): [number, number, number] => [
      base[0] + size * (Math.cos(a + heading) * x - Math.sin(a + heading) * z),
      base[1] + size * y,
      base[2] + size * (Math.sin(a + heading) * x + Math.cos(a + heading) * z),
    ];
    queueLayers(yard, point, i, coats[(i * 5) % 7]!, tag, size);
    // The couple by the end post turn in toward one another. Rotate
    // the shoulders about the spine without moving either planted foot.
    if (i === 13 || i === 14 || i === 9) {
      for (let j = first; j < yard.vertices.length; j += 10) {
        const height = (yard.vertices[j + 1]! - base[1]) / size;
        const blend = Math.max(0, Math.min(1, (height - 0.78) / 0.58));
        const turn = (i === 13 ? -0.27 : i === 9 ? 0.31 : -0.21) * blend;
        const x = yard.vertices[j]! - base[0],
          z = yard.vertices[j + 2]! - base[2];
        const lean = (i === 13 ? 0.11 : i === 9 ? 0.12 : -0.046) * blend;
        yard.vertices[j] =
          base[0] + x * Math.cos(turn) - z * Math.sin(turn) + lean * c;
        yard.vertices[j + 2] =
          base[2] + z * Math.cos(turn) + x * Math.sin(turn) + lean * s;
        yard.vertices[j + 1] =
          yard.vertices[j + 1]! - lean * 0.63 * (x * c + z * s);
        const nx = yard.vertices[j + 3]!,
          nz = yard.vertices[j + 5]!;
        yard.vertices[j + 3] = nx * Math.cos(turn) - nz * Math.sin(turn);
        yard.vertices[j + 5] = nz * Math.cos(turn) + nx * Math.sin(turn);
      }
    }
    if (i !== 5 && i !== 8 && i !== 11 && i !== 12) continue;
    // Shoulder satchel shares the torso's animation tag. Let the
    // rider settle back onto the waist rail while keeping both feet set.
    const bag = yard.vertices.length;
    if (i === 5 || i === 8) {
      const canvas = i === 5 ? 0x303f52 : 0xc67832;
      const height = i === 5 ? 1.26 : 1.13;
      yard.rod(
        point(0, 0.92, -0.23),
        point(0, height, -0.186),
        0.188,
        canvas,
        9,
      );
      yard.rod(
        point(0, 0.97, -0.354),
        point(0, 1.084, -0.329),
        0.111,
        strap,
        8,
      );
      for (const side of [-1, 1]) {
        const x = side * 0.135;
        const shoulder = point(x, 1.465, 0.045);
        yard.rod(point(x, height, -0.21), shoulder, 0.036, strap);
        yard.rod(shoulder, point(x, 1.245, 0.17), 0.034, strap);
      }
      for (let j = bag; j < yard.vertices.length; j += 10)
        yard.vertices[j + 9] = tag;
      continue;
    }
    for (const side of [-1, 1]) {
      if (i === 11) {
        const shoulder = point(0.147, 1.46, 0.037);
        const chest = point(-0.013, 1.24, side * 0.186 + 0.038);
        yard.rod(shoulder, chest, 0.03, 0xe2c394);
        yard.rod(chest, point(-0.297, 0.92, side * 0.121), 0.03, 0xe2c394);
        continue;
      }
      yard.rod(
        point(0.16, 1.46, 0.04),
        point(0.33, 0.95, side * 0.16),
        0.023,
        strap,
      );
    }
    if (i === 11) {
      yard.rod(
        point(-0.297, 0.81, -0.13),
        point(-0.297, 0.81, 0.15),
        0.148,
        0x293a44,
        8,
      );
      for (let j = bag; j < yard.vertices.length; j += 10)
        yard.vertices[j + 9] = tag;
      continue;
    }
    yard.rod(
      point(0.326, 0.79, -0.125),
      point(0.326, 0.79, 0.155),
      0.147,
      0x97512e,
      8,
    );
    yard.rod(
      point(0.35, 0.887, -0.143),
      point(0.35, 0.887, 0.161),
      0.082,
      0x603d28,
      8,
    );
    for (let j = first; j < yard.vertices.length; j += 10) {
      const load = Math.min(
        1,
        Math.max(0, (yard.vertices[j + 1]! - base[1] - 0.1) / 0.76),
      );
      yard.vertices[j] = yard.vertices[j]! + load * (0.16 * s + 0.075 * c);
      yard.vertices[j + 2] =
        yard.vertices[j + 2]! + load * (-0.16 * c + 0.075 * s);
      if (j >= bag) yard.vertices[j + 9] = tag;
    }
    // Park the case outside the rider's leaning pose. It stays on
    // the apron while the shoulder bag follows the torso.
    if (i === 12) {
      const at = (x: number, y: number, z: number) =>
        point(-0.52 + x, y, z - 0.09);
      const shell = [
        [0.072, 0.04],
        [0.09, 0.89],
        [0.126, 1],
        [0.596, 1],
        [0.65, 0.86],
        [0.654, 0.04],
      ] as const;
      yard.skin(
        shell.map(([y, r]) =>
          Array.from({ length: 8 }, (_, j) => {
            const theta = (-j * Math.PI) / 4;
            const edge = (n: number) => Math.sign(n) * Math.sqrt(Math.abs(n));
            return at(
              0.204 * r * edge(Math.cos(theta)),
              y,
              0.14 * r * edge(Math.sin(theta)),
            );
          }),
        ),
        0xbb7838,
        surface.steel,
      );
      for (const side of [-1, 1]) {
        for (const end of [-1, 1])
          yard.rod(
            at(side * 0.144, 0, end * 0.09),
            at(side * 0.144, 0.104, end * 0.09),
            size * 0.047,
            navy,
          );
        yard.rod(
          at(side * 0.083, 0.625, -0.081),
          at(side * 0.083, 1.01, -0.081),
          0.015,
          0xabb1ad,
        );
      }
      yard.rod(at(-0.104, 1.01, -0.081), at(0.104, 1.01, -0.081), 0.028, navy);
    }
  }
}

// Shape the outer layers around the existing pose before shoulder
// turns and weight shifts. Each ring follows the rider's local axes.
function queueLayers(
  yard: Yard,
  point: (x: number, y: number, z: number) => [number, number, number],
  i: number,
  coat: number,
  tag: number,
  size: number,
) {
  const start = yard.vertices.length;
  function cloth(color: number, rings: [number, number, number, number][]) {
    yard.skin(
      rings.map(([y, w, d, z]) =>
        Array.from({ length: 8 }, (_, j) => {
          const t = (-j * Math.PI) / 4;
          return point(w * Math.cos(t), y, z + d * Math.sin(t));
        }),
      ),
      color,
      tag,
    );
  }
  if (i === 3 || i === 7 || i === 10 || i === 14) {
    const hem = i === 10 ? 0.47 : i === 7 ? 0.69 : 0.58;
    cloth(coat, [
      [hem, 0.274, 0.214, -0.02],
      [hem + 0.045, 0.282, 0.223, -0.018],
      [0.865, 0.251, 0.196, 0],
      [1.11, 0.209, 0.166, i === 10 ? 0.067 : 0.01],
      [1.34, 0.246, 0.175, i === 10 ? 0.148 : 0.042],
      [1.46, 0.146, 0.103, i === 10 ? 0.181 : 0.06],
    ]);
  }
  if (i === 5 || i === 11 || i === 13) {
    // The back of a shell bunches at the waist. A narrow fold runs
    // diagonally up the side seam to the underarm.
    cloth(coat, [
      [0.77, 0.218, 0.164, -0.009],
      [0.82, 0.252, 0.183, -0.016],
      [0.894, 0.229, 0.179, -0.016],
      [0.926, 0.245, 0.185, -0.009],
      [0.973, 0.216, 0.155, -0.006],
      [1.045, 0.228, 0.172, 0.005],
      [1.17, 0.219, 0.17, 0.036],
      [1.34, 0.244, 0.179, 0.058],
      [1.407, 0.225, 0.16, 0.048],
      [1.46, 0.15, 0.12, 0.065],
    ]);
    for (const side of [-1, 1]) {
      yard.rod(
        point(side * 0.139, 1.01, -0.113),
        point(side * 0.199, 1.18, -0.072),
        0.033 * size,
        coat,
      );
    }
  }
  if (i === 7 || i === 13) {
    cloth(coat, [
      [1.21, 0.084, 0.075, -0.109],
      [1.34, 0.19, 0.14, -0.105],
      [1.47, 0.193, 0.183, -0.053],
      [1.556, 0.135, 0.137, 0.019],
      [1.534, 0.09, 0.079, 0.035],
    ]);
  }
  if (i === 11 || i === 13 || i === 4) {
    const knit = i === 13 ? 0xb96432 : i === 4 ? 0x244353 : 0xe0d1ad;
    cloth(knit, [
      [1.65, 0.119, 0.147, 0.081],
      [1.694, 0.131, 0.151, 0.078],
      [1.724, 0.118, 0.137, 0.074],
      [1.797, 0.089, 0.097, 0.044],
      [1.841, 0.007, 0.008, 0.029],
    ]);
  }
  if (i === 14 || i === 9) {
    const scarf = i === 14 ? 0xd6b387 : 0x902e31;
    cloth(scarf, [
      [1.384, 0.173, 0.155, 0.06],
      [1.462, 0.196, 0.18, 0.056],
      [1.537, 0.138, 0.141, 0.037],
    ]);
    yard.rod(
      point(0.08, 1.464, 0.19),
      point(0.111, 1.047, 0.171),
      0.063 * size,
      scarf,
    );
  }
  for (let j = start + 9; j < yard.vertices.length; j += 10)
    yard.vertices[j] = tag;
}

// Seated silhouettes use the actual seat top and footwell of the
// terminal benches. Build bent limbs directly, without a standing rig.
function seatedRider(
  { rod, skin }: Yard,
  x: number,
  turn: number,
  lean: number,
  coat: number,
  tone: number,
  z = -4361.53,
  deck = 3.295,
) {
  type Point = [number, number, number];
  const c = Math.cos(turn),
    s = Math.sin(turn);
  const at = (side: number, y: number, front: number): Point => [
    x + c * side + s * front,
    deck + y,
    z + s * side - c * front,
  ];
  type Ring = [number, number, number, number];
  const profile = (rings: Ring[], paint: number) =>
    skin(
      rings.map(([y, w, d, f]) =>
        Array.from({ length: 8 }, (_, j) =>
          at(
            w * Math.cos((j * Math.PI) / 4),
            y,
            f + d * Math.sin((j * Math.PI) / 4),
          ),
        ),
      ),
      paint,
      0,
    );
  for (const k of [-1, 1]) {
    const knee = at(k * 0.15, 0.52, 0.44);
    const ankle = at(k * 0.145, 0.102, 0.41 + k * 0.065);
    rod(at(k * 0.1, 0.54, 0), knee, 0.106, navy);
    rod(knee, ankle, 0.082, navy);
    rod(
      at(k * 0.145, 0.074, 0.37 + k * 0.065),
      at(k * 0.14, 0.07, 0.595 + k * 0.065),
      0.068,
      0x292627,
    );
    const elbow = at(k * 0.217, 0.76, 0.13 + lean);
    rod(at(k * 0.176, 1.07, lean), elbow, 0.079, coat);
    const wrist = at(k * 0.096, 0.681, 0.373 + lean * 0.24);
    rod(elbow, wrist, 0.067, coat);
    rod(wrist, at(k * 0.041, 0.67, 0.431 + lean * 0.24), 0.049, tone);
  }
  profile(
    [
      [0.526, 0.21, 0.17, 0],
      [0.72, 0.22, 0.172, lean * 0.43],
      [1.04, 0.24, 0.16, lean],
      [1.146, 0.149, 0.108, lean],
      [1.17, 0.075, 0.086, lean + 0.018],
    ],
    coat,
  );
  profile(
    [
      [1.14, 0.073, 0.073, lean + 0.056],
      [1.197, 0.086, 0.106, lean + 0.09],
      [1.303, 0.097, 0.102, lean + 0.067],
    ],
    tone,
  );
  profile(
    [
      [1.264, 0.106, 0.111, lean + 0.038],
      [1.358, 0.109, 0.113, lean + 0.065],
      [1.411, 0.03, 0.045, lean + 0.074],
      [1.417, 0, 0, lean + 0.071],
    ],
    0x342723,
  );
}

// Use the local deck heights of the floating pier and trestle. Keep
// groups in the queue and one attendant outside its running width.
export function fastVisitors(yard: Yard, port: "kingston" | "southworth") {
  const king = port === "kingston";
  const a = king ? Math.atan2(117.19, 33.74) : Math.atan2(-127.62, 104.49);
  const c = Math.cos(a),
    s = Math.sin(a);
  const coats = [0x343a46, 0x854836, 0x305356, 0xcaa873, 0x323237, 0x496283];
  const positions = king
    ? kingstonQueue
    : [
        [-12.2, 1.83],
        [-46.8, 9],
        [-48.3, 9.35],
        [-49, 8.5],
        [-50.5, 8.45],
        [-52.9, 9.43],
        [-53.7, 8.9],
        [-58.3, 8.74],
        [-59.3, 9.2],
        [-63.2, 8.86],
      ];
  positions.forEach(([u = 0, v = 0, heading, coat], i) => {
    const x = (king ? 9749.41 : 9716.51) + u * c - v * s;
    const z = (king ? -25791.14 : 5451.62) + u * s + v * c;
    figure(
      yard,
      [x, king ? 1.61 : i === 0 ? 3.585 : 3.72, z],
      a + (heading ?? -Math.PI / 2 + 0.51 * Math.sin(i * 5.11)),
      0.97 + 0.075 * Math.sin(i * 2.35),
      coat ?? (i ? coats[i % 6]! : 0xd27326),
      navy,
      i % 3 ? 0xcc916b : 0x825643,
      !i,
      !i,
      king && i === 8 ? "commuter" : i % 2 ? "rest" : "hip",
    );
  });
}
