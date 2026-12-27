import { shipyard, surface as m } from "./shipyard";
type Yard = ReturnType<typeof shipyard>;
const glass = 0x294551,
  black = 0x11191c,
  dark = 0x192427,
  rail = 0xdde3df;
export function car(
  { plate, rod, skin, vertices }: Yard,
  x: number,
  z: number,
  body: number,
  suv: boolean,
  pickup = false,
) {
  const first = vertices.length;
  // Both ends unload in the same direction.
  const y = (suv ? 3.735 : 3.57) + 0.014 * (body % 6);
  // Rounded horizontal sections from rocker panel to roof crown.
  // Keep the long axis in vessel coordinates even for the stern row.
  function ring(h: number, w: number, l: number, r: number, shift = 0) {
    return Array.from({ length: 20 }, (_, i): [number, number, number] => {
      const quadrant = Math.floor(i / 5);
      // Bow the previously straight spans between corner arcs. The
      // center samples give the windscreen and roof a curved highlight.
      if (i % 5 === 4) {
        const rise = h > 0.32 && h < 0.97 ? 0.034 : 0;
        if (quadrant % 2 === 0)
          return [
            x,
            y + h + rise,
            z +
              shift +
              (quadrant === 0 ? -1 : 1) * (l + Math.min(0.049, l * 0.086)),
          ];
        return [
          x + (quadrant === 1 ? -1 : 1) * (w + Math.min(0.022, w * 0.046)),
          y + h,
          z + shift,
        ];
      }
      const theta = (quadrant + (i % 5) / 3) * Math.PI * 0.5;
      return [
        x +
          (quadrant === 0 || quadrant === 3 ? w - r : r - w) +
          Math.cos(theta) * r,
        y + h,
        z + shift + (quadrant < 2 ? r - l : l - r) - Math.sin(theta) * r,
      ];
    });
  }
  const waist = ring(0.32, 0.86, suv ? 1.97 : 1.68, 0.27);
  skin(
    [
      ring(-0.31, 0.79, 2.19, 0.28),
      ring(-0.25, 0.887, 2.302, 0.315),
      ring(0.045, 0.926, 2.343, 0.337),
      ring(0.18, 0.902, 2.286, 0.34),
      ring(0.246, 0.885, 2.14, 0.34),
      waist,
    ],
    body,
    m.clearcoat,
  );
  const cabStart = vertices.length;
  const top = ring(suv ? 0.97 : 0.875, 0.735, suv ? 1.57 : 1.06, 0.294, -0.198);
  const panels = [
    waist,
    ring(0.42, 0.843, suv ? 1.933 : 1.61, 0.295, -0.038),
    ring(suv ? 0.716 : 0.642, 0.815, suv ? 1.793 : 1.36, 0.334, -0.124),
    top,
  ];
  skin(panels, 0x182936 + (body % 5) * 0x09100c, m.windshield);
  // Carry cabin coordinates in the two unused paint channels of
  // this glass. These stay attached through the subsequent body fit.
  for (let i = cabStart; i < vertices.length; i += 10) {
    vertices[i + 6] = vertices[i]! - x;
    vertices[i + 8] =
      (vertices[i + 1]! - y - 0.32) / ((suv ? 0.97 : 0.875) - 0.32);
    vertices[i + 9] = m.cabGlass;
  }
  const crown = suv ? 1.086 : 0.988;
  skin(
    [
      top,
      ring(crown - 0.068, 0.701, suv ? 1.52 : 0.997, 0.26, -0.2),
      ring(crown - 0.014, 0.585, suv ? 1.41 : 0.862, 0.214, -0.2),
      ring(crown, 0.36, suv ? 0.89 : 0.65, 0.166, -0.2),
      ring(crown + 0.008, 0.001, 0.001, 0.0004, -0.2),
    ],
    body,
    m.clearcoat,
  );
  // Follow the same curved samples as the glass, including the
  // compressed rear of the pickup. Straight chords cut into the cab.
  for (const edge of [1, 7, 9, 11, 17, 19]) {
    const post = edge % 10 === 9;
    for (let k = 1; k < panels.length; k++) {
      rod(
        panels[k - 1]![edge]!,
        panels[k]![edge]!,
        post ? 0.066 : edge < 9 ? 0.089 : 0.052,
        post ? black : body,
        7,
      );
    }
  }
  for (const side of [-1, 1]) {
    const rear = side === 1 ? 0 : 8,
      front = side === 1 ? 18 : 10;
    for (const panel of [waist, top]) {
      const mid = panel[side === 1 ? 19 : 9]!;
      for (const end of [rear, front]) rod(mid, panel[end]!, 0.022, dark, 6);
    }
  }
  const cabEnd = vertices.length;
  // Roof accessories and black glass panels break up the silhouette
  // of the first row seen from the gallery.
  if (!suv && Math.abs(z) > 40 && Math.abs(x) > 4.5) {
    plate(
      x,
      y + crown + 0.005,
      z - 0.16,
      1.073,
      0.021,
      1.32,
      0x162029,
      m.windshield,
    );
    plate(x, y + crown + 0.022, z + 0.28, 1.09, 0.029, 0.066, dark);
  }
  if (suv && !pickup && Math.abs(z) > 40 && body % 4 !== 0) {
    for (const station of [-0.84, 0.56])
      rod(
        [x - 0.62, y + 1.174, z + station],
        [x + 0.62, y + 1.174, z + station],
        0.049,
        dark,
      );
    // Rounded cargo carrier. The raised lip follows the joint
    // between the moulded lid and the lower tray.
    const rim = ring(1.335, 0.464, 1.027, 0.326, -0.13);
    skin([ring(1.202, 0.337, 0.884, 0.247, -0.13), rim], black, m.steel);
    skin(
      [
        rim,
        ring(1.376, 0.47, 1.033, 0.326, -0.136),
        ring(1.478, 0.407, 0.925, 0.323, -0.187),
        ring(1.538, 0.292, 0.703, 0.214, -0.22),
        ring(1.553, 0.001, 0.001, 0.0004, -0.22),
      ],
      0x3e494f,
      m.clearcoat,
    );
  }
  plate(x, 3.28, z, 1.59, 0.39, 3.98, black);

  if (suv && !pickup && body % 4 === 0)
    plate(
      x,
      y + crown + 0.009,
      z + 0.2,
      1.01,
      0.018,
      1.19,
      glass,
      m.windshield,
    );
  plate(x, y - 0.017, z + 2.321, 1.42, 0.25, 0.09, black);
  for (let i = 0; i < 3; i++)
    plate(x, y - 0.116 + i * 0.061, z + 2.37, 1.14, 0.018, 0.012, 0x878c89);
  for (const side of [-1, 1]) {
    if (suv && !pickup && body % 4 !== 0) {
      for (const j of [-1, 1])
        plate(
          x + side * 0.559,
          y + 1.076,
          z + j * 1.06 - 0.2,
          0.094,
          0.102,
          0.17,
          dark,
        );
      rod(
        [x + side * 0.559, y + 1.133, z - 1.13 - 0.2],
        [x + side * 0.559, y + 1.133, z + 1.13 - 0.2],
        0.037,
        dark,
      );
    }
    plate(
      x + side * 0.637,
      y + 0.089,
      z - 2.316,
      0.405,
      0.124,
      0.092,
      0x9b231e,
      m.clearcoat,
      0.31,
      0.086,
    );
    plate(x + side * 0.656, y + 0.104, z - 2.371, 0.255, 0.023, 0.01, 0xead4ac);
    for (const j of [-1, 1]) {
      plate(
        x + side * 0.911,
        y + 0.089,
        z + j * 0.84,
        0.044,
        0.042,
        0.213,
        rail,
      );
    }
    rod(
      [x + side * 0.84, y + 0.391, z + 0.93],
      [x + side * 0.97, y + 0.468, z + 0.93],
      0.035,
      black,
    );
    plate(
      x + side * 0.965,
      y + 0.5,
      z + 0.93,
      0.236,
      0.118,
      0.19,
      body,
      0,
      0.16,
      0.14,
    );
    for (const j of [-1, 1]) {
      rod(
        [x + side * 0.69, 3.27, z + j * 1.41],
        [x + side * 0.94, 3.27, z + j * 1.41],
        0.345,
        black,
        12,
      );
      rod(
        [x + side * 0.94, 3.27, z + j * 1.41],
        [x + side * 0.951, 3.27, z + j * 1.41],
        0.189,
        0x383939,
        10,
      );
      const rim = x + side * 0.954;
      for (let k = 0; k < 5; k++) {
        const angle = (2 * Math.PI * k) / 5;
        rod(
          [rim, 3.27, z + j * 1.41],
          [
            rim,
            3.27 + 0.17 * Math.cos(angle),
            z + j * 1.41 + 0.17 * Math.sin(angle),
          ],
          0.028,
          0xb9bdbd,
          4,
        );
      }
    }
    plate(x + side * 0.61, y + 0.06, z + 2.35, 0.46, 0.134, 0.082, 0xbabdb5);
  }
  plate(x, y + 0.052, z - 2.357, 0.363, 0.147, 0.028, rail);
  plate(x, y - 0.176, z - 2.289, 1.53, 0.114, 0.102, dark);
  if (!suv) {
    plate(x, y + 0.27, z - 2.08, 1.04, 0.053, 0.094, body, m.clearcoat);
    plate(x, y + 0.359, z - 1.66, 0.42, 0.042, 0.048, 0xab392b);
  }
  if (pickup) {
    // Bed liner, side rails, tailgate latch and high stop lamp.
    plate(x, y + 0.344, z - 1.44, 1.56, 0.059, 1.42, dark);
    for (const side of [-1, 1]) {
      plate(
        x + side * 0.78,
        y + 0.37,
        z - 1.42,
        0.126,
        0.22,
        1.54,
        body,
        m.clearcoat,
      );
      plate(x + side * 0.78, y + 0.49, z - 1.42, 0.135, 0.035, 1.55, dark);
    }
    for (let i = -5; i <= 5; i++)
      plate(x + i * 0.125, y + 0.38, z - 1.44, 0.048, 0.027, 1.38, 0x353837);
    plate(x, y + 0.322, z - 2.17, 1.61, 0.25, 0.13, body, m.clearcoat);
    plate(x, y + 0.322, z - 2.249, 0.29, 0.078, 0.036, dark);
    plate(x, y + crown - 0.088, z - 0.63, 0.37, 0.06, 0.097, 0xa72319);
  } else if (suv) {
    plate(x, y + crown - 0.082, z - 1.785, 1.4, 0.065, 0.17, body, m.clearcoat);
    plate(x, y + crown - 0.102, z - 1.876, 0.51, 0.032, 0.023, 0x81221e);
    rod(
      [x - 0.08, y + 0.42, z - 1.977],
      [x + 0.57, y + 0.492, z - 1.972],
      0.02,
      dark,
    );
  }
  plate(x, y - 0.21, z + 2.33, 1.79, 0.13, 0.08, dark);
  plate(x, y + 0.029, z + 2.39, 0.48, 0.22, 0.052, rail);
  // Fit compact cars into the same lane. Scale the entire assembly
  // around the pavement so that mirrors, tires and lights stay attached.
  const size = Math.abs(Math.sin(x * 19 + z * 3.47));
  const length = pickup ? 1.094 : suv ? 0.97 + 0.03 * size : 0.83 + 0.17 * size;
  const width = 0.91 + 0.09 * size;
  const height = pickup ? 1.08 : suv ? 0.98 + 0.11 * size : 0.865 + 0.14 * size;
  // Vary cabin length with the body style. Apply the same shear to
  // pillars, trim and roof loads, leaving the wheelbase unchanged.
  const stretch = pickup
    ? 0
    : suv
      ? 0.125 * (size - 0.53)
      : 0.39 * (size - 0.57);
  const roofScale = pickup ? 1.01 : 0.86 + 0.2 * ((body % 11) / 10);
  for (let i = first; i < vertices.length; i += 10) {
    const cab = i >= cabStart && i < cabEnd;
    if (cab && pickup && vertices[i + 2]! < z - 0.32) {
      vertices[i + 2] = z - 0.32 + (vertices[i + 2]! - z + 0.32) * 0.215;
      vertices[i + 5] = vertices[i + 5]! / 0.215;
    }
    if (vertices[i + 1]! > y + 0.32) {
      const rise = vertices[i + 1]! - y - 0.32;
      const scale = 1 + stretch * rise;
      // Tumblehome differs between the upright utility body and
      // the lower, more strongly tucked-in roof of a passenger car.
      const taper = pickup ? 0.032 : suv ? 0.084 : 0.143;
      const inset = 1 - taper * rise;
      const cross = vertices[i]! - x;
      vertices[i] = x + cross * inset;
      vertices[i + 3] = vertices[i + 3]! / inset;
      vertices[i + 4] = vertices[i + 4]! + taper * cross * vertices[i + 3]!;
      const along = vertices[i + 2]! - z;
      vertices[i + 2] = z + along * scale;
      vertices[i + 5] = vertices[i + 5]! / scale;
      vertices[i + 4] = vertices[i + 4]! - stretch * along * vertices[i + 5]!;
      vertices[i + 1] = y + 0.32 + (vertices[i + 1]! - y - 0.32) * roofScale;
      vertices[i + 4] = vertices[i + 4]! / roofScale;
    }
    vertices[i] = x + (vertices[i]! - x) * width;
    vertices[i + 1] = 2.92 + (vertices[i + 1]! - 2.92) * height;
    vertices[i + 2] = z + (vertices[i + 2]! - z) * length;
    vertices[i + 3] = vertices[i + 3]! / width;
    vertices[i + 4] = vertices[i + 4]! / height;
    vertices[i + 5] = vertices[i + 5]! / length;
  }
}

