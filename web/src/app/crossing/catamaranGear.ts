import type { FastFerry } from "@/lib/data/fast-ferries";
import type { shipyard } from "./shipyard";
type Yard = ReturnType<typeof shipyard>;
type V = [number, number, number];
const silver = 0xbac4c6,
  white = 0xe3e5df,
  dark = 0x24313b;
export function rails({ rod }: Yard, a: V, b: V) {
  const at = (u: number, h: number): V => [
    a[0] + (b[0] - a[0]) * u,
    a[1] + h,
    a[2] + (b[2] - a[2]) * u,
  ];
  const n = Math.ceil(Math.hypot(b[0] - a[0], b[2] - a[2]) / 1.22);
  for (let i = 0; i <= n; i++) rod(at(i / n, 0), at(i / n, 1.04), 0.023, white);
  for (const y of [0.22, 0.48, 0.74, 1.04])
    rod(at(0, y), at(1, y), y > 1 ? 0.026 : 0.014, silver);
}

export function deckGear(
  { plate, rod }: Yard,
  L: number,
  B: number,
  D: number,
  roof: number,
  pilot: number,
  half: number,
  foil: boolean,
  back: number,
  top: number,
  design: FastFerry["design"],
) {
  const mast = pilot - half + 0.5;
  rod([0, roof, mast], [0, roof + 3.17, mast], 0.067, white);
  for (const y of [1.15, 2.13, 2.78]) {
    plate(0, roof + y, mast, 3.32 - y * 0.8, 0.083, 0.19, white);
    const hub = (rise: number): V => [0, roof + y + rise, mast];
    rod(hub(0.04), hub(0.235), 0.159, silver, 12);
    rod(hub(0.235), hub(0.26), 0.17, dark, 12);
    rod(hub(0.26), hub(0.33), 0.158, white, 12);
  }
  plate(0, roof + 1.5, mast, 2.13, 0.15, 0.24, white);
  for (const s of [-1, 1]) {
    rod([s * 0.83, roof, mast - 0.2], [0, roof + 2.13, mast], 0.042, white);
    rod(
      [s * 0.59, roof + 2.12, mast],
      [s * 0.61, roof + 3.77, mast],
      0.016,
      dark,
    );
    // Aft and forward shrouds give the mast depth from abeam.
    rod(
      [s * 0.19, roof + 0.09, mast - 0.48],
      [0, roof + 2.11, mast],
      0.031,
      silver,
    );
    rod(
      [s * 0.32, roof + 0.08, mast + 0.88],
      [0, roof + 1.46, mast],
      0.032,
      silver,
    );
    const x = s * B * 0.36;
    plate(x, roof + 0.062, pilot, 0.22, 0.15, 0.28, dark);
    const light = (y: number): V => [x, roof + y, pilot];
    rod(light(0.13), light(0.167), 0.099, dark, 10);
    plate(
      x,
      roof + 0.218,
      pilot,
      0.134,
      0.108,
      0.139,
      s > 0 ? 0x26e594 : 0xff481a,
      19,
    );
    rod(light(0.269), light(0.298), 0.096, dark, 10);
    // Liferaft canisters, cradle bands and deck bollards.
    const rafts = foil
      ? [L * 0.64]
      : design === "finest"
        ? [L * 0.83]
        : design === "solano"
          ? [-L * 0.86]
          : [];
    for (const z of rafts) {
      const a = s * B * 0.56;
      plate(a, D + 0.18, z, 1.31, 0.32, 0.54, silver);
      rod([a - 0.64, D + 0.56, z], [a + 0.64, D + 0.56, z], 0.346, white, 16);
      for (const u of [-0.38, 0.38])
        rod([a + u, D + 0.56, z], [a + u + 0.045, D + 0.56, z], 0.36, dark, 16);
    }
    for (const z of [-L * 0.92, L * 0.746]) {
      const a = s * B * 0.73;
      plate(a, D + 0.09, z, 0.37, 0.16, 0.79, silver);
      for (const u of [-0.21, 0.21])
        rod([a, D + 0.11, z + u], [a, D + 0.49, z + u], 0.099, dark);
    }
    if (design === "enetai") continue;
    const vent =
      (design === "finest" ? -0.72 : design === "solano" ? -0.55 : back) * L +
      1.27;
    const y = foil || back > -0.6 ? top + 0.14 : top + 2.36;
    if (design === "finest" || design === "solano") {
      plate(s * B * 0.56, y + 0.018, vent, 1.37, 0.102, 1.7, dark);
      for (let j = 0; j < 4; j++)
        plate(
          s * (B * 0.56 + 0.618),
          y + 0.18 + j * 0.09,
          vent,
          0.036,
          0.049,
          1.21,
          0x65747a,
        );
    }
    const trunk = s * B * 0.56;
    if (foil) {
      plate(trunk, y + 0.066, vent, 1.36, 0.15, 1.68, 0x505b5c);
      plate(
        trunk,
        y + 0.33,
        vent,
        1.29,
        0.58,
        1.63,
        white,
        0,
        1.15,
        1.36,
        -0.086,
      );
      plate(trunk, y + 0.604, vent - 0.086, 1.19, 0.058, 1.42, silver);
      for (let i = 0; i < 5; i++)
        plate(
          trunk + s * (0.63 - 0.009 * i),
          y + 0.21 + i * 0.064,
          vent - 0.088,
          0.04,
          0.039,
          0.79,
          0x3b494b,
        );
    } else plate(trunk, y + 0.29, vent, 1.23, 0.65, 1.56, white);
    for (let j = 0; j < 8; j++)
      plate(
        s * B * 0.56,
        y + 0.64,
        vent - 0.52 + j * 0.15,
        0.95,
        0.02,
        0.087,
        dark,
      );
    if (foil) {
      for (const gap of [-0.19, 0.19]) {
        const px = s * B * 0.53 + gap;
        const tube = (t: number): V => [
          px,
          y + 0.46 + t * 0.89,
          vent - 0.49 * t,
        ];
        rod(tube(0), tube(1), 0.109, 0x616764, 10);
        rod(tube(0.88), tube(1.02), 0.122, silver, 10);
        rod(tube(1.02), tube(1.03), 0.094, 0x191f21, 10);
      }
    }
    // Segmented life rings on the aft bulkhead.
    const ring = (i: number): V => [
      s * B * 0.62 + 0.32 * Math.cos((i * Math.PI) / 12),
      D + 1.27 + 0.32 * Math.sin((i * Math.PI) / 12),
      back * L - 0.124,
    ];
    for (let i = 0; i < 24; i++)
      rod(ring(i), ring(i + 1), 0.069, i % 6 ? 0xed5626 : white);
  }
}
