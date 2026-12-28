import { rails } from "./catamaranGear";
import { surface, type shipyard } from "./shipyard";

type Yard = ReturnType<typeof shipyard>;
const white = 0xedece7,
  aluminium = 0xaab4b7,
  rubber = 0x273437,
  shadow = 0x36444d;

// Built from the Nichols Brothers sea-trial photographs. The white
// transom bridges the jets above a clipped tunnel, with a low boarding
// platform either side. Leave the gap below the bridge open to the water.
export function enetai(
  yard: Yard,
  slug: string,
  L: number,
  B: number,
  D: number,
  top: number,
  w: number,
  base: number,
  pilot: number,
  half: number,
) {
  const { plate, loft, rod, quad } = yard;
  const aft = -0.49 * L;
  const wall = -0.684 * L;
  const roof = top + 0.134;
  const shoulder = roof + 0.804;
  const bridgeBack = pilot - half;
  const orange = 0xf55226;
  const stern = -L + 0.398;
  plate(0, D - 0.63, stern, 1.832 * B, 1.38, 0.055, white, surface.name);
  // Inset service vestibule and full-width raised shoulders over the passenger saloon.
  loft(
    [
      [wall, w - 0.72, D, roof],
      [wall + 0.62, w - 0.52, D, roof],
      [aft + 0.06, w - 0.52, D, roof],
    ],
    white,
  );
  loft(
    [
      [aft, w + 0.03, top + 0.045, shoulder],
      [aft + 1.5, w + 0.03, top + 0.045, shoulder],
      [bridgeBack, w + 0.03, top + 0.045, base - 0.02],
      [pilot + half + 0.87, w + 0.03, top + 0.045, base + 0.024],
    ],
    white,
    0,
    0,
    surface.enamel,
  );
  bowCanopy(yard, pilot + half + 0.87, L * 0.64, w, D, top, base);
  // Safety rail around the lower service deck behind the raised cabin.
  const rim = w - 0.85;
  rails(yard, [-rim, roof, wall + 0.11], [rim, roof, wall + 0.11]);
  for (const side of [-1, 1]) {
    const x = side * rim;
    rails(yard, [x, roof, wall + 0.11], [x, roof, aft]);
    plate(x * 0.73, roof + 0.06, wall + 0.94, 1.01, 0.111, 1.12, aluminium);
    plate(x * 0.73, roof + 0.141, wall + 0.94, 0.935, 0.065, 1.05, white);
    rod(
      [x * 0.73 - 0.23, roof + 0.19, wall + 0.58],
      [x * 0.73 + 0.23, roof + 0.19, wall + 0.58],
      0.029,
      rubber,
    );
  }
  // Cluster the two radar shelves, cable trunk and antenna whips on
  // the trial photos' aft-raked tripod. The aerials share the bridge cap.
  const mast = bridgeBack + 0.5;
  const cap = base + 2.24;
  for (const side of [-1, 1]) {
    const x = side * 2.83;
    const z = mast + 0.42 * side;
    plate(x, cap + 0.066, z, 0.35, 0.158, 0.4, rubber);
    rod([x, cap + 0.133, z], [x, cap + 0.501, z], 0.067, aluminium);
    rod([x, cap + 0.501, z], [x, cap + 2.41 + 0.35 * side, z], 0.016, shadow);
    const foot = side * 1.29;
    rod([foot, cap + 0.06, mast + 0.825], [0, cap + 2.31, mast], 0.039, white);
    for (const h of [0.66, 1.74]) {
      const mount = side * (h < 1 ? 1.26 : 0.84);
      rod([0, cap + h, mast], [mount, cap + h, mast], 0.043, aluminium);
      rod([mount, cap + h, mast], [mount, cap + h + 0.24, mast], 0.073, rubber);
      rod(
        [mount, cap + h + 0.24, mast],
        [mount, cap + h + 0.39, mast],
        0.127,
        white,
        10,
      );
    }
  }
  plate(0.31, cap + 0.138, mast + 1.28, 0.53, 0.215, 0.76, aluminium);
  rod(
    [0.31, cap + 0.21, mast + 1.28],
    [0.31, cap + 0.57, mast + 1.28],
    0.239,
    white,
    12,
  );
  rod([0, cap + 2.91, mast], [0, cap + 4.44, mast], 0.023, shadow);
  // Orange wheelhouse continuation with the aft access door and a ladder.
  const boxEnd = bridgeBack - 2.19;
  loft(
    [
      [boxEnd, 2.18, base - 0.21, base + 1.883],
      [bridgeBack + 0.016, 2.39, base - 0.12, base + 1.76],
    ],
    orange,
  );
  plate(0, base + 0.87, boxEnd - 0.023, 1.14, 1.53, 0.06, 0xc44523);
  plate(
    0,
    base + 1.07,
    boxEnd - 0.067,
    0.8,
    0.64,
    0.056,
    rubber,
    surface.tinted,
  );
  // Narrow aft lookout lights above the machinery access trunk.
  for (let i = -2; i <= 2; i++) {
    const x = i * 0.81;
    plate(x, base + 1.655, boxEnd - 0.052, 0.789, 0.376, 0.086, rubber);
    plate(
      x,
      base + 1.655,
      boxEnd - 0.098,
      0.704,
      0.303,
      0.032,
      shadow,
      surface.tinted,
    );
    plate(x, base + 1.866, boxEnd - 0.042, 0.81, 0.064, 0.184, orange);
  }
  for (const x of [-1.61, -1.11])
    rod(
      [x, base - 0.17, boxEnd - 0.097],
      [x, base + 2.01, boxEnd - 0.097],
      0.034,
      aluminium,
    );
  for (let i = 0; i < 8; i++)
    rod(
      [-1.61, base + 0.24 * i, boxEnd - 0.097],
      [-1.11, base + 0.24 * i, boxEnd - 0.097],
      0.023,
      aluminium,
    );
  for (const side of [-1, 1]) {
    const axis = side * B * 0.72;
    plate(axis, 1.28, stern, B * 0.49, 1.82, 0.063, white);
    plate(axis, 0.74, stern - 0.18, B * 0.494, 0.128, 0.486, white);
    // Underside of the boarding step remains shaded above the jets.
    plate(axis, 0.63, stern - 0.186, B * 0.492, 0.104, 0.469, shadow);
    plate(axis, 0.749, stern - 0.425, B * 0.493, 0.055, 0.022, aluminium);
    for (const dx of [-0.95, 0.95]) {
      rod(
        [axis + dx, 0.8, stern - 0.37],
        [axis + dx, 1.26, stern],
        0.039,
        aluminium,
      );
    }
    const wing = side * B * 0.765;
    for (const z of [bridgeBack + 0.19, pilot + half - 0.64])
      rod([wing, base - 0.099, z], [wing, base + 2.116, z], 0.055, aluminium);
    for (const height of [0.45, 0.88])
      rod(
        [wing, base + height, bridgeBack + 0.19],
        [wing, base + height, pilot + half - 0.64],
        0.029,
        aluminium,
      );
    plate(axis, D - 0.39, stern - 0.035, 0.52, 0.14, 0.044, rubber);
    const foot = side * B * 0.475;
    quad(
      [foot, 0.91, stern - 0.02],
      [foot, 1.39, stern - 0.02],
      [foot - side * 0.55, 1.39, stern - 0.02],
      [foot - side * 0.55, 1.39, stern - 0.02],
      white,
    );
    // Recessed transom vents, fire station, double doors and threshold.
    const vent = side * (w - 1.42);
    plate(vent, D + 1.62, wall - 0.079, 0.829, 1.67, 0.157, shadow);
    for (let i = 0; i < 12; i++)
      plate(
        vent,
        D + 0.88 + i * 0.13,
        wall - 0.165,
        0.796,
        0.048,
        0.047,
        aluminium,
      );
    const station = side * 2.36;
    for (const dx of [-0.105, 0.105]) {
      rod(
        [station + dx, D + 0.07, wall - 0.12],
        [station + dx, D + 1.19, wall - 0.12],
        0.039,
        aluminium,
      );
      plate(station + dx, D + 0.91, wall - 0.151, 0.122, 0.136, 0.12, 0xbd301f);
    }
    if (side < 0) {
      plate(station, D + 1.31, wall - 0.08, 0.38, 0.168, 0.12, 0xbc3224);
    } else {
      plate(side * 2.36, D + 1.02, wall - 0.132, 0.61, 0.704, 0.236, 0xc72f24);
      plate(side * 2.36, D + 1.168, wall - 0.255, 0.28, 0.12, 0.016, white);
    }
    const lifeRing = (x: number, y: number, z: number) => {
      const point = (i: number): [number, number, number] => [
        x + 0.304 * Math.sin((i * Math.PI) / 10),
        y + 0.304 * Math.cos((i * Math.PI) / 10),
        z,
      ];
      for (let i = 0; i < 20; i++)
        rod(point(i), point(i + 1), 0.072, i % 5 ? 0xd73719 : white, 5);
    };
    if (side < 0) lifeRing(-1.61, D + 0.74, wall - 0.211);
    const rack = (side * (Math.abs(wing) + 2.18)) / 2;
    for (const h of [0.18, 0.83])
      rod(
        [side * 2.18, base + h, bridgeBack + 0.19],
        [wing, base + h, bridgeBack + 0.19],
        0.031,
        aluminium,
      );
    lifeRing(rack, base + 0.51, bridgeBack + 0.077);
    if (side > 0) lifeRing(3.54, D + 1.14, L * 0.64 - 0.09);
    // Recessed mooring gear visible inside the cheek opening.
    plate(side * (w - 0.232), D + 0.715, 0.69 * L, 0.134, 0.606, 1.59, shadow);
    rod(
      [side * (w - 0.15), D + 0.794, 0.662 * L],
      [side * (w - 0.15), D + 0.794, 0.707 * L],
      0.084,
      orange,
    );
    plate(side * 0.494, D + 1.06, wall - 0.085, 0.959, 2.12, 0.133, aluminium);
    plate(
      side * 0.494,
      D + 1.35,
      wall - 0.169,
      0.761,
      0.98,
      0.052,
      shadow,
      surface.tinted,
    );
    // Stainless jambs, kick plate and horizontal push bar.
    const leaf = side * 0.494;
    for (const dx of [-0.448, 0.448])
      plate(leaf + dx, D + 1.067, wall - 0.174, 0.063, 2.121, 0.06, 0x697579);
    for (const h of [0.17, 0.809, 1.896, 2.088])
      plate(
        leaf,
        D + h,
        wall - 0.186,
        0.867,
        h === 0.17 ? 0.194 : 0.058,
        0.064,
        0x859196,
      );
    rod(
      [leaf - 0.364, D + 1.039, wall - 0.248],
      [leaf + 0.364, D + 1.039, wall - 0.248],
      0.033,
      aluminium,
    );
    plate(side * 0.151, D + 0.993, wall - 0.209, 0.207, 0.061, 0.067, rubber);
    // Sweep down from the solid saloon fascia into the bicycle well.
    // Enetai leaves the sides open around its recessed service cabin.
    const opening = slug === "enetai";
    const toe = opening ? aft - 0.92 : wall;
    loft(
      [
        [toe, 0.063, D, D + 0.85],
        [toe + 0.54, 0.063, D, roof + 0.18],
        [aft - 0.16, 0.063, D, shoulder - 0.057],
        [aft, 0.063, D, shoulder],
      ],
      white,
      0,
      side * (w - 0.033),
      surface.enamel,
    );
    if (opening) {
      serviceGlazing(yard, side, w - 0.52, D, wall + 1.69);
      plate(
        side * (w - 0.23),
        D + 0.044,
        (wall + toe) / 2,
        0.62,
        0.08,
        toe - wall,
        aluminium,
      );
    }
    plate(
      side * (w + 0.041),
      D + 0.422,
      -0.835 * L,
      0.089,
      0.855,
      0.303 * L,
      white,
      surface.enamel,
    );
    // Deck machinery on raised coamings and strapped liferafts high on the rail.
    const z = aft + 1.51;
    const body = side * B * 0.41;
    const sill = shoulder + 0.01;
    plate(body, sill + 0.066, z, 1.68, 0.168, 1.65, shadow);
    plate(body, sill + 0.472, z, 1.51, 0.752, 1.5, aluminium);
    for (let i = 0; i < 8; i++)
      plate(
        body + side * 0.76,
        sill + 0.205 + i * 0.078,
        z,
        0.036,
        0.034,
        1.25,
        rubber,
      );
    rod([body, sill + 0.844, z], [body, sill + 0.898, z], 0.55, rubber, 16);
    rod([body, sill + 0.898, z], [body, sill + 0.914, z], 0.127, aluminium, 10);
    for (let i = 0; i < 6; i++) {
      const dx = 0.53 * Math.cos((i * Math.PI) / 3),
        dz = 0.53 * Math.sin((i * Math.PI) / 3);
      rod(
        [body, sill + 0.92, z],
        [body + dx, sill + 0.92, z + dz],
        0.018,
        aluminium,
        4,
      );
    }
    const raftX = side * (w - (slug === "commander" ? 0.23 : 0.45));
    const raftZ = -0.255 * L;
    plate(raftX, base - 0.062, raftZ, 0.85, 0.157, 1.52, aluminium);
    rod(
      [raftX, base + 0.316, raftZ - 0.667],
      [raftX, base + 0.316, raftZ + 0.667],
      0.345,
      white,
      16,
    );
    rod(
      [raftX, base + 0.316, raftZ - 0.61],
      [raftX, base + 0.316, raftZ - 0.679],
      0.342,
      white,
      16,
    );
    for (const a of [-0.43, 0.43]) {
      plate(raftX, base + 0.044, raftZ + a, 0.79, 0.102, 0.086, shadow);
      for (const end of [-1, 1])
        rod(
          [raftX + end * 0.37, base + 0.04, raftZ + a],
          [raftX + end * 0.31, base + 0.206, raftZ + a],
          0.047,
          rubber,
        );
      rod(
        [raftX, base + 0.316, raftZ + a],
        [raftX, base + 0.316, raftZ + a + 0.046],
        0.353,
        rubber,
        16,
      );
    }
  }
  // Aft door lintel, wire conduit and hooded deck light.
  plate(0, D + 2.22, wall - 0.144, 2.19, 0.075, 0.168, aluminium);
  rod([0, D + 2.25, wall - 0.09], [0, roof, wall - 0.09], 0.026, aluminium);
  plate(0, D + 2.39, wall - 0.132, 0.434, 0.204, 0.14, rubber);
  plate(0, D + 2.394, wall - 0.21, 0.293, 0.117, 0.068, 0xede9cb);
  plate(0, D + 2.51, wall - 0.199, 0.496, 0.054, 0.276, aluminium);
  plate(0, D + 0.06, wall - 0.247, 2.21, 0.089, 0.408, aluminium);
}