// Columns count north to south between the 5.2 m stripes. Leave the
// transfer spans and ticket islands clear. Stagger the ends of the lines.
export const holdingLanes = [
  0, 1, 2, 3, 9, 10, 11, 18, 19, 20, 21, 22, 28, 29, 31,
].map(
  (column) =>
    [21526.5 + 4.7 * Math.sin(column * 2.26), -4579.4 + column * 5.2] as const,
);

// One queue is repeated at selected holding lanes with an instance offset.
export function queue() {
  const yard = shipyard();
  const paints = [0xc2c8c8, 0x7c4337, 0x455569, 0xe9e4da, 0x373e3d, 0x928f88];
  const models = paints.map((paint, i) => {
    const station = -4 - 6.25 * i;
    const start = yard.vertices.length / 10;
    car(yard, 0, station, paint, i % 3 === 1);
    return { paint, station, start, count: yard.vertices.length / 10 - start };
  });
  return { vertices: new Float32Array(yard.vertices), models };
}

// A short-wheelbase trades van in the aft queue, facing the bow.
// Cargo bay with split rear doors, high brake lamp and a ladder rack.
export function panelVan({ plate, rod }: Yard, x: number, z: number) {
  const white = 0xdedfd6;
  plate(x, 3.59, z, 1.87, 0.79, 4.72, white, m.clearcoat, 1.9, 4.65);
  plate(x, 4.52, z - 0.72, 1.9, 1.32, 3.19, white, m.clearcoat, 1.79, 3.14);
  plate(
    x,
    4.4,
    z + 1.27,
    1.83,
    1.01,
    1.29,
    glass,
    m.windshield,
    1.71,
    0.8,
    -0.23,
  );
  plate(
    x,
    4.98,
    z + 0.99,
    1.8,
    0.27,
    0.97,
    white,
    m.clearcoat,
    1.76,
    0.78,
    -0.09,
  );
  plate(x, 3.91, z + 1.94, 1.86, 0.23, 0.8, white, m.clearcoat);
  for (const s of [-1, 1]) {
    plate(x + s * 0.447, 4.48, z - 2.314, 0.855, 1.2, 0.064, 0xc9cfc9);
    plate(x + s * 0.84, 3.95, z - 2.37, 0.107, 0.63, 0.069, 0x932d26);
    plate(x + s * 0.9, 4.39, z + 0.72, 0.082, 1.05, 0.128, white);
    plate(x + s * 0.92, 4.33, z - 0.67, 0.092, 0.053, 2.57, dark);
    for (const station of [-1.49, 1.5]) {
      rod(
        [x + s * 0.68, 3.27, z + station],
        [x + s * 0.958, 3.27, z + station],
        0.347,
        black,
        16,
      );
      rod(
        [x + s * 0.942, 3.27, z + station],
        [x + s * 0.965, 3.27, z + station],
        0.185,
        0xa8aba6,
        10,
      );
    }
    plate(x, 5.234, z - 0.35 + s * 1.17, 1.82, 0.11, 0.09, dark);
    plate(x + 0.39 + s * 0.263, 5.35, z - 0.39, 0.065, 0.127, 3.97, 0xa9adac);
  }
  for (let i = -6; i <= 6; i++)
    plate(x + 0.39, 5.35, z - 0.39 + i * 0.303, 0.52, 0.049, 0.054, rail);
  plate(x, 3.37, z - 2.39, 1.87, 0.19, 0.16, dark);
  plate(x, 3.79, z - 2.363, 0.38, 0.163, 0.053, rail);
  plate(x, 4.14, z - 2.366, 0.34, 0.066, 0.054, dark);
  plate(x, 5.07, z - 2.346, 0.38, 0.067, 0.07, 0x981822);
}

