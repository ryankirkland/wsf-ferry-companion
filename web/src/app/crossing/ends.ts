import { shipyard, surface } from "./shipyard";
type Yard = ReturnType<typeof shipyard>;
const white = 0xf7f5ed,
  green = 0x006141,
  yellow = 0xd59b30;

// Carry the salon out under each wheelhouse. The four angled panes on
// each return have their own plane of reflection and continuous reveals.
export function observationBay({ loft, plate, quad, rod }: Yard, end: number) {
  function bay(y: number, h: number, over: number, paint: number) {
    const near: [number, number, number, number] = [
      27.49 * end,
      9.9 + over,
      y,
      y + h,
    ];
    const far: [number, number, number, number] = [
      (31.3 + over) * end,
      4.32 + over,
      y,
      y + h,
    ];
    loft(end > 0 ? [near, far] : [far, near], paint);
  }
  bay(9.2, 2.81, 0, white);
  bay(11.99, 0.24, 0.28, white);
  bay(12.23, 0.12, 0.28, green);
  // The front of the observation salon bows outward. Run each
  // mullion from the sill to a gently cambered brow, carrying the
  // individual pane normals around the curve.
  const front = (u: number, y: number): [number, number, number] => [
    u,
    y,
    end * (31.35 + 0.36 * (1 - (u / 4.32) ** 2) + 0.12 * (y - 10.125)),
  ];
  const frame = (u: number) => front(u, 11.63 - 0.12 * (u / 4.32) ** 2);
  for (let i = -3; i <= 3; i++) {
    const left = (i - 0.5) * 1.23 * end,
      right = (i + 0.5) * 1.23 * end;
    const a = left + end * 0.059,
      b = right - end * 0.059;
    quad(
      front(a, 10.125),
      front(b, 10.125),
      front(b, 11.495),
      front(a, 11.495),
      0x294551,
      surface.glass,
    );
    rod(front(left, 10.06), frame(left), 0.081, white, 8);
    rod(frame(left), frame(right), 0.085, white, 8);
    rod(front(left, 10.125), front(right, 10.125), 0.078, white, 8);
    // Close both edges of the curved wall against the straight core.
    for (const y of [10.125, 11.495]) {
      const h = y < 11 ? 9.21 : 12.02;
      const [start, finish] =
        y < 11 ? ([right, left] as const) : ([left, right] as const);
      quad(
        front(start, y),
        front(finish, y),
        [finish, h, 31.29 * end],
        [start, h, 31.29 * end],
        white,
      );
    }
  }
  rod(front(end * 4.305, 10.06), frame(end * 4.305), 0.081, white, 8);
  for (const side of [-1, 1]) {
    const u = side * 4.305;
    const [a, b] =
      side === end ? ([11.495, 10.125] as const) : ([10.125, 11.495] as const);
    quad(
      front(u, a),
      front(u, b),
      [u, b, 31.29 * end],
      [u, a, 31.29 * end],
      white,
    );
  }
  // Return the deckhead over each recessed launch. The curved knee
  // supports the outboard lip beyond the end of the cabin.
  const x = end * 10.8;
  // The roof runs from the wheelhouse wall down toward the rail.
  // Its four lights face forward across the angled observation bay.
  const roof = (u: number, t: number, offset = 0): [number, number, number] => [
    end * u,
    13.46 - 0.067 * (u - 4) - 0.69 * t - 0.35 * t * t + offset,
    end * (27.58 + 4.56 * t),
  ];
  for (let i = 0; i < 12; i++) {
    const a = i / 12,
      b = (i + 1) / 12;
    const rim = (u: number, t: number): [number, number, number] => [
      end * u,
      11.82,
      end * (27.58 + 4.56 * t),
    ];
    quad(roof(4, a), roof(4, b), roof(10.94, b), roof(10.94, a), white);
    quad(rim(10.94, a), roof(10.94, a), roof(10.94, b), rim(10.94, b), white);
    quad(rim(4, b), roof(4, b), roof(4, a), rim(4, a), white);
    quad(rim(4, a), rim(10.94, a), rim(10.94, b), rim(4, b), 0xb6b9b3);
  }
  for (const t of [0, 1]) {
    const a = t ? 4 : 10.94,
      b = t ? 10.94 : 4;
    quad(
      [end * a, 11.82, end * (27.58 + 4.56 * t)],
      [end * b, 11.82, end * (27.58 + 4.56 * t)],
      roof(b, t),
      roof(a, t),
      white,
    );
  }
  for (let j = 0; j < 4; j++) {
    const u = 4.53 + j * 1.46;
    const a = roof(u, 0.43, 0.037),
      b = roof(u, 0.89, 0.037),
      c = roof(u + 1.23, 0.89, 0.037),
      d = roof(u + 1.23, 0.43, 0.037);
    quad(a, b, c, d, 0x253c42, surface.glass);
    for (const [p, q] of [
      [a, b],
      [b, c],
      [c, d],
      [d, a],
    ] as const)
      rod(p, q, 0.043, 0xb7bbb3, 8);
  }
  // Wrap the aft edge into the salon and carry the lower coaming
  // under the launch. The opening stays clear of the moving davits.
  plate(end * 10.48, 10.56, end * 27.54, 0.92, 2.58, 0.17, white);
  // Leave the sill flush at the sliding passenger gate.
  for (const [start, stop] of [
    [27.51, 27.9],
    [31.62, 33.03],
  ] as const) {
    const station = (end * (start + stop)) / 2;
    plate(end * 10.48, 9.41, station, 0.88, 0.36, stop - start, white);
    plate(end * 10.48, 9.608, station, 0.91, 0.045, stop - start, green);
  }
  const knee = (k: number): [number, number, number] => {
    const angle = (k * Math.PI) / 18;
    return [
      x,
      10.89 + 0.99 * Math.cos(angle),
      end * (31.98 + 0.99 * Math.sin(angle)),
    ];
  };
  for (let j = 0; j < 9; j++) {
    const a = knee(j),
      b = knee(j + 1);
    rod(a, b, 0.145, white, 10);
    const lip = (point: [number, number, number]): [number, number, number] => [
      point[0],
      point[1] + 0.35,
      point[2] + end * 0.14,
    ];
    quad(a, lip(a), lip(b), b, white);
    rod(lip(a), lip(b), 0.074, white, 8);
  }
  plate(x, 10.07, end * 33.03, 0.24, 1.79, 0.31, white);
  for (const side of [-1, 1]) {
    const point = (t: number, y: number): [number, number, number] => [
      side * (4.34 + 5.58 * t),
      y,
      end * (31.33 - 3.81 * t),
    ];
    for (let i = 0; i < 4; i++) {
      const a = (i + 0.05) / 4,
        b = (i + 0.95) / 4;
      const left = side === end ? a : b,
        right = a + b - left;
      quad(
        point(left, 10.125),
        point(right, 10.125),
        point(right, 11.495),
        point(left, 11.495),
        0x294551,
        surface.glass,
      );
    }
    plate(side * 3.81, 11.86, end * 32.3, 0.21, 0.32, 2.41, white);
  }
}

