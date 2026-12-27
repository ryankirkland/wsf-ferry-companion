import { avenuePoint } from "./alaskan";
import { deckEdge } from "./ends";
import { surface, type shipyard } from "./shipyard";
type V = [number, number, number];
type Yard = ReturnType<typeof shipyard>;
const navy = 0x182436,
  boot = 0x262526,
  tape = 0xdde5c4;

// Local axes follow each person's stance. Arms terminate on a rail or
// at a jacket pocket. Keep figures out of the two fixed camera positions.
function figure(
  { rod, skin, vertices }: Yard,
  base: V,
  angle: number,
  scale: number,
  coat: number,
  hair: number,
  skinTone: number,
  watch = false,
  radio = false,
  stance: "ready" | "rest" | "hip" = "ready",
) {
  const first = vertices.length;
  const c = Math.cos(angle),
    s = Math.sin(angle);
  function at(x: number, y: number, z: number): V {
    return [
      base[0] + scale * (c * x - s * z),
      base[1] + y * scale,
      base[2] + scale * (s * x + c * z),
    ];
  }
  function body(sections: [number, number, number, number][], paint: number) {
    skin(
      sections.map(([y, w, d, z]) =>
        Array.from({ length: 10 }, (_, j) => {
          const a = (-j * Math.PI) / 5;
          return at(w * Math.cos(a), y, z + d * Math.sin(a));
        }),
      ),
      paint,
      0,
    );
  }
  const shift = 0.026 * Math.sin(angle * 7);
  for (const k of [-1, 1]) {
    const legStart = vertices.length;
    const x = k * (stance === "hip" ? 0.172 : 0.124) + shift,
      z = k * (stance === "rest" ? -0.104 : 0.065);
    rod(
      at(x, 0.073, z - 0.04),
      at(x + 0.024 * k, 0.058, z + 0.16),
      scale * 0.072,
      boot,
    );
    rod(at(x, 0.1, z), at(k * 0.1, 0.5, z + 0.036), scale * 0.087, navy, 8);
    rod(
      at(k * 0.1, 0.5, z + 0.036),
      at(k * 0.094, 0.92, 0),
      scale * 0.106,
      navy,
      8,
    );
    if (watch)
      for (let i = legStart + 9; i < vertices.length; i += 10)
        vertices[i] = k < 0 ? surface.leftLeg : surface.rightLeg;
    const hip = stance === "hip" && k === 1;
    const down = stance === "rest" && (!radio || k === -1);
    const elbow = hip
      ? at(0.392, 1.17, -0.014)
      : at(0.247 * k, 1.146, down ? -0.032 : 0.092);
    rod(at(k * 0.187, 1.398, 0.048), elbow, 0.083 * scale, coat, 8);
    const raised = k === 1 && (radio || (!watch && angle < -0.8));
    const hand = hip
      ? at(0.207, 1, 0.114)
      : down
        ? at(k * 0.26, 0.871, 0.064)
        : at(
            k * 0.16,
            raised ? 1.48 : watch ? 1.09 : 1.04,
            raised ? 0.207 : watch ? 0.359 : 0.207,
          );
    const armStart = vertices.length;
    if (raised && radio) rod(hand, at(0.157, 1.64, 0.207), 0.035 * scale, boot);
    rod(elbow, hand, 0.067 * scale, coat, 8);
    rod(
      hand,
      hip
        ? at(0.181, 0.954, 0.146)
        : down
          ? at(k * 0.25, 0.794, 0.093)
          : at(
              k * 0.144,
              raised ? 1.55 : watch ? 1.085 : 1.041,
              raised ? 0.24 : watch ? 0.414 : 0.24,
            ),
      scale * 0.048,
      skinTone,
    );
    if (watch && raised && radio) {
      for (let i = armStart + 9; i < vertices.length; i += 10)
        vertices[i] = surface.handset;
    }
  }
  body(
    [
      [0.816, 0.159, 0.119, 0],
      [0.87, 0.213, 0.15, 0],
      [1.12, 0.187, 0.14, 0.015],
      [1.38, 0.236, 0.153, 0.05],
      [1.46, 0.18, 0.118, 0.06],
      [1.49, 0.084, 0.1, 0.066],
    ],
    coat,
  );
  rod(at(0, 1.454, 0.066), at(0, 1.568, 0.09), scale * 0.074, skinTone, 9);
  body(
    [
      [1.526, 0.055, 0.074, 0.121],
      [1.58, 0.094, 0.107, 0.104],
      [1.661, 0.102, 0.12, 0.1],
      [1.71, 0.088, 0.09, 0.087],
      [1.746, 0.01, 0.01, 0.083],
    ],
    skinTone,
  );
  body(
    [
      [1.618, 0.099, 0.076, 0.044],
      [1.679, 0.11, 0.129, 0.086],
      [1.737, 0.089, 0.103, 0.084],
      [1.766, 0.003, 0.002, 0.085],
    ],
    hair,
  );
  if (watch) {
    body(
      [
        [0.88, 0.22, 0.158, 0.0],
        [1.22, 0.22, 0.165, 0.044],
        [1.4, 0.239, 0.162, 0.056],
        [1.45, 0.153, 0.136, 0.06],
      ],
      0xe88820,
    );
    for (const y of [0.99, 1.098])
      body(
        [
          [y, 0.223, 0.169, 0.026],
          [y + 0.041, 0.223, 0.169, 0.028],
        ],
        tape,
      );
    for (const k of [-1, 1])
      rod(
        at(k * 0.122, 1.12, -0.102),
        at(k * 0.14, 1.42, -0.072),
        0.027 * scale,
        tape,
      );
    // Cap crown, ear protectors and belt-mounted VHF pouch.
    body(
      [
        [1.679, 0.114, 0.129, 0.086],
        [1.75, 0.103, 0.112, 0.086],
        [1.783, 0.062, 0.071, 0.086],
      ],
      navy,
    );
    for (const k of [-1, 1]) {
      rod(
        at(k * 0.104, 1.611, 0.079),
        at(k * 0.108, 1.673, 0.074),
        0.034 * scale,
        boot,
      );
      rod(
        at(k * 0.145, 1.09, 0.16),
        at(k * 0.135, 1.38, 0.197),
        0.018 * scale,
        tape,
      );
    }
    rod(at(-0.217, 0.88, 0.028), at(-0.218, 1.023, 0.029), 0.061 * scale, boot);
    rod(at(-0.247, 1, 0.028), at(-0.256, 1.164, 0.025), 0.009 * scale, boot);
    rod(at(0, 1.682, 0.103), at(0, 1.701, 0.24), 0.048 * scale, navy);
    for (let i = first + 9; i < vertices.length; i += 10)
      if (vertices[i] === surface.steel || vertices[i] === surface.enamel)
        vertices[i] = surface.watch;
  }
}
export function riders(yard: Yard) {
  figure(
    yard,
    [-5.62, 2.93, 47.26],
    0.69,
    1.021,
    navy,
    navy,
    0xab795c,
    true,
    true,
  );
  figure(
    yard,
    [5.37, 2.93, -47.16],
    3.83159,
    0.986,
    navy,
    navy,
    0xe0b090,
    true,
    true,
    "rest",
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
  // Small groups on the outer wings, clear of the ring and the
  // forward camera sightline. Keep the inboard boarding path free.
  for (const [x, end, setback, angle, scale, coat, tone] of [
    [-8.43, 1, 0.77, -0.28, 1.05, 0x3c4d57, 0xd4a67a],
    [-9.19, 1, 0.86, 0.42, 0.94, 0xb27243, 0xbd825e],
    [-9.33, 1, 1.75, 2.2, 0.99, 0x282c30, 0x956449],
    [9.66, 1, 1.77, -0.42, 1, 0x723d43, 0xc58b66],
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
    attendant(21467, 3.55, -4456.24, 1.8, "hip");
    attendant(21478, 3.55, -4443.97, 1.42, "rest");
    attendant(21483, 3.55, -4512.3, 0.91, "rest");
  } else {
    for (const [u, v] of [
      [-5, 6.64],
      [-7, -6.5],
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
      [21296, -4882, 3],
      [21319, -4884, 2],
      [21345, -4882, 4],
      [21373, -4883, 2],
      [21381, -4919, 3],
      [21337, -4918, 2],
      [21307, -4917, 4],
    ] as const) {
      for (let i = 0; i < count; i++) {
        const angle = i * 2.1 + x;
        figure(
          yard,
          [x + i * 0.91, 3.35, z + 0.56 * Math.cos(angle)],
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
        [-42, 8, Math.atan2(41, 28), 2, 12],
        [-42, 8, Math.atan2(41, 28), 3, 27],
        [-42, 8, Math.atan2(41, 28), 2, 40],
        [-14, 59, Math.atan2(74, -77), 3, 14],
        [-14, 59, Math.atan2(74, -77), 2, 52],
      ] as const);
  for (const [x, z, heading, count, start = 0] of groups) {
    for (let j = 0; j < count; j++) {
      const id = Math.abs(Math.floor(z)) + j;
      const u = start + j * 0.89,
        v = 0.94 + 0.21 * Math.cos(id * 1.98);
      figure(
        yard,
        [
          x + u * Math.cos(heading) - v * Math.sin(heading),
          seattle ? 3.23 : 3.35,
          z + u * Math.sin(heading) + v * Math.cos(heading),
        ],
        heading - Math.PI + 0.47 * Math.sin(id),
        0.96 + 0.08 * Math.cos(id),
        coats[id % 7]!,
        j ? navy : 0x745340,
        tones[id % 4]!,
      );
    }
  }
  const a = seattle ? 0 : -2.159,
    c = Math.cos(a),
    s = Math.sin(a);
  for (let i = 0; i < 19; i++) {
    const u = seattle ? -48 + i * 4.4 : -17 + i * 1.31;
    const v = seattle
      ? 13 + 3 * Math.sin(i * 5.2)
      : -18 + 1.56 * Math.cos(i * 2.13);
    const x = (seattle ? 21547 : 145) + u * c - v * s;
    const z = (seattle ? -4382 : 37) + u * s + v * c;
    const angle = a + (seattle ? 0 : Math.PI) + 0.84 * Math.sin(i * 1.6);
    figure(
      yard,
      [x, seattle ? 3.295 : 3, z],
      angle,
      0.96 + 0.092 * Math.sin(i * 4.2),
      coats[(i * 5) % 7]!,
      i % 3 ? 0x281b14 : 0x856240,
      tones[i % 4]!,
    );
  }
}