// Enetai has paired doors on the port side and a single high light
// on the starboard side, visible above the bicycle deck rail.
function serviceGlazing(
  { plate }: Yard,
  side: number,
  width: number,
  deck: number,
  center: number,
) {
  const panel = (
    depth: number,
    y: number,
    z: number,
    h: number,
    length: number,
    color: number,
    kind = surface.steel,
  ) =>
    plate(
      side * (width + depth),
      deck + y,
      center + z,
      0.037,
      h,
      length,
      color,
      kind,
    );
  if (side > 0) {
    panel(0.016, 1.917, 0, 1.107, 1.923, rubber);
    panel(0.045, 1.917, 0, 0.998, 1.812, shadow, surface.tinted);
    return;
  }
  panel(0.014, 1.213, 0, 2.362, 1.926, shadow);
  for (const s of [-1, 1]) {
    const z = s * 0.466;
    panel(0.04, 1.207, z, 2.271, 0.897, aluminium);
    panel(0.067, 1.673, z, 0.977, 0.773, rubber);
    panel(0.093, 1.673, z, 0.883, 0.689, shadow, surface.tinted);
    panel(0.108, 1.005, s * 0.174, 0.067, 0.231, rubber);
  }
}

// The forward deckhead rolls over the boarding doors and sweeps back
// into both sides. Match the last full-width station behind the bridge.
function bowCanopy(
  { quad, rod, plate }: Yard,
  start: number,
  end: number,
  w: number,
  D: number,
  top: number,
  base: number,
) {
  type Point = [number, number, number];
  const at = (u: number, v: number, lower = false): Point => {
    const crown = 1 - u * u;
    const lip = end + 0.51 - 0.21 * u * u - 0.52 * u ** 12;
    const height = base + 0.024;
    return [
      u * (w + 0.03 + 0.073 * v),
      lower
        ? top + 0.045 - 0.15 * v
        : height + (top + 0.135 + 0.29 * crown - height) * v,
      start + (lip - start) * v,
    ];
  };
  for (let i = -12; i < 12; i++) {
    const a = i / 12;
    const b = (i + 1) / 12;
    const left = at(a, 1);
    const right = at(b, 1);
    const low = at(a, 1, true);
    const high = at(b, 1, true);
    quad(at(a, 0), left, right, at(b, 0), white);
    quad(low, high, right, left, white);
    quad(at(a, 0, true), at(b, 0, true), high, low, shadow);
    rod(low, high, 0.049, white);
  }
  for (const s of [-1, 1]) {
    const a = s > 0 ? 0 : 1;
    const b = 1 - a;
    quad(at(s, a), at(s, b), at(s, b, true), at(s, a, true), white);
    // Paired glazed leaves follow the rake of the recessed wall.
    const x = s * 0.493;
    const door = (h: number) => end - 0.54 - (0.48 * h) / (top - D);
    const panel = (
      y: number,
      width: number,
      height: number,
      depth: number,
      color: number,
      kind = surface.steel,
    ) => {
      const bottom = y - height / 2;
      plate(
        x,
        D + y,
        door(bottom) + depth,
        width,
        height,
        0.045,
        color,
        kind,
        width,
        0.045,
        door(bottom + height) - door(bottom),
      );
    };
    panel(1.126, 0.974, 2.25, 0.021, aluminium);
    panel(1.437, 0.786, 1.198, 0.055, rubber, surface.tinted);
    panel(0.74, 0.872, 0.059, 0.096, shadow);
    const rail = (z: number, h: number): Point => [s * 0.89, D + h, end + z];
    for (const z of [-0.334, 0.611])
      rod(rail(z, 0), rail(z, 1.18), 0.049, aluminium);
    for (const h of [0.58, 1.18])
      rod(rail(-0.334, h), rail(0.611, h), 0.044, aluminium);
    rod(rail(-0.334, 1.18), rail(-0.65, 1.18), 0.044, aluminium);
  }
}