// One outboard lane rises to the mezzanine at each end. Leave the
// opposite side open for the watch station and main deck traffic.
export function mezzanine({ loft, rod, plate }: Yard, end: number) {
  // Haunched header steps down over the inner edge of the ramp.
  plate(end * 7.96, 7.55, end * 33.63, 6.48, 0.63, 0.77, white);
  rod(
    [end * 4.78, 7.37, end * 33.86],
    [end * 1.42, 7.94, end * 33.86],
    0.15,
    white,
  );
  plate(end * 7.96, 7.26, end * 34.02, 6.48, 0.12, 0.15, 0x848a84);
  const x = end * 8.03;
  const top: [number, number, number, number] = [31 * end, 1.47, 5.22, 5.475];
  const foot: [number, number, number, number] = [43 * end, 1.47, 2.77, 2.93];
  loft(end > 0 ? [top, foot] : [foot, top], 0x535956, 0, x);
  for (const side of [-1, 1]) {
    const edge = (t: number, h: number): [number, number, number] => [
      x + side * 1.4,
      5.475 - 2.545 * t + h,
      (31 + 12 * t) * end,
    ];
    for (const h of [0.065, 0.55, 1.02])
      rod(edge(0, h), edge(1, h), h < 0.1 ? 0.092 : 0.039, yellow);
    for (let i = 0; i <= 9; i++)
      rod(edge(i / 9, 0), edge(i / 9, 1.02), 0.041, yellow);
    for (const t of [0.25, 0.52, 0.79]) {
      const h = edge(t, 0)[1] - 3.1;
      plate(
        x + side * 1.32,
        2.92 + h / 2,
        (31 + 12 * t) * end,
        0.16,
        h,
        0.24,
        white,
      );
    }
  }
}

