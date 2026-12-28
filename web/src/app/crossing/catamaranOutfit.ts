import type { shipyard } from "./shipyard";
import { mastFrame } from "./catamaranGear";
import { stairRun } from "./jetStation";
import type { FastFerry } from "@/lib/data/fast-ferries";

type Yard = ReturnType<typeof shipyard>;
const zinc = 0x9ca9ae,
  graphite = 0x182531,
  white = 0xe3e4dd,
  ochre = 0xf7bf46;
type P = [number, number, number];

export function outfit(
  yard: Yard,
  boat: FastFerry,
  deck: number,
  back: number,
  top: number,
  base: number,
  pilot: number,
  half: number,
  span: number,
) {
  const { plate, rod } = yard;
  const L = boat.lengthM / 2,
    B = boat.beamM / 2;
  const foil = boat.engines === 4;
  const roof = base + 2.24,
    mast = pilot - half + 0.5;
  const atMast = mastFrame(boat.design, roof, mast);
  if (boat.slug === "commander") {
    // A separate forward scanner clears the mast-mounted array.
    const forward = mast + 2.07;
    plate(0, roof + 0.07, forward, 0.64, 0.17, 0.56, zinc);
    rod([0, roof + 0.14, forward], [0, roof + 0.77, forward], 0.128, white);
    plate(0, roof + 0.83, forward, 0.42, 0.15, 0.34, graphite);
    for (const [x, y, z] of [
      atMast(0, 2.46),
      [0, roof + 0.901, forward] as P,
    ]) {
      plate(x, y + 0.058, z, 2.07, 0.116, 0.151, 0x164981);
      plate(x, y + 0.121, z, 2.07, 0.025, 0.155, zinc);
    }
  }
  // Radar scanner, navigation receivers and whip aerials.
  plate(0, roof + 0.12, mast, 1.13, 0.26, 0.82, zinc);
  for (const side of [-1, 1]) {
    const a = side * span * 0.69;
    rod([a, roof, mast + 0.49], [a, roof + 0.77, mast + 0.49], 0.041, zinc);
    rod(
      [a, roof + 0.76, mast + 0.49],
      [a, roof + 2.28 + side * 0.21, mast + 0.49],
      0.017,
      graphite,
    );
    plate(a, roof + 0.06, mast + 0.49, 0.24, 0.13, 0.24, graphite);
    const offset = side * (foil ? 0.71 : 1.17);
    rod(
      [offset, roof + 0.04, pilot],
      [offset, roof + 0.21, pilot],
      0.19,
      graphite,
      12,
    );
    rod(
      [offset, roof + 0.21, pilot],
      [offset, roof + 0.52, pilot],
      0.265,
      white,
      16,
    );
    rod(
      [offset, roof + 0.52, pilot],
      [offset, roof + 0.58, pilot],
      0.21,
      zinc,
      12,
    );
    rod(atMast(0, 2.09), [side * 0.84, roof + 0.08, mast + 0.84], 0.022, zinc);
    plate(...atMast(side * 0.68, 1.59), 0.45, 0.086, 0.27, graphite);
    // Searchlights and brow gutter. Dark seals under the pilothouse cap.
    const x = side * (span - 0.34);
    const lightZ =
      pilot +
      half -
      (boat.design === "solano" || boat.design === "finest" ? 1.37 : 0.35);
    plate(x, roof + 0.1, lightZ, 0.21, 0.22, 0.24, graphite);
    rod(
      [x, roof + 0.32, lightZ - 0.21],
      [x, roof + 0.32, lightZ + 0.16],
      0.165,
      zinc,
      12,
    );
    rod(
      [x, roof + 0.32, lightZ + 0.16],
      [x, roof + 0.32, lightZ + 0.19],
      0.139,
      0xf1ebd1,
      12,
    );
    plate(
      side * (span + 0.067),
      roof - 0.154,
      pilot - 0.46,
      0.09,
      0.097,
      half * 2 - 1.31,
      graphite,
    );
    // Toe rail and cleats beside the open afterdeck.
    const inset = boat.design === "reliance" ? stairRun : 0;
    const run = foil ? 1.25 - inset : L * (1 + back);
    plate(
      side * B * 0.918,
      deck + 0.062,
      -L + inset + run * 0.5,
      0.106,
      0.114,
      run,
      zinc,
    );
    // Lifesaving stations on rail, with retroreflective tape and throw line.
    const hub: P = [
      side * B * 0.92,
      deck + 0.72,
      boat.design === "reliance" ? -L + 3.48 : -L * 0.918,
    ];
    for (let i = 0; i < 24; i++) {
      const pt = (j: number, r: number): P => [
        hub[0],
        hub[1] + r * Math.cos((j * Math.PI) / 12),
        hub[2] + r * Math.sin((j * Math.PI) / 12),
      ];
      rod(pt(i, 0.296), pt(i + 1, 0.296), 0.068, i % 6 ? 0xff5424 : white);
      if (i % 3 === 0) rod(pt(i, 0.395), pt(i + 3, 0.395), 0.014, zinc, 4);
    }
    if (boat.design === "reliance") {
      // Paired raised grab rails over the forward edge of the saloon.
      const point = (angle: number, h: number): P => [
        side * B * 0.77,
        top + 0.09 + h,
        L * 0.393 + 0.29 * Math.cos(angle),
      ];
      for (const a of [0, Math.PI])
        rod(point(a, 0), point(a, 0.39), 0.033, white);
      for (let k = 0; k < 10; k++) {
        const bow = (j: number) =>
          point((j * Math.PI) / 10, 0.39 + 0.29 * Math.sin((j * Math.PI) / 10));
        rod(bow(k), bow(k + 1), 0.033, white);
      }
      // Ring mounted on the slanted rail below the arch.
      const pt = (k: number): P => {
        const z = 0.767 * L + 0.277 * Math.sin((k * Math.PI) / 12);
        const x = B * (0.933 - (0.133 * (z / L - 0.49)) / (0.921 - 0.49));
        return [
          side * (x + 0.074),
          deck + 0.733 + 0.277 * Math.cos((k * Math.PI) / 12),
          z,
        ];
      };
      for (let k = 0; k < 24; k++)
        rod(pt(k), pt(k + 1), 0.059, k % 6 ? 0xf24a23 : white, 6);
    }
    if (boat.design === "enetai") continue;
    // Companionway fittings and handrails either side of the aft door.
    const aft = back * L;
    plate(side * 0.55, deck + 1.09, aft - 0.038, 0.097, 2.18, 0.08, zinc);
    rod(
      [side * 0.66, deck + 0.76, aft - 0.15],
      [side * 0.66, deck + 1.49, aft - 0.15],
      0.035,
      zinc,
    );
    for (const y of [0.76, 1.49])
      rod(
        [side * 0.66, deck + y, aft - 0.15],
        [side * 0.66, deck + y, aft],
        0.03,
        zinc,
      );
    const section = foil ? 1.2 : 1.76;
    for (let i = 0; i < 3; i++) {
      const u = side * (0.84 + i * 0.13);
      plate(u, deck + 0.39, aft - 0.066, 0.045, 0.54, 0.065, 0x52616a);
    }
    plate(
      side * section,
      deck + 1.98,
      aft - 0.082,
      0.48,
      0.106,
      0.14,
      0xeee5c9,
    );
    // Aft vents, service covers and drain pipes on the main roof.
    const y = top + 0.13;
    if (foil) {
      const z = aft + 2.45;
      plate(side * B * 0.37, y + 0.03, z, 0.85, 0.095, 0.89, 0x65737b);
      plate(side * B * 0.37, y + 0.09, z, 0.76, 0.052, 0.8, white);
      rod(
        [side * B * 0.68, y + 0.02, z],
        [side * B * 0.68, y + 0.33, z],
        0.079,
        zinc,
      );
      rod(
        [side * B * 0.68, y + 0.33, z],
        [side * B * 0.68, y + 0.39, z],
        0.14,
        white,
      );
    }
  }
  if (boat.design === "enetai") return cycleBay(yard, deck, L);
  const aft = back * L;
  plate(0, deck + 1.045, aft - 0.05, 1, 2.09, 0.1, white);
  plate(0, deck + 1.43, aft - 0.113, 0.74, 0.92, 0.044, graphite);
  plate(0.35, deck + 0.87, aft - 0.14, 0.17, 0.045, 0.07, zinc);
  plate(0, deck + 0.04, aft - 0.23, 1.11, 0.073, 0.39, ochre);
}

