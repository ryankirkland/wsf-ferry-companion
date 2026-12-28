import type { FastFerry } from "../../lib/data/fast-ferries";
import { richPassageHull } from "./richPassage";
import { shipyard, surface } from "./shipyard";

type Yard = ReturnType<typeof shipyard>;
const white = 0xf1f1ea,
  navy = 0x19384c,
  orange = 0xea491a,
  windowBlue = 0x183949;
const teal = 0x00859b,
  silver = 0xb8c3c7;

// Local metres, waterline Y=0, bow +Z. The operator publishes overall
// length and beam. Sheer, draft and vertical clearances are illustrative.
export function fastFerryMesh(boat: FastFerry) {
  const yard = shipyard();
  if (boat.design === "rich-passage" || boat.design === "reliance") {
    richPassageHull(yard);
    // Raised non-slip walkway also covers the flush hull/deck seam.
    yard.plate(0, 2.278, -2.9, 8.32, 0.024, 15.8, silver);
    if (boat.design === "reliance") {
      for (const sign of [-1, 1]) {
        yard.rod([sign * 3.94, 2.43, 9.6], [sign * 3.68, 4.43, 5.04], 0.104, white);
      }
    }
  } else {
    largeCatamaran(yard, boat);
  }
  const v = yard.vertices;
  let xmin = Infinity,
    xmax = -Infinity,
    zmin = Infinity,
    zmax = -Infinity;
  for (let i = 0; i < v.length; i += 10) {
    xmin = Math.min(xmin, v[i]!);
    xmax = Math.max(xmax, v[i]!);
    zmin = Math.min(zmin, v[i + 2]!);
    zmax = Math.max(zmax, v[i + 2]!);
  }
  const sx = boat.beamM / (xmax - xmin),
    sz = boat.lengthM / (zmax - zmin);
  for (let i = 0; i < v.length; i += 10) {
    v[i] = (v[i]! - (xmin + xmax) / 2) * sx;
    v[i + 2] = (v[i + 2]! - (zmin + zmax) / 2) * sz;
    const x = v[i + 3]! / sx,
      y = v[i + 4]!,
      z = v[i + 5]! / sz;
    const length = Math.hypot(x, y, z) || 1;
    v[i + 3] = x / length;
    v[i + 4] = y / length;
    v[i + 5] = z / length;
  }
  return v;
}

// A glazed deck with a raked front, narrow mullions and an overhanging roof.
function cabin(
  { plate }: Yard,
  aft: number,
  fore: number,
  width: number,
  floor: number,
  height: number,
  rake: number,
  paint: number,
) {
  const length = fore - aft,
    z = (fore + aft) / 2;
  const sill = height * 0.39,
    glass = height * 0.45;
  plate(0, floor + height / 2, z, width, height, length, paint, 0, width, length - rake, -rake / 2);
  const y = floor + sill + glass / 2;
  const count = Math.floor((length - rake - 1) / 1.08);
  const pitch = (length - rake - 1) / count;
  for (const sign of [-1, 1]) {
    for (let i = 0; i < count; i++) {
      const at = aft + 0.5 + pitch * (i + 0.5);
      const door = i === Math.floor(count / 2) && paint === white;
      if (door) plate((sign * width) / 2, floor + 1.1, at, 0.06, 2.2, pitch, silver);
      plate((sign * width) / 2, y, at, 0.09, glass, pitch - 0.09, windowBlue, surface.glass);
    }
  }
  for (let i = -3; i <= 3; i++) {
    const x = (i * width) / 7.4;
    plate(
      x,
      y,
      fore - (rake * sill) / height,
      width / 7.4 - 0.09,
      glass,
      0.075,
      windowBlue,
      surface.glass,
      width / 7.4 - 0.09,
      0.075,
      (-glass * rake) / height,
    );
    plate(x, y, aft, width / 7.4 - 0.12, glass, 0.055, windowBlue, surface.glass);
  }
  plate(0, floor + height, z - rake / 2, width + 0.35, 0.16, length - rake + 0.55, paint);
}