// Unequal headroom across the vehicle opening, boxed girders, weather housings.
export function endHardware({ plate, rod, quad }: Yard, end: number) {
  const light = 0xcbd0c9;
  // Overhead service runs return into the crossbeam over the outer lanes.
  for (const side of [-1, 1]) {
    const x = side * 8.97;
    for (const [offset, paint] of [
      [0, 0x9b4833],
      [0.2, 0x777f7d],
    ] as const) {
      rod(
        [x + offset, 7.04, 30 * end],
        [x + offset, 7.04, 36.75 * end],
        0.083,
        paint,
        10,
      );
      rod(
        [x + offset, 7.04, 36.75 * end],
        [x + offset, 7.28, 36.75 * end],
        0.083,
        paint,
        10,
      );
    }
    for (let i = 0; i < 4; i++) {
      const z = end * (31.41 + i * 1.41);
      plate(x + 0.1, 7.43, z, 0.54, 1.03, 0.094, 0x687570);
    }
    const at = side * 9.85;
    plate(at, 6.67, 36.82 * end, 0.64, 1.22, 0.32, 0x93402a);
    plate(at, 6.67, 37 * end, 0.51, 0.98, 0.063, 0xb64a2f);
    plate(at, 6.88, 37.045 * end, 0.27, 0.15, 0.025, 0xeadbc4);
    plate(at + side * 0.19, 6.56, 37.05 * end, 0.041, 0.16, 0.052, light);
  }
  for (const side of [-1, 1]) {
    const z = end * (deckEdge(8.37) + 0.04);
    const x = side * 8.37;
    plate(x, 8.39, z, 0.52, 0.34, 0.19, 0x5e6967);
    plate(x, 8.37, z + end * 0.105, 0.41, 0.22, 0.04, 0xeee0b0);
    rod([side * 9.6, 7.32, z], [side * 10.98, 6.2, end * 37.56], 0.14, light);
    for (const h of [5.31, 5.48, 5.65]) {
      rod(
        [side * 11.05, h, end * 31],
        [side * 11.05, h, end * 35.7],
        0.052,
        light,
      );
    }
    for (const u of [37.2, 39.63]) {
      const at = side * (11.86 - (u - 36) * 0.198);
      plate(at, 3.19, u * end, 0.29, 0.41, 0.61, 0x536260);
      plate(at + side * 0.15, 3.2, u * end, 0.11, 0.24, 0.42, 0x273132);
    }
  }
  const face = (x: number, y: number): [number, number, number] => [
    end * x,
    y,
    end * (deckEdge(x) + 0.006),
  ];
  // Match the wing stations so the girder remains flush along the bend.
  let x = 1.2;
  const bottom = (x: number) => 7.81 - (0.57 * (x - 1.2)) / 3.6;
  for (let i = 0; i <= 5; i++) {
    const next = 2.4 + 0.48 * i;
    const a = face(x, bottom(x)),
      b = face(next, bottom(next));
    quad(a, b, face(next, 8.31), face(x, 8.31), white);
    rod(a, b, 0.057, light);
    x = next;
  }
  plate(end * 1.84, 8.37, end * 34.026, 1.05, 0.27, 0.067, 0xb9954a);
}