// The gallery shows the outboard side of the vehicles in profile.
// Keep the roof below the crossbeams and the mirrors inside the rail.
export function galleryVehicle(
  { plate, rod }: Yard,
  side: number,
  level: number,
  at: number,
  seed: number,
) {
  const paints = [
    0x8a9ca5, 0xe8e3d6, 0x534b47, 0x884a3a, 0x384658, 0x9e9c92, 0x39403a,
    0x202530, 0xb7b7af,
  ];
  const paint = paints[(seed * 7 + Math.floor(seed / 3)) % paints.length]!;
  const utility = seed % 5 === 1 || seed % 5 === 4;
  const compact = seed % 4 === 0 && !utility;
  const van = level < 4 && seed % 5 === 1;
  const coupe = seed % 5 === 3 && !compact;
  const tire = utility ? 0.347 : compact ? 0.279 : 0.309;
  const rim = tire * (0.48 + 0.17 * Math.abs(Math.sin(seed * 1.49)));
  const alloy = [0x989a98, 0x505459, 0x777571, 0x393d3d][seed % 4]!;
  const x = side * 9.67;
  const z = at + 0.13 * Math.sin(seed * 4.3);
  const length = utility ? 4.73 : compact ? 4.02 : 4.5;
  const belt = van
    ? 1.12
    : utility
      ? 1.04
      : compact
        ? 0.88
        : coupe
          ? 0.85
          : 0.965;
  const height =
    (van ? 0.742 : utility ? 0.61 : coupe ? 0.436 : 0.48) +
    0.038 * Math.sin(seed * 2.17);
  const top = level + belt + height;
  const roof =
    length *
    (van ? 0.71 : utility ? 0.63 : compact ? 0.53 : coupe ? 0.39 : 0.48);
  const shift = van ? -0.115 : utility ? -0.23 : coupe ? -0.039 : -0.14;
  plate(
    x,
    level + 0.5 * (belt + 0.21),
    z,
    1.82,
    belt - 0.21,
    length,
    paint,
    m.clearcoat,
    1.74,
    length - 0.17,
  );
  plate(
    x,
    level + belt + height * 0.5,
    z,
    1.69,
    height,
    0.77 * length,
    glass,
    m.windshield,
    1.42,
    roof,
    shift,
  );
  plate(
    x,
    top + 0.037,
    z + shift,
    1.47,
    0.085,
    roof + 0.08,
    paint,
    m.clearcoat,
    1.34,
    roof - 0.14,
  );
  for (const sign of [-1, 1]) {
    const axle = z + sign * length * (compact ? 0.3 : utility ? 0.332 : 0.313);
    rod(
      [side * 10.43, level + tire, axle],
      [side * 10.61, level + tire, axle],
      tire,
      black,
      12,
    );
    rod(
      [side * 10.61, level + tire, axle],
      [side * 10.62, level + tire, axle],
      rim,
      alloy,
      8,
    );
    plate(
      side * 10.56,
      level + belt - 0.117,
      z + sign * 0.77,
      0.036,
      0.047,
      0.19,
      0xa5a6a1,
    );
    rod(
      [side * 10.619, level + tire, axle],
      [side * 10.645, level + tire, axle],
      rim * 0.36,
      0x353739,
      8,
    );
    if (utility && !van)
      plate(
        x + sign * 0.59,
        top + 0.116,
        z + shift,
        0.066,
        0.072,
        roof * 0.84,
        dark,
      );
  }
  // At the waist the lower door skins taper toward the sill.
  // Keep the protective molding above the wheel arches.
  plate(
    side * 10.561,
    level + belt - 0.216,
    z,
    0.035,
    0.046,
    length * 0.91,
    utility ? dark : paint,
  );
  if (van)
    plate(
      side * 10.49,
      level + belt + 0.318,
      z - 1.017,
      0.19,
      0.71,
      1.31,
      paint,
      m.clearcoat,
      0.11,
      1.19,
    );
  for (const t of utility ? [-0.39, 0, 0.42] : [0, 0.42]) {
    rod(
      [side * 10.53, level + belt, z + t * length * 0.77],
      [side * 10.389, top, z + shift + t * roof],
      0.062,
      dark,
    );
  }
  plate(
    side * 10.596,
    level + belt + 0.071,
    z + length * 0.231,
    0.26,
    0.139,
    0.21,
    paint,
  );
}