function cycleBay({ rod, plate }: Yard, D: number, L: number) {
  // Stainless hoops leave the gate and the path between the rafts clear.
  const z = -L * 0.816;
  for (const side of [-1, 1]) {
    for (const end of [-1, 1])
      plate(side * 2.76, D + 0.064, z + end * 0.54, 2.96, 0.13, 0.11, graphite);
    for (let i = 0; i < 7; i++) {
      const x = side * (1.54 + 0.407 * i);
      for (const end of [-1, 1])
        rod(
          [x, D + 0.1, z + end * 0.54],
          [x, D + 0.99, z + end * 0.49],
          0.032,
          zinc,
        );
      rod([x, D + 0.99, z - 0.49], [x, D + 0.99, z + 0.49], 0.032, zinc);
    }
  }
  const pt = (x: number, y: number): P => [1.75, D + 0.04 + y, z + x];
  for (const hub of [-0.54, 0.54]) {
    const rim = (i: number) =>
      pt(
        hub + 0.34 * Math.cos((i * Math.PI) / 9),
        0.34 + 0.34 * Math.sin((i * Math.PI) / 9),
      );
    for (let i = 0; i < 18; i++) {
      rod(rim(i), rim(i + 1), 0.032, graphite, 5);
      if (i % 3 === 0) rod(pt(hub, 0.34), rim(i), 0.007, zinc, 3);
    }
  }
  for (const [x, y, u, v] of [
    [-0.54, 0.34, -0.15, 0.87],
    [-0.15, 0.87, 0.38, 0.81],
    [0.38, 0.81, 0.54, 0.34],
    [-0.15, 0.87, 0, 0.3],
    [0, 0.3, -0.54, 0.34],
    [0, 0.3, 0.38, 0.81],
  ] as const)
    rod(pt(x, y), pt(u, v), 0.028, 0x9b4929);
  plate(1.75, D + 0.98, z - 0.15, 0.15, 0.09, 0.23, graphite);
  rod(pt(0.38, 0.81), pt(0.33, 1.01), 0.026, zinc);
  rod([1.48, D + 1.05, z + 0.33], [2.02, D + 1.05, z + 0.33], 0.02, graphite);
}