function largeCatamaran(yard: Yard, boat: FastFerry) {
  const { loft, rod, plate, quad } = yard;
  const low = boat.design === "enetai",
    solano = boat.design === "solano";
  const half = boat.lengthM / 2,
    beam = boat.beamM / 2;
  const deck = low ? 2.25 : 3.05;
  const paint = solano ? 0x17547a : teal;
  const span = beam * 0.24;
  for (const sign of [-1, 1]) {
    const x = sign * (beam - span);
    loft(
      [
        [-half, span * 0.82, -0.85, deck - 0.12],
        [-half + 2, span, -1.25, deck - 0.12],
        [half - 6, span, -1.25, deck - 0.12],
        [half - 2, span * 0.62, -0.9, deck - 0.12],
        [half, 0.055, 0.42, deck - 0.12],
      ],
      paint,
      0.04,
      x,
    );
    // Swept chine ribbons along the straight section of each hull.
    function stripe(t: number, h: number): [number, number, number] {
      return [
        sign * (beam + 0.01),
        deck * (h + 0.18 * Math.sin(t * 9)),
        -half + 2 + t * (2 * half - 8),
      ];
    }
    for (let i = 0; i < 36; i++) {
      const a = (i + (sign > 0 ? 1 : 0)) / 36,
        b = (i + (sign > 0 ? 0 : 1)) / 36;
      for (const h of [0.34, 0.51])
        quad(stripe(a, h), stripe(b, h), stripe(b, h + 0.1), stripe(a, h + 0.1), white);
    }
    // Tapered white bulwark and a forward boarding gate.
    const rim = sign * (beam - 0.18);
    const tip = half - 2;
    rod([rim, deck + 0.12, tip], [rim, deck + 2.88, half - (low ? 5 : 8)], 0.125, white);
    for (const h of [0.48, 0.94]) {
      rod([rim, deck + h, tip], [sign * beam * 0.74, deck + h, half - 0.25], 0.04, silver);
      rod(
        [sign * beam * 0.74, deck + h, half - 0.25],
        [sign * 1.16, deck + h, half - 0.25],
        0.04,
        silver,
      );
      rod([rim, deck + h, -half + 0.3], [sign * 1.2, deck + h, -half + 0.3], 0.04, silver);
    }
    for (const x of [1.16, beam * 0.74]) {
      for (const z of [half - 0.25, -half + 0.3])
        rod([sign * x, deck, z], [sign * x, deck + 0.97, z], 0.04, silver);
    }
    for (const z of [-half + 1.6, -half + 2.7, -half + 3.8]) {
      rod([sign * 1.8, deck + 0.44, z], [sign * 3.6, deck + 0.44, z], 0.43, white, 12);
      for (const x of [2.1, 3.3])
        rod([sign * x, deck + 0.44, z], [sign * (x + 0.08), deck + 0.44, z], 0.445, navy, 12);
    }
    const rail = sign * (beam - 0.22);
    for (const [start, end] of [
      [-half + 0.3, -half + 5],
      [half - 5, half - 2],
    ] as const) {
      for (const h of [0.48, 0.94])
        rod([rail, deck + h, start], [rail, deck + h, end], 0.035, silver);
      for (let i = 0; i <= 5; i++) {
        const z = start + ((end - start) * i) / 5;
        rod([rail, deck, z], [rail, deck + 0.96, z], 0.04, silver);
      }
    }
    for (const z of [-half + 1, half - 2.6]) {
      rod([x, deck, z], [x, deck + 0.37, z], 0.13, navy);
      plate(x, deck + 0.38, z, 0.6, 0.1, 0.28, navy);
    }
  }
  loft(
    [
      [-half, beam, deck - 0.5, deck],
      [half - 2, beam, deck - 0.5, deck],
      [half - 0.4, beam * 0.84, deck - 0.32, deck],
      [half, beam * 0.78, deck - 0.25, deck],
    ],
    white,
  );
  const front = half - (solano ? 2.8 : low ? 4.6 : 5.3);
  cabin(yard, -half + 5, front, 2 * beam - 1.15, deck, 2.9, low ? 0.4 : 2.1, white);
  const bridge = low ? 9 : solano ? 10 : 7.5;
  if (!low) cabin(yard, -half + 5.6, bridge - 5.86, 2 * beam - 1.9, deck + 2.9, 2.5, 0, white);
  const roof = deck + 5.46;
  cabin(yard, bridge - 5.8, bridge, beam * 1.48, deck + 2.9, 2.56, 1.55, orange);
  for (const side of [-1, 1]) {
    const x = side * (beam - 1.55),
      z = -half + 7.2;
    const base = low ? deck + 2.9 : roof;
    plate(x, base + 0.56, z, 0.8, 1.16, 1.55, white, 0, 0.76, 1.05, -0.55);
    plate(x, base + 1.16, z - 0.55, 0.77, 0.16, 1.06, navy);
    for (let i = 0; i < 3; i++)
      plate(side * 1.6, base + 0.2, z + 2 + i * 1.6, 2.3, 0.4, 1.1, silver);
    plate(
      side * beam * 0.7,
      roof + 0.19,
      bridge - 3,
      0.32,
      0.23,
      0.4,
      side > 0 ? 0xbb2319 : 0x138c75,
    );
  }
  const z = bridge - 4.3;
  rod([0, roof, z], [0, roof + 3.6, z], 0.082, white);
  for (const sign of [-1, 1]) rod([sign * 1.2, roof, z], [0, roof + 2, z], 0.045, white);
  for (const h of [1.5, 2.8]) plate(0, roof + h, z, 3, 0.13, 0.24, silver);
  rod([0, roof + 3.6, z], [0, roof + 4.6, z], 0.026, navy);
}
