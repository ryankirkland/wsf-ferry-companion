import { stairRun } from "./jetStation";
import type { FastFerry } from "@/lib/data/fast-ferries";
import { surface, type shipyard } from "./shipyard";
type Yard = ReturnType<typeof shipyard>;
type V = [number, number, number];
const silver = 0xbac4c6,
  white = 0xe3e5df,
  dark = 0x24313b;
export function rails({ rod }: Yard, a: V, b: V, closeSpaced = false) {
  const at = (u: number, h: number): V => [
    a[0] + (b[0] - a[0]) * u,
    a[1] + h,
    a[2] + (b[2] - a[2]) * u,
  ];
  const n = Math.ceil(Math.hypot(b[0] - a[0], b[2] - a[2]) / 1.22);
  for (let i = 0; i <= n; i++) rod(at(i / n, 0), at(i / n, 1.04), 0.023, white);
  for (const y of closeSpaced
    ? [0.14, 0.32, 0.5, 0.68, 0.86, 1.04]
    : [0.22, 0.48, 0.74, 1.04])
    rod(
      at(0, y),
      at(1, y),
      y > 1 ? 0.026 : 0.014,
      closeSpaced ? white : silver,
    );
}

function relianceStern(
  { plate, rod, quad }: Pick<Yard, "plate" | "rod" | "quad">,
  L: number,
  D: number,
) {
  // The white transom spans the tunnel. Leave the centre open below
  // the bridge deck and keep the nozzle pairs clear beneath the stairs.
  plate(0, D + 0.054, -L + 0.09, 5.68, 1.16, 0.31, white, surface.name);
  plate(0, D + 0.64, -L + 0.09, 5.69, 0.048, 0.33, silver);
  for (const side of [-1, 1]) {
    // Radiused corners on the tunnel head, with a shaded return
    // into the arch. Share the bottom edge of the transom plate.
    const head = D - 0.526;
    const corner = (k: number, dz = 0): V => {
      const a = (k * Math.PI) / 16;
      return [
        side * (0.97 + 0.43 * Math.cos(a)),
        head - 0.43 * (1 - Math.sin(a)),
        -L - 0.065 + dz,
      ];
    };
    for (let i = 0; i < 8; i++) {
      const j = side > 0 ? i : i + 1,
        k = side > 0 ? i + 1 : i;
      const a = corner(j),
        b = corner(k);
      quad(a, b, [side * 1.4, head, b[2]], [side * 1.4, head, a[2]], white);
      quad(b, a, corner(j, 0.32), corner(k, 0.32), silver);
    }
    plate(
      side * 2.12,
      (head + 0.585) / 2,
      -L + 0.095,
      1.44,
      head - 0.585,
      0.32,
      white,
    );
    plate(side * 3.26, 1.125, -L + 0.035, 0.86, 1.08, 0.14, white);
    plate(side * 2.46, D + 0.31, -L + 0.56, 0.11, 0.64, 0.79, white);
    // Project the steps aft, away from the pontoon gate on either side.
    for (let i = 0; i < 5; i++) {
      const z = -L - 0.13 - i * 0.222;
      const y = D - (i + 1) * 0.208;
      plate(side * 3.26, y - 0.063, z, 0.84, 0.126, 0.245, white);
      plate(side * 3.26, y + 0.005, z, 0.69, 0.017, 0.158, silver);
    }
    for (const edge of [2.84, 3.68]) {
      const at = (t: number, h: number): V => [
        side * edge,
        D - 1.04 * t + h,
        -L - 1.08 * t,
      ];
      rod(at(0, -0.17), at(1, -0.17), 0.089, white);
      for (const t of [0, 0.5, 1])
        rod(at(t, -0.17), at(t, 1.04), 0.026, silver);
      for (const h of [0.54, 1.04]) {
        rod(at(1, h), at(0, h), 0.03, white);
        rod(at(0, h), [side * edge, D + h, -L + 0.08], 0.03, white);
      }
    }
  }
}

export function mastFrame(
  design: FastFerry["design"],
  roof: number,
  mast: number,
) {
  // The smaller sister vessels carry a compact aft-raked radar tree.
  const compact = design === "reliance";
  return (x: number, h: number): V => [
    x,
    roof + h * (compact ? 0.77 : 1),
    mast - (compact ? 0.215 * h : 0),
  ];
}