// The observation deck projects farther over the outer lanes. Build its
// face, soffit, walking surface and toe rail from the same curved edge.
export function deckEdge(x: number) {
  const t = Math.min(1, Math.max(0, (Math.abs(x) - 2.4) / 6.8));
  return 34 + 3.32 * t * t * (3 - 2 * t);
}
export function deckWings({ rod, quad }: Yard, end: number) {
  for (const side of [-1, 1]) {
    for (let i = 0; i < 18; i++) {
      const x0 = side * (2.4 + i * 0.48),
        x1 = x0 + side * 0.48;
      const a = end === side ? x0 : x1,
        b = end === side ? x1 : x0;
      const point = (
        x: number,
        y: number,
        front = true,
      ): [number, number, number] => [
        x,
        y,
        end * (front ? deckEdge(x) : 33.98),
      ];
      const bottom = (x: number) =>
        7.81 - 0.58 * Math.min(1, (Math.abs(x) - 2.4) / 2.45);
      quad(
        point(a, bottom(a)),
        point(b, bottom(b)),
        point(b, 9.2),
        point(a, 9.2),
        white,
      );
      quad(
        point(a, 9.2),
        point(b, 9.2),
        point(b, 9.2, false),
        point(a, 9.2, false),
        0x717a7b,
        surface.deck,
      );
      quad(
        point(a, bottom(a), false),
        point(b, bottom(b), false),
        point(b, bottom(b)),
        point(a, bottom(a)),
        0x989c94,
      );
      if (i === 17) {
        const y = bottom(x1);
        const forward = side === end;
        quad(
          point(x1, y, forward),
          point(x1, y, !forward),
          point(x1, 9.2, !forward),
          point(x1, 9.2, forward),
          white,
        );
      }
      if (i % 4 === 1)
        rod(
          point(x0, bottom(x0) - 0.055, false),
          point(x0, bottom(x0) - 0.055),
          0.096,
          0x777f7b,
        );
    }
    const x = side * 10.61,
      last = deckEdge(x) - 0.24;
    for (let i = 1; i <= 2; i++)
      rod(
        [x, 9.2, end * (33.76 + 1.66 * i)],
        [x, 10.24, end * (33.76 + 1.66 * i)],
        0.04,
        white,
      );
    for (let i = 0; i < 4; i++) {
      const h = 9.46 + i * 0.26;
      rod(
        [x, h, end * 33.76],
        [x, h, end * last],
        i === 3 ? 0.046 : 0.027,
        i === 3 ? green : white,
      );
    }
    rod(
      [side * 10.98, 7.35, end * 36.91],
      [side * 10.7, 3, end * 39.5],
      0.125,
      white,
    );
  }
}

// Use the 4.6 m centre casing for all the service fittings. Keep the
// vehicle lanes on either side open through to the opposite apron.
export function deckCasing({ plate, rod }: Yard, end: number) {
  const steel = 0x9da8a5;
  plate(0, 5.34, end * 28.02, 4.6, 4.87, 0.065, 0xc8ceca);
  plate(0, 3.41, end * 28.06, 4.6, 0.98, 0.036, green);
  for (const s of [-1, 1]) {
    const x = s * 1.41;
    plate(x, 5.96, end * 28.068, 1.24, 1.04, 0.063, 0x213038);
    for (let j = 0; j < 8; j++)
      plate(x, 5.52 + j * 0.124, end * 28.116, 1.21, 0.052, 0.073, steel);
    for (const h of [5.42, 6.51])
      plate(x, h, end * 28.12, 1.36, 0.084, 0.15, white);
    for (const u of [0.78, 2.05])
      plate(s * u, 5.95, end * 28.141, 0.078, 1.17, 0.13, white);
    for (const h of [6.98, 7.18]) {
      rod(
        [0, h, end * 28.128],
        [s * 2.334, h, end * 28.128],
        0.061,
        h > 7 ? steel : 0x9d3924,
      );
      rod(
        [s * 2.334, h, end * 28.128],
        [s * 2.334, h, end * 23.8],
        0.061,
        h > 7 ? steel : 0x9d3924,
      );
    }
    for (const u of [0.67, 1.84])
      plate(s * u, 7.08, end * 28.16, 0.07, 0.47, 0.12, 0x485053);
    rod(
      [s * 2.21, 2.93, end * 28.13],
      [s * 2.21, 5.11, end * 28.13],
      0.084,
      yellow,
    );
  }
  plate(0, 4.08, end * 28.1, 1.18, 2.32, 0.11, 0x485457);
  plate(0, 4.08, end * 28.17, 1.06, 2.23, 0.055, 0xd3d9d2);
  plate(0, 4.64, end * 28.207, 0.41, 0.54, 0.031, 0x2e4146);
  plate(0.39, 4.02, end * 28.245, 0.18, 0.045, 0.113, steel);
  plate(0, 5.6, end * 28.138, 0.78, 0.34, 0.17, green);
  plate(0, 5.62, end * 28.23, 0.48, 0.082, 0.036, white);
  plate(0, 6.76, end * 28.19, 1.34, 0.12, 0.33, steel);
  plate(0, 6.704, end * 28.24, 1.22, 0.084, 0.21, 0xfff1d3, surface.fixture);
}