export function apronQueue(
  side: number,
  end: number,
  place: (draw: (yard: Yard) => void) => void,
) {
  const paints = [
    0xc9cccd,
    0x405164,
    0x722f2a,
    rail,
    0x21292d,
    0xada38e,
    0x6c776e,
    0xf2eee6,
  ];
  for (let j = 0; j < (side === end ? 2 : 3); j++) {
    const x = side * (3.43 + j * 2.13);
    const offset = (j + (side < 0 ? 4 : 0) + (end < 0 ? 3 : 0)) % paints.length;
    const station = end * (35.69 + 0.65 * Math.sin(j * 3.8 + side * end));
    if (j === 0 && side === -1 && end === -1)
      place((yard) => panelVan(yard, x, station));
    else
      place((yard) => car(yard, x, station, paints[offset]!, offset % 3 === 0));
    if (j < 2)
      place((yard) =>
        car(
          yard,
          x,
          end * (29.85 + 0.38 * Math.sin(j * 3.8 + side * end)),
          paints[(offset + 3) % 8]!,
          j === 1,
        ),
      );
  }
  // The two short center lanes start beyond the casing door.
  // Keep a cross aisle ahead of the first bumpers and clear
  // the overlapping mirrors in the neighboring through lanes.
  place((yard) =>
    car(
      yard,
      side * 1.14,
      end * (36.42 + 0.18 * side * end),
      end < 0
        ? side < 0
          ? 0x36434a
          : 0x85888b
        : side < 0
          ? 0x9bafb5
          : 0x4f5546,
      side === end,
    ),
  );
  // The lanes narrow where the side plating turns toward the apron.
  for (let j = 0; j < (side === end ? 2 : 3); j++)
    place((yard) =>
      car(
        yard,
        side * (1.2 + 2.41 * j),
        end *
          (42.31 -
            0.21 * j +
            0.24 * side +
            0.25 * Math.sin(j * 2 + side * end)),
        j === 1 && end === 1 && side < 0
          ? 0x426474
          : paints[(j * 3 + (side > 0 ? 4 : 0) + (end < 0 ? 2 : 0)) % 8]!,
        j === (side * end > 0 ? 1 : 0),
        j === 0 && side !== end,
      ),
    );
}