export function deckGear(
  { plate, rod, quad }: Yard,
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
  if (design === "reliance")
    relianceStern({ plate, rod, quad }, L - stairRun, D);
  const mast = pilot - half + 0.5;
  const atMast = mastFrame(design, roof, mast);
  if (foil) {
    // Seat the tripod and its outboard stays on welded feet.
    plate(0, roof - 0.008, mast, 0.4, 0.093, 0.42, dark);
    for (const side of [-1, 1])
      plate(side * 0.83, roof - 0.009, mast - 0.2, 0.23, 0.085, 0.25, silver);
  }
  rod(atMast(0, 0), atMast(0, 3.17), 0.067, white);
  for (const y of [1.15, 2.13, 2.78]) {
    plate(...atMast(0, y), 3.32 - y * 0.8, 0.083, 0.19, white);
    const hub = (rise: number): V => atMast(0, y + rise);
    rod(hub(0.04), hub(0.235), 0.159, silver, 12);
    rod(hub(0.235), hub(0.26), 0.17, dark, 12);
    rod(hub(0.26), hub(0.33), 0.158, white, 12);
  }
  plate(...atMast(0, 1.5), 2.13, 0.15, 0.24, white);
  for (const s of [-1, 1]) {
    rod([s * 0.83, roof, mast - 0.2], atMast(0, 2.13), 0.042, white);
    rod(atMast(s * 0.59, 2.12), atMast(s * 0.61, 3.77), 0.016, dark);
    // Aft and forward shrouds give the mast depth from abeam.
    rod([s * 0.19, roof + 0.09, mast - 0.48], atMast(0, 2.11), 0.031, silver);
    rod([s * 0.32, roof + 0.08, mast + 0.88], atMast(0, 1.46), 0.032, silver);
    const x = s * B * 0.36;
    rod([x, roof - 0.033, pilot], [x, roof + 0.133, pilot], 0.053, white);
    plate(x - s * 0.087, roof + 0.213, pilot, 0.027, 0.173, 0.196, dark);
    const light = (y: number): V => [x, roof + y, pilot];
    rod(light(0.13), light(0.167), 0.086, dark, 10);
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
    const rafts =
      design === "rich-passage"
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
      const a = s * (design === "reliance" && z < 0 ? 2.1 : B * 0.73);
      plate(a, D + 0.09, z, 0.37, 0.16, 0.79, silver);
      for (const u of [-0.21, 0.21])
        rod([a, D + 0.11, z + u], [a, D + 0.49, z + u], 0.099, dark);
    }
    if (foil) {
      const y = top + 0.11;
      const aft = back * L;
      if (design === "rich-passage") {
        // Low longitudinal cowls inboard of the independently mounted pipes.
        const cowl = s * B * 0.4;
        plate(cowl, y + 0.185, aft + 4.56, 0.56, 0.42, 3.08, white);
        plate(cowl, y + 0.4, aft + 4.56, 0.59, 0.046, 3.12, silver);
        for (const gap of [-0.15, 0.15]) {
          const pipe = (t: number): V => [
            s * B * 0.63 + gap,
            y + t * 1.41,
            aft + 1.44 - t * 0.72,
          ];
          rod(pipe(-0.016), pipe(0.056), 0.185, dark, 12);
          rod(pipe(0.04), pipe(0.08), 0.142, silver, 10);
          rod(pipe(0.07), pipe(1), 0.098, 0x908a80, 10);
          rod(pipe(0.94), pipe(1.01), 0.104, silver, 10);
          rod(pipe(1.01), pipe(1.016), 0.081, 0x191f21, 10);
        }
      } else {
        // Reliance and Lady Swift carry the canisters fore-and-aft on
        // outboard cradles, just forward of the mushroom vents.
        const a = s * B * 0.772;
        const z = -L * 0.205;
        const axis = (u: number): V => [a, y + 0.39, z + u];
        // Each rod is capped only at its destination.
        for (const end of [-0.665, 0.665])
          rod(axis(0), axis(end), 0.312, white, 16);
        for (const u of [-0.41, 0.41]) {
          plate(a, y + 0.072, z + u, 0.57, 0.19, 0.105, dark);
          rod(axis(u - 0.022), axis(u + 0.022), 0.324, silver, 16);
        }
        const rail = (u: number, h: number): V => [s * B * 0.59, y + h, z + u];
        for (const u of [-0.62, 0.4, 1.42])
          rod(rail(u, -0.04), rail(u, 0.93), 0.024, white);
        for (const h of [0.48, 0.93])
          rod(rail(-0.62, h), rail(1.42, h), 0.023, white);

        // Bicycle hooks hang below the canopy, leaving the aisle clear.
        const rack = -L * 0.744;
        plate(s * 1.88, top - 0.09, rack, 2.12, 0.17, 0.12, silver);
        for (let i = 0; i < 5; i++) {
          const hook = (h: number, u: number): V => [
            s * (1 + i * 0.44),
            top - h,
            rack + u,
          ];
          rod(hook(0.16, 0), hook(0.96, 0), 0.017, 0x526068, 6);
          rod(hook(0.96, 0), hook(0.96, -0.51), 0.016, 0x617077, 6);
          rod(hook(0.96, -0.51), hook(0.57, 0), 0.014, 0x48565c, 6);
        }
      }
      continue;
    }
    if (design === "enetai") continue;
    const vent =
      (design === "finest" ? -0.72 : design === "solano" ? -0.55 : back) * L +
      1.27;
    const y = back > -0.6 ? top + 0.14 : top + 2.36;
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
    plate(trunk, y + 0.29, vent, 1.23, 0.65, 1.56, white);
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
