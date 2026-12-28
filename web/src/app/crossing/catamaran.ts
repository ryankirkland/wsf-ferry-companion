import { enetai } from "./enetai";
import { saloon } from "./catamaranSaloon";
import { outfit } from "./catamaranOutfit";
import type { FastFerry } from "@/lib/data/fast-ferries";
import { shipyard, surface } from "./shipyard";
import { stairRun } from "./jetStation";
import { deckGear, rails } from "./catamaranGear";

type V = [number, number, number];
const white = 0xedece7,
  black = 0x17222c,
  orange = 0xf55226,
  glass = 0x132734,
  metal = 0xaab3b3;
// In metres, +Z is the bow. Stations trace the outsides of the demi-hulls.
// The bridge deck stops short of the stems on the foil-assisted boats.
export function catamaran(boat: FastFerry) {
  const yard = shipyard(),
    { plate, quad, rod, loft } = yard;
  function facing(
    sign: number,
    a: V,
    b: V,
    c: V,
    d: V,
    color: number,
    material = 0,
  ) {
    if (sign > 0) quad(a, b, c, d, color, material);
    else quad(b, a, d, c, color, material);
  }
  const { design } = boat,
    rp = design === "rich-passage",
    foil = rp || design === "reliance",
    tall = design === "solano" || design === "finest",
    finest = design === "finest",
    solano = design === "solano";
  const L = boat.lengthM / 2,
    B = boat.beamM / 2,
    D = foil ? 1.67 : finest ? 3.22 : 2.66;
  // The aft steps of Reliance and Lady Swift sit within the published
  // length. Tuck the transoms forward without shifting the boarding gate.
  const landing = design === "reliance" ? stairRun : 0;
  const aftZ = (t: number) => t * L + landing * Math.max(0, (-0.78 - t) / 0.22);
  // The outer shoulders rise above the flat boarding deck on the sisters.
  const sisters = design === "reliance";
  const rise = (t: number) => (sisters ? Math.max(0, t - 0.7) * 0.83 : 0);
  const paint = rp ? white : 0x0b5874;
  const nose = foil ? 0.49 : finest ? 0.58 : 0.64,
    back = rp ? -0.67 : foil ? -0.51 : finest ? -0.86 : solano ? -0.75 : -0.49;
  const top = D + (foil ? 2.38 : 2.72);
  for (const sign of [-1, 1]) {
    const axis = sign * B * 0.72;
    const stations = [
      [-1, foil ? 0.745 : 0.86],
      [-0.986 + (design === "enetai" ? 0.43 / L : 0), 0.88],
      [-0.952, foil ? 0.97 : 0.921],
      [-0.89, 1],
      [0.45, 1],
      [0.7, 0.93],
      [0.83, 0.78],
      [0.92, 0.54],
      [0.985, 0.19],
      [1, 0.018],
    ] as const;
    // Pull the waterline aft of the gunwale, pinching the stem rather
    // than ending the tunnel with a flat wall.
    // Follow the stem rake through the boot stripe. Closely spaced
    // points on either side of each chine keep the deck edge crisp
    // while the normal rolls continuously along the topsides.
    const chine = finest ? 1.14 : rp ? 0.62 : 0.38;
    for (const [lo, hi, color] of [
      [-1.35, chine, black],
      [chine, D - 0.024, paint],
    ] as const) {
      const rings = stations.map(([t, width]) => {
        const flare = Math.max(0, (t - 0.67) / 0.33) ** 2;
        const point = (x: number, h: number): V => {
          const f = Math.max(0, h / D);
          const swell = 0.83 + 0.17 * f + 0.041 * Math.sin(f * Math.PI);
          return [
            axis + x * B * 0.28 * width * swell,
            h + rise(t) * f,
            aftZ(t) -
              flare * (D - h) * 0.48 +
              (foil
                ? Math.max(0, -t - 0.89) ** 2 * Math.max(0, 0.36 - h) * 24
                : 0) +
              (design === "enetai" && t === -1 ? 0.43 : 0),
          ];
        };
        const mid = (lo + hi) / 2;
        const levels = [lo, lo + 0.041, mid, hi - 0.041, hi];
        const left = levels.map((h) => point(-1, h));
        const right = levels.map((h) => point(1, h));
        if (t === -1 || t === 1)
          for (let i = 1; i < levels.length; i++)
            facing(t, left[i - 1]!, right[i - 1]!, right[i]!, left[i]!, color);
        return [
          point(-0.976, lo),
          point(0.976, lo),
          ...right,
          point(0.976, hi),
          point(-0.976, hi),
          ...left.reverse(),
        ];
      });
      yard.skin(rings, color, surface.enamel);
    }
    for (let i = 1; i < stations.length; i++) {
      const [a, w] = stations[i - 1]!,
        [b, h] = stations[i]!;
      if (rp && a >= 0.45) continue;
      if (sisters) {
        // The rubbing strip sits below the name and dies into the hull
        // before the shoulders sweep up towards the stems.
        const rail = (t: number, width: number): V => [
          axis + sign * B * 0.278 * width,
          D - 0.47,
          aftZ(t),
        ];
        const rubber = 0x364147;
        if (a < 0.45) rod(rail(a, w), rail(b, h), 0.046, rubber, 10);
        else if (a === 0.45)
          rod(rail(a, w), rail(0.538, 0.958), 0.046, rubber, 10, 0.009);
        if (a >= 0.45) {
          const rim = (t: number, width: number, height: number): V => [
            axis + sign * (B * 0.28 * width + 0.014),
            D + rise(t) + height,
            t * L,
          ];
          const depth = (t: number) => 0.086 + 0.24 * (1 - t);
          facing(
            sign,
            rim(a, w, 0.035),
            rim(b, h, 0.035),
            rim(b, h, -depth(b)),
            rim(a, w, -depth(a)),
            white,
          );
          rod(rim(a, w, 0.018), rim(b, h, 0.018), 0.043, white);
        }
      } else
        rod(
          [
            axis + sign * B * 0.28 * w,
            D - 0.11,
            aftZ(a) + (design === "enetai" && a === -1 ? 0.43 : 0),
          ],
          [axis + sign * B * 0.28 * h, D - 0.11, aftZ(b)],
          0.073,
          black,
        );
      if (foil && !rp && a >= 0.83) {
        // The individual bows extend beyond the common foredeck.
        // Carry a pale gunwale around the exposed nonskid surface.
        const cap = (t: number, breadth: number, side: number): V => [
          axis + side * B * 0.28 * breadth,
          D - 0.012 + rise(t),
          L * t,
        ];
        quad(
          cap(a, w, -1),
          cap(b, h, -1),
          cap(b, h, 1),
          cap(a, w, 1),
          0x9aa3a1,
        );
        for (const side of [-1, 1]) {
          rod(cap(a, w, side), cap(b, h, side), 0.038, white);
        }
      }
    }
    // Waterjet transoms, steering nozzles and reversing buckets.
    for (const off of foil ? [-0.34, 0.34] : [0]) {
      const darkJet = 0x273038,
        r = foil ? 0.26 : 0.53,
        x = axis + off;
      // The end cap used to occlude the entire nozzle. Set a short
      // recess into the transom and expose the steering buckets.
      rod(
        [x, 0.32, -L + landing + 0.08],
        [x, 0.32, -L + landing - 0.041],
        r,
        darkJet,
        14,
      );
      plate(x, 0.32, -L + landing - 0.034, r * 1.71, r * 1.32, 0.046, black);
      plate(
        x,
        0.32 + r * 0.69,
        -L + landing - 0.024,
        r * 1.94,
        0.09,
        0.085,
        metal,
      );
      for (const s of [-1, 1])
        plate(
          x + s * r * 0.91,
          0.32,
          -L + landing - 0.027,
          0.064,
          r * 1.37,
          0.079,
          metal,
        );
      plate(x, 0.44, -L + landing + 0.24, r * 2.2, 0.17, 0.46, black);
    }
  }
  if (foil) plate(0, -0.48, -L * 0.48, B * 1.56, 0.108, 0.76, metal);
  const end = rp ? 0.987 : foil ? 0.944 : 1;
  const railWidth = design === "enetai" ? 0.678 : 0.8;
  const railEnd = end - (sisters ? 0.023 : 0.05);
  // A rounded black rubbing strip follows the curved lip of the foredeck.
  const bow: [number, number, number, number][] = tall
    ? [
        [0.942 * L, B * 0.813, D - 0.36, D],
        [0.961 * L, B * 0.779, D - 0.35, D],
        [0.974 * L, B * 0.726, D - 0.33, D],
        [0.987 * L, B * 0.621, D - (solano ? 0.39 : 0.3), D],
        [0.995 * L, B * 0.49, D - (solano ? 0.43 : 0.28), D],
        [L, B * 0.25, D - (solano ? 0.45 : 0.28), D],
      ]
    : foil
      ? [[L * end, B * (rp ? 0.764 : 0.807), D - 0.28, D]]
      : [
          [0.875 * L, 0.894 * B, D - 0.41, D],
          [0.918 * L, 0.827 * B, D - 0.35, D],
          [0.957 * L, 0.69 * B, D - 0.29, D],
          [0.984 * L, 0.48 * B, D - 0.28, D],
          [L, 0.238 * B, D - 0.28, D],
        ];
  if (!foil) {
    for (const sign of [-1, 1]) {
      let prev: V = [sign * B * 0.92, D - 0.12, 0.79 * L];
      for (const [z, width] of bow) {
        const next: V = [sign * width, D - 0.12, z - 0.14];
        rod(prev, next, 0.14, black);
        prev = next;
      }
    }
    rod(
      [-B * 0.25, D - 0.12, L - 0.14],
      [B * 0.25, D - 0.12, L - 0.14],
      0.14,
      black,
    );
  }
  loft(
    [
      [
        -L + landing + (design === "enetai" ? 0.43 : 0.042),
        B * 0.945,
        D - 0.53,
        D,
      ],
      [-L * 0.85, B * 0.939, D - 0.68, D],
      [0.67 * L, B * 0.941, D - 0.64, D],
      [0.79 * L, B * 0.92, D - 0.56, D],
      ...bow,
    ],
    white,
    0,
    0,
    surface.enamel,
    solano ? surface.enamel : 0,
  );
  plate(0, D + 0.015, 0, B * 1.8, 0.03, L * 1.61, 0xa5a8a5);
  // Continuous dark spandrels with individual inset panes and an open boarding recess.
  function cabin(
    a: number,
    b: number,
    y: number,
    h: number,
    w: number,
    n: number,
    lean: number,
  ) {
    const run = b - a,
      mid = (b + a) / 2;
    const entry = design === "enetai" && b > 0;
    // The two outer bays project beyond the recessed centre doors.
    const wall = (x: number, width: number, recess: number) =>
      plate(
        x,
        y + h / 2,
        mid - recess / 2,
        width,
        h,
        run - recess,
        white,
        surface.enamel,
        width,
        run - lean - recess,
        -lean / 2,
      );
    if (entry) {
      wall(0, 2.06, 0.54);
      for (const side of [-1, 1]) wall((side * (w + 1.03)) / 2, w - 1.03, 0);
    } else wall(0, 2 * w, 0);
    if (sisters) {
      // Keep the bike rack under the level section. The last part of
      // the canopy drops and rounds off above the transom stairs.
      const width = w + 0.155;
      loft(
        [
          [-0.891 * L, width - 0.68, top - 0.307, top - 0.207],
          [-0.878 * L, width - 0.34, top - 0.278, top - 0.163],
          [-0.835 * L, width - 0.118, top - 0.189, top - 0.054],
          [-0.75 * L, width - 0.029, top - 0.055, top + 0.079],
          [-0.63 * L, width, top - 0.02, top + 0.11],
          [b - lean + 0.175, width, top - 0.02, top + 0.11],
        ],
        white,
      );
      const hatch = -0.66 * L;
      plate(0, top + 0.13, hatch, 2.24, 0.089, 1.09, metal);
      plate(0, top + 0.285, hatch, 2.12, 0.26, 1.01, white, 0, 1.97, 0.84);
    } else
      plate(
        0,
        y + h + 0.045,
        mid - lean / 2 - (rp ? (a + 0.885 * L) / 2 : 0),
        2 * w + 0.31 + (rp ? 0.74 : 0),
        0.13,
        run - lean + 0.35 + (rp ? a + 0.885 * L : 0),
        white,
      );
    for (const s of [-1, 1]) {
      if (rp) {
        // Narrow nonskid gallery with two cables below the window sills.
        const x = s * B * 0.936;
        plate(s * (w + 0.214), D + 0.062, mid, 0.44, 0.078, run, 0x828c90);
        for (const level of [0.223, 0.412])
          rod([x, D + level, a], [x, D + level, b], 0.014, 0x777f84);
        for (let i = 0; i <= 8; i++) {
          const z = a + (run * i) / 8;
          rod([x, D + 0.09, z], [x, D + 0.439, z], 0.018, metal);
          plate(x, D + 0.116, z, 0.084, 0.045, 0.13, 0x727e83);
        }
      }
      // The foil boats have an uninterrupted side screen with a long
      // radiused front light. The outer skin encloses the saloon.
      const step = (run - (sisters ? 1.49 : 1)) / (foil ? n + 1 : n);
      for (let i = 0; i < n; i++) {
        const z = a + 0.42 + (i + 0.5) * step;
        const gap = foil ? 0.019 : 0.065;
        if (i === n - 1 && lean > 0.2) {
          const pane = (u: number, edge: boolean): V => [
            s * (w + (foil ? 0.0455 : 0.034)),
            y + h * (foil ? 0.3455 + 0.445 * u : 0.33 + 0.47 * u),
            edge
              ? b -
                0.21 -
                (foil
                  ? 0.045 +
                    (sisters
                      ? 2.48 * (1 - Math.sqrt(1 - u ** 1.29))
                      : 1.92 * (1 - Math.sqrt(1 - u * u)))
                  : lean * u + 0.36 * u ** 3)
              : z - step / 2 + (foil ? 0.007 : 0.03),
          ];
          if (foil) {
            rod(pane(0, false), pane(1, false), 0.019, black);
            // Continue the neighbouring frame over the gasket joint.
            for (const u of [0, 1]) {
              const [x, level, start] = pane(u, false);
              rod([x, level, start - 0.045], pane(u, true), 0.052, black);
            }
          }
          // Equal angles keep the edge smooth where it meets the top gasket.
          const rows = foil ? 16 : 8;
          const level = (k: number) =>
            foil ? Math.sin((Math.PI * 0.5 * k) / rows) : k / rows;
          for (let k = 0; k < rows; k++) {
            const low = level(k),
              high = level(k + 1);
            facing(
              -s,
              pane(low, false),
              pane(low, true),
              pane(high, true),
              pane(high, false),
              glass,
              surface.tinted,
            );
            if (foil) rod(pane(low, true), pane(high, true), 0.05, black);
          }
          continue;
        }
        rod(
          [s * (w + 0.04), y + h * 0.32, z - step / 2],
          [s * (w + 0.04), y + h * 0.8, z - step / 2],
          foil ? 0.017 : 0.023,
          foil ? black : metal,
        );
        plate(
          s * (w + 0.012),
          y + h * 0.568,
          z,
          0.032,
          h * 0.49,
          step - gap,
          black,
        );
        plate(
          s * (w + 0.035),
          y + h * 0.568,
          z,
          0.021,
          h * 0.445,
          step - gap - (foil ? 0.016 : 0.05),
          glass,
          surface.tinted,
        );
        if (!foil && i % 3 === 1)
          rod(
            [s * (w + 0.048), y + h * 0.36, z],
            [s * (w + 0.048), y + h * 0.78, z],
            0.013,
            metal,
          );
      }
    }
    if (y === D && !entry) {
      const depth = b + 0.008;
      plate(
        0,
        y + 1.04,
        depth,
        0.98,
        2.08,
        0.092,
        metal,
        surface.steel,
        0.98,
        0.092,
        -lean * (2.08 / h),
      );
      const door = (x: number, v: number, inset = 0): V => [
        x,
        y + h * v,
        b - lean * v + 0.075 + inset,
      ];
      quad(
        door(-0.46, 0.01),
        door(0.46, 0.01),
        door(0.46, 0.85),
        door(-0.46, 0.85),
        white,
      );
      quad(
        door(-0.35, 0.41, 0.022),
        door(0.35, 0.41, 0.022),
        door(0.35, 0.78, 0.022),
        door(-0.35, 0.78, 0.022),
        glass,
        surface.tinted,
      );
      rod(door(0.32, 0.37), door(0.46, 0.37), 0.038, black);
    }
    for (const dir of [-1, 1]) {
      for (let i = 0; i < 8; i++) {
        if (dir > 0 && y === D && (i === 3 || i === 4)) continue;
        const p = (t: number, v: number): V => {
          const level = v;
          return [
            dir * (t - 4) * w * 0.233,
            y + h * level,
            dir > 0 ? b - lean * level + 0.025 : a - 0.025,
          ];
        };
        quad(
          p(i, 0.32),
          p(i + 0.94, 0.32),
          p(i + 0.94, 0.81),
          p(i, 0.81),
          glass,
          surface.tinted,
        );
      }
    }
  }
  const w = B * (foil ? 0.933 : 0.914);
  if (design === "enetai") {
    cabin(back * L, -0.056 * L, D, top - D, w, 6, 0);
    cabin(0.09 * L, nose * L, D, top - D, w, 8, 0.48);
    plate(0, (D + top) / 2, 0.017 * L, B * 1.12, top - D, 0.15 * L, metal);
    plate(0, top, 0.017 * L, w * 2 + 0.28, 0.19, 0.16 * L, white);
  } else if (!tall)
    cabin(
      back * L,
      nose * L,
      D,
      top - D,
      rp ? w - 0.37 : w,
      foil ? 10 : 18,
      foil ? 0.69 : 1.14,
    );
  const base = top + (finest ? 0.67 : solano ? 1.03 : foil ? 0.1 : 1.11),
    pilot = foil ? 0.09 * L : finest ? 0.28 * L : tall ? 0.275 * L : 0.25 * L;
  const half = sisters ? 1.59 : foil ? 1.69 : finest ? 2.52 : 3.15,
    span =
      B *
      (sisters ? 0.418 : foil ? 0.45 : finest ? 0.77 : solano ? 0.79 : 0.522),
    ink = rp ? white : orange;
  if (design === "reliance") {
    // Narrow service vestibule behind the saloon, recessed from the
    // bike racks. Keep the outboard embarkation gates unobstructed.
    const end = back * L;
    for (const sign of [-1, 1]) {
      const x = sign * (w - 0.54);
      plate(sign * (w - 1.28), D + 1.182, end - 1.089, 1.48, 2.36, 2.22, white);
      plate(x, D + 1.244, end - 0.583, 0.058, 2.19, 0.974, metal);
      plate(
        x + sign * 0.04,
        D + 1.533,
        end - 0.583,
        0.035,
        0.613,
        0.681,
        glass,
        surface.tinted,
      );
      plate(x + sign * 0.073, D + 0.961, end - 0.87, 0.062, 0.043, 0.18, black);
      plate(
        x,
        D + 1.536,
        end - 1.631,
        0.065,
        0.699,
        0.673,
        glass,
        surface.tinted,
      );
      rod([x, D + 0.87, end - 1.193], [x, D + 1.89, end - 1.193], 0.033, metal);
      plate(
        sign * (w - 1.29),
        D + 1.46,
        end - 2.232,
        1.12,
        0.8,
        0.084,
        glass,
        surface.tinted,
      );
    }
  }
  if (design === "enetai")
    enetai(yard, boat.slug, L, B, D, top, w, base, pilot, half);
  if (tall)
    saloon(
      yard,
      finest,
      L,
      B,
      D,
      back * L,
      w,
      top,
      base,
      pilot - half,
      pilot + half + 0.82,
    );
  if (finest)
    for (const s of [-1, 1]) {
      loft(
        [
          [-0.718 * L, 0.46, top + 2.27, top + 3.05],
          [-0.631 * L, 0.49, top + 2.27, top + 2.98],
          [-0.56 * L, 0.44, top + 2.27, top + 2.38],
        ],
        white,
        0,
        s * B * 0.73,
      );
      plate(s * B * 0.73, top + 3.066, -0.68 * L, 0.88, 0.079, 1.22, metal);
    }
  if (design === "enetai")
    for (const s of [-1, 1]) {
      const a = s * B * 0.566;
      plate(a, D + 1.15, 0.017 * L, 0.12, 2.27, 2.28, 0x303c42);
      for (const u of [-1, 1]) {
        const z = 0.017 * L + u * 0.52;
        plate(a + s * 0.075, D + 1.12, z, 0.052, 2.19, 1.01, white);
        plate(
          a + s * 0.11,
          D + 1.45,
          z,
          0.035,
          1.13,
          0.74,
          glass,
          surface.tinted,
        );
        rod([a, D + 0.93, z], [s * w, D + 0.93, z + u * 0.73], 0.041, metal);
      }
      plate(s * w, D + 0.055, 0.017 * L, 0.76, 0.06, 2.43, 0xe0af38);
    }
  // Faceted wheelhouse, sloping windscreen and overhanging sun visor.
  const ring = (y: number, w: number, a: number, b: number): V[] => [
    [-w, y, a],
    [w, y, a],
    [w, y, b - 0.96],
    [w * 0.61, y, b],
    [-w * 0.61, y, b],
    [-w, y, b - 0.96],
  ];
  const tiers = [
    ring(
      base,
      foil && !rp ? span * 1.097 : span,
      pilot - half + (sisters ? 0.55 : 0),
      pilot + half + (foil ? 1.61 : 0.82),
    ),
    ring(
      base + (foil ? 1.01 : tall ? 1.05 : 0.91),
      span * 0.99,
      pilot - half + (sisters ? 0.62 : 0),
      pilot + half + (foil ? 0.63 : 0.18),
    ),
    ring(
      base + 1.89,
      span * 0.95,
      pilot - half + (sisters ? 0.75 : 0.12),
      pilot + half + (design === "enetai" ? 0.48 : tall ? -0.78 : -0.39),
    ),
    ring(
      base + 2.1,
      span * 0.94,
      pilot - half + (sisters ? 0.75 : 0.12),
      pilot + half - (tall ? 0.61 : 0.22),
    ),
  ];
  if (rp) {
    // Round the welded coaming into the deck while retaining straight
    // window seals. Start just under the sill and widen the radius below.
    const skirt = (h: number): V[] => {
      // Ease the last 24 percent of the slope into the roof without
      // projecting the toe forward. End just inside the deck surface.
      const toe = Math.max(0, 1 - h / 0.24) ** 2;
      const height = (h + 0.12 * toe - 0.12) / 0.88;
      const corners = tiers[0]!.map(([x, y, z], i): V => {
        const [u, v, w] = tiers[1]![i]!;
        return [
          x + (u - x) * h + Math.sign(x) * 0.106 * toe,
          y + 0.008 + (v - y - 0.008) * height,
          z + (w - z) * h,
        ];
      });
      return corners.flatMap(([x, y, z], i) => {
        const a = corners[(i + 5) % 6]!,
          b = corners[(i + 1) % 6]!;
        const radius = i < 2 ? 0.05 : 0.014 + 0.55 * (1 - h);
        const da = radius / Math.hypot(a[0] - x, a[2] - z),
          db = radius / Math.hypot(b[0] - x, b[2] - z);
        return Array.from({ length: 6 }, (_, k): V => {
          const t = k / 5,
            l = da * (1 - t) ** 2,
            r = db * t * t;
          return [
            x + l * (a[0] - x) + r * (b[0] - x),
            y,
            z + l * (a[2] - z) + r * (b[2] - z),
          ];
        });
      });
    };
    yard.skin(
      [1, 0.8, 0.6, 0.4, 0.24, 0.16, 0.09, 0.04, 0].map(skirt),
      ink,
      surface.enamel,
    );
  }
  for (let j = rp ? 1 : 0; j < 3; j++)
    for (let i = 0; i < 6; i++) {
      const a = tiers[j]!,
        b = tiers[j + 1]!,
        k = (i + 1) % 6;
      quad(
        a[k]!,
        a[i]!,
        b[i]!,
        b[k]!,
        j === 1 ? glass : sisters && i === 0 ? 0x953523 : ink,
        j === 1
          ? surface.tinted
          : j === 0 && i === 3
            ? surface.operator
            : surface.enamel,
      );
      if (j === 1) {
        // Raised rubber seals under the brow and along the sill.
        const framed = solano && (i === 1 || i === 5);
        for (const tier of [a, b])
          rod(
            tier[i]!,
            tier[k]!,
            framed ? 0.046 : 0.037,
            framed ? white : black,
          );
        const commuterSide = design === "enetai" && (i === 1 || i === 5);
        const count = commuterSide
          ? 5
          : i === 3
            ? 4
            : i === 2 || i === 4
              ? 1
              : 3;
        for (let m = 0; m < count; m++) {
          const at = (r: V[], f: number): V =>
            r[i]!.map((v, d) => v + (r[k]![d]! - v) * f) as V;
          if (rp && m && (i === 1 || i === 5)) {
            const aftPane = i === 1 ? m === 1 : m === 2;
            const station = aftPane ? 0.218 : 0.599;
            const f = i === 1 ? station : 1 - station;
            const halfWidth = aftPane ? 0.031 : 0.012;
            for (const edge of [-halfWidth, halfWidth])
              rod(at(a, f + edge), at(b, f + edge), 0.032, black);
            rod(at(a, f), at(b, f), aftPane ? 0.09 : 0.034, white);
            continue;
          }
          if (commuterSide) {
            // The rear door light is narrower than the adjacent side panes.
            const bay = i === 1 ? m : count - m;
            const u = bay === 0 ? 0 : 0.18 + (0.82 * (bay - 1)) / 4;
            const f = i === 1 ? u : 1 - u;
            rod(
              at(a, f),
              at(b, f),
              bay === 1 ? 0.109 : 0.063,
              bay === 1 ? ink : black,
            );
            continue;
          }
          rod(
            at(a, m / count),
            at(b, m / count),
            framed ? 0.086 : m ? 0.033 : 0.057,
            m && !framed ? 0x586465 : ink,
          );
          if (framed && m)
            for (const edge of [-0.084, 0.084]) {
              const seal = (r: V[]): V => {
                const [x, y, z] = at(r, m / count);
                return [x + Math.sign(x) * 0.027, y, z + edge];
              };
              rod(seal(a), seal(b), 0.022, white);
            }
          if (i === 3) {
            // Top-mounted arm with a short blade parked along the pane.
            const wiper = (u: number, v: number): V => {
              const low = at(a, (m + u) / count);
              const high = at(b, (m + u) / count);
              return [
                low[0] + (high[0] - low[0]) * v,
                low[1] + (high[1] - low[1]) * v,
                low[2] + (high[2] - low[2]) * v + 0.039,
              ];
            };
            rod(wiper(0.52, 0.98), wiper(0.31, 0.456), 0.011, black);
            rod(wiper(0.26, 0.16), wiper(0.36, 0.752), 0.012, black);
          }
        }
      }
    }
  // The deckhead follows the chamfered corners of the glazing. A
  // separate narrow drip edge casts a line of shade above the seals.
  const brow =
    pilot + half + (design === "enetai" ? 0.63 : foil ? 0.205 : -0.42);
  const visorBack = pilot - half - (sisters ? 0.66 : 0);
  for (const lip of [true, false]) {
    const h = base + (lip ? (foil ? 1.986 : 2.046) : 2.096);
    const width =
      (design === "enetai" ? B * 0.806 : span) +
      (lip ? 0.12 : 0.17) +
      (foil ? 0.105 : 0);
    const height = lip ? (foil ? 0.112 : 0.052) : 0.119;
    const crown = (scale: number) => h + height * (lip ? 1 : scale);
    loft(
      [
        [visorBack - 0.15, width - 0.18, h, crown(0.68)],
        [visorBack + 0.06, width, h, h + height],
        [brow - 0.9, width, h, h + height],
        [brow - 0.65, width - 0.05, h, crown(0.97)],
        [brow - 0.1, width * 0.737, h, crown(0.83)],
        [brow, width * 0.63, h, crown(0.68)],
      ],
      lip ? 0x142028 : ink,
      0.023,
    );
  }
  if (design === "enetai") {
    // A pale nonskid cap leaves an orange perimeter around the bridge.
    const y = base + 2.24;
    const roofSpan = B * 0.806;
    loft(
      [
        [pilot - half + 0.16, roofSpan - 0.17, y - 0.043, y],
        [brow - 0.94, roofSpan - 0.17, y - 0.043, y],
        [brow - 0.34, roofSpan * 0.688, y - 0.061, y - 0.01],
      ],
      white,
    );
  }
  if (solano) {
    // Raised intake boxes at the aft corners of the bridge roof.
    for (const s of [-1, 1]) {
      const x = s * (span - 0.32);
      const z = pilot - half + 0.46;
      const y = base + 2.21;
      loft(
        [
          [z - 0.52, 0.367, y - 0.06, y + 0.44],
          [z + 0.23, 0.367, y - 0.06, y + 0.44],
          [z + 0.71, 0.327, y - 0.06, y + 0.04],
        ],
        orange,
        0,
        x,
      );
      plate(x, y + 0.21, z - 0.526, 0.566, 0.269, 0.03, black);
      plate(x + s * 0.37, y + 0.21, z - 0.14, 0.032, 0.23, 0.516, black);
    }
  }
  if (sisters) {
    // Shaded nonskid landing between the raked supports and the aft wall.
    plate(0, base + 0.032, visorBack + 0.61, 2 * span, 0.047, 1.23, 0x757e80);
  }
  // Door coaming, grab bars and inspection hatches under the side lights.
  for (const s of [-1, 1]) {
    if (sisters) {
      const x = s * (span - 0.065);
      plate(
        x,
        base + 1.01,
        visorBack + 0.08,
        0.18,
        2.02,
        0.19,
        ink,
        surface.enamel,
        0.16,
        0.24,
        0.46,
      );
      plate(x, base + 0.906, visorBack + 0.776, 0.126, 0.124, 1.062, ink);
      rod(
        [s * span, base + 0.04, visorBack + 1.21],
        [s * (span - 0.05), base + 2.03, visorBack + 1.41],
        0.065,
        ink,
      );
      continue;
    }
    if (foil) {
      // A short return below the visor frames the recessed aft glazing.
      const z = pilot - half;
      rod(
        [s * span, base + 0.03, z],
        [s * (span - 0.11), base + 1.989, z + 0.12],
        0.076,
        ink,
      );
      rod(
        [s * (span - 0.27), base + 0.02, z - 0.45],
        [s * (span - 0.27), base + 2.04, z + 0.09],
        0.058,
        ink,
      );
      continue;
    }
    const x = s * (span + 0.017),
      skin = (h: number) => x - s * 0.011 * h;
    for (let l = 0; l < 5; l++)
      plate(
        skin(0.23 + l * 0.073),
        base + 0.23 + l * 0.073,
        pilot + 0.12,
        0.045,
        0.026,
        0.44,
        0x374448,
      );
    if (design === "enetai") {
      // Continue the aftermost light below the sill. The side changes
      // rake there, so follow the two facets of the bridge separately.
      const aft = pilot - half;
      const door = (z: number, h: number, offset = 0): V => {
        const u = Math.max(0, (h - 0.91) / 0.98);
        const beam = span * (1 - 0.01 * Math.min(1, h / 0.91) - 0.04 * u);
        return [s * (beam + 0.068 + offset), base + h, aft + z + 0.12 * u];
      };
      const low = 0.118;
      const high = 1.824;
      for (const [a, b] of [
        [low, 0.91],
        [0.91, high],
      ] as const) {
        facing(
          s,
          door(0.091, b),
          door(0.928, b),
          door(0.928, a),
          door(0.091, a),
          glass,
          surface.tinted,
        );
        for (const z of [0.091, 0.928])
          rod(door(z, a), door(z, b), 0.044, metal);
      }
      for (const h of [low, high])
        rod(door(0.091, h), door(0.928, h), 0.044, metal);
      const latch = door(0.8, 0.792, 0.042);
      plate(...latch, 0.083, 0.167, 0.104, black);
      rod(door(0.8, 0.8, 0.108), door(0.54, 0.8, 0.108), 0.041, white);
      continue;
    }
    const aft = pilot - half + 0.18;
    const sidePoint = (z: number, h: number): V => [skin(h), base + h, z];
    for (const z of [aft, aft + 0.79]) {
      rod(sidePoint(z, 0.06), sidePoint(z, 0.897), 0.018, 0x454e50);
    }
    rod(sidePoint(aft, 0.06), sidePoint(aft + 0.79, 0.06), 0.024, metal);
    plate(
      skin(0.73) + s * 0.04,
      base + 0.73,
      aft + 0.62,
      0.092,
      0.045,
      0.21,
      metal,
    );
    for (const h of [0.22, 0.65])
      plate(skin(h) + s * 0.023, base + h, aft, 0.062, 0.13, 0.065, metal);
    const grabX = skin(0.22) + s * 0.106;
    rod(
      [grabX, base + 0.22, aft + 0.93],
      [grabX, base + 1.26, aft + 0.93],
      0.023,
      metal,
    );
    for (const h of [0.22, 1.26])
      rod(
        [x - s * 0.11, base + h, aft + 0.93],
        [grabX, base + h, aft + 0.93],
        0.023,
        metal,
      );
  }
  for (const s of [-1, 1]) {
    if (tall) {
      rails(yard, [s * B * 0.925, D, -0.98 * L], [s * B * 0.925, D, back * L]);
      continue;
    }
    // Swept cheek plates line the forward stair and outer foredeck.
    const sweep = rp ? 0.42 : sisters ? 0.464 : 0;
    const foot = rp ? 0.93 : sisters ? 0.942 : 0.849;
    const side = (t: number, v: number): V => [
      s *
        (w +
          (sisters ? 0.012 : rp ? 0.101 : 0.072) -
          B * Math.max(0, t - 0.69) * sweep),
      D + v * (top - D) + rise(t),
      t * L,
    ];
    const edge = (u: number, topEdge: boolean) => {
      const t = nose - 0.078 + (foot - nose + 0.078) * u;
      if (sisters) {
        // The opening starts farther forward than the glass. Carry
        // the shoulder past the last window, then drop into a low rail.
        const y = 1 - Math.pow(u, 3.48);
        if (topEdge) return side(t, y);
        // Use the same station on both edges through the solid jamb.
        // Angled strips here used to fold back across the roof joint.
        const opening = Math.sqrt(
          Math.max(0, 1 - Math.pow(Math.max(0, 0.317 - u) / 0.11, 2)),
        );
        return side(t, Math.max(0, (y - 0.138 - 0.37 * u ** 6) * opening));
      }
      // The round rail crown meets the roof at top + 0.11. Start the
      // bend only when the arch clears the forward edge of the roof.
      const curve = Math.max(0, (u - 0.069) / 0.931);
      const y = rp
        ? (1 + 0.056 / (top - D)) * (1 - Math.pow(curve, 2.46))
        : 1 - Math.pow(u, 1.34);
      if (!foil) {
        // The high-sided foredeck cheeks frame a small triangular
        // opening low alongside the forward loading aisle.
        const opening = Math.max(
          0,
          Math.min(1, (0.753 - t) / 0.091, (t - 0.652) / 0.012),
        );
        return side(t, topEdge ? y : 0.48 * opening);
      }
      return side(
        t,
        topEdge
          ? y
          : Math.max(0.001, y - 0.105 - 0.085 * (1 - u) - 0.4 * u ** 5),
      );
    };
    const segments = foil ? 45 : 15;
    for (let i = 0; i < segments; i++) {
      const a = i / segments,
        b = (i + 1) / segments;
      facing(
        -s,
        edge(a, false),
        edge(b, false),
        edge(b, true),
        edge(a, true),
        white,
      );
      rod(edge(a, true), edge(b, true), foil ? 0.054 : 0.032, white);
    }
    if (!foil) {
      const p = side(0.691, 0.072);
      plate(p[0], p[1], p[2], 0.122, 0.37, 2.23, white);
      rod(
        [p[0], D + 0.59, 0.665 * L],
        [p[0], D + 0.59, 0.719 * L],
        0.04,
        metal,
      );
    }
    // Deep eaves, drains and handrails give the side its shadow lines.
    rod(
      [s * (w + (rp ? 0.101 : 0.14)), top + (rp ? 0.056 : 0.11), back * L],
      rp ? edge(0, true) : [s * (w + 0.14), top + 0.11, nose * L - 0.75],
      rp ? 0.054 : 0.055,
      rp ? white : metal,
    );
    const start = landing ? -1 + landing / L : foil ? -0.97 : -0.98;
    if (foil) {
      // The stern loading gate faces the pontoon. A removable pair
      // of safety lines spans the clear width between the jambs.
      const x = s * B * 0.925;
      const aft = -L + 1.25,
        forward = aft + 1.68;
      if (sisters) {
        // Short painted bulwark backs the lower rails, terminating at
        // the loading gate so the aisle remains clear at the pontoon.
        const length = back * L - forward;
        plate(
          x - s * 0.046,
          D + 0.336,
          forward + length / 2,
          0.076,
          0.668,
          length,
          white,
          surface.enamel,
        );
      }
      rails(yard, [x, D, forward], [x, D, back * L]);
      rails(yard, [x, D, start * L], [x, D, aft]);
      for (const z of [aft, forward]) {
        rod([x, D, z], [x, D + 1.13, z], 0.052, metal);
        plate(x, D + 1.11, z, 0.12, 0.12, 0.12, 0xf1ae34);
      }
      plate(
        x,
        D + 0.028,
        (aft + forward) / 2,
        0.24,
        0.05,
        forward - aft,
        0xf1ae34,
      );
      for (const h of [0.53, 0.95])
        rod([x, D + h, aft], [x, D + h, forward], 0.022, 0xd9ad57);
    } else
      rails(yard, [s * B * 0.925, D, start * L], [s * B * 0.925, D, back * L]);
    rails(yard, [s * w, D, nose * L], [s * B * railWidth, D, railEnd * L]);
    if (design !== "enetai" && !foil)
      rails(
        yard,
        [s * (w - 0.24), top + 0.1, (back + 0.08) * L],
        [s * (w - 0.24), top + 0.1, 0.08 * L],
      );
  }
  if (rp) {
    const grabZ = railEnd * L - 0.16;
    for (const x of [-0.17, 0.17])
      rod([x, D, grabZ], [x, D + 1.36, grabZ], 0.025, metal);
    rod([-0.17, D + 1.36, grabZ], [0.17, D + 1.36, grabZ], 0.027, metal);
    const faceAt = (h: number) => nose * L - (0.69 * h) / (top - D);
    for (const x of [1.21, 1.71])
      plate(x, D + 0.69, faceAt(0.69) + 0.05, 0.073, 0.094, 0.144, metal);
    const ring = (i: number): V => [
      1.46 + 0.304 * Math.sin((i * Math.PI) / 10),
      D + 0.52 + 0.304 * Math.cos((i * Math.PI) / 10),
      faceAt(0.52 + 0.304 * Math.cos((i * Math.PI) / 10)) + 0.106,
    ];
    for (let i = 0; i < 20; i++)
      rod(ring(i), ring(i + 1), 0.071, i % 5 ? 0xed5626 : white);
  }
  if (design === "reliance") {
    const stern = -L + landing + 0.08;
    rails(yard, [-2.84, D, stern], [2.84, D, stern]);
    // The hull returns from the stair jamb directly into each outer rail.
    for (const side of [-1, 1])
      rod(
        [side * 3.68, D, stern],
        [side * 3.68, D + 1.04, stern],
        0.026,
        white,
      );
  } else rails(yard, [-B * 0.9, D, -0.98 * L], [B * 0.9, D, -0.98 * L]);
  for (const s of [-1, 1])
    rails(
      yard,
      [s * B * railWidth, D, railEnd * L],
      [s * (design === "enetai" ? 1.3 : solano ? 0.91 : 0.03), D, railEnd * L],
      finest,
    );
  if (design === "enetai") {
    // Enetai and Commander board through the bow at Southworth.
    // Carry the aisle from the cabin door to the break in the bow rail.
    const from = nose * L + 0.14,
      to = 0.95 * L,
      mid = (from + to) / 2;
    plate(0, D + 0.047, mid, 2.49, 0.032, to - from, 0xb6b8b5);
    plate(0, D + 0.071, to, 2.48, 0.022, 0.15, 0xe6b84a);
    for (const s of [-1, 1]) {
      const x = s * 1.25;
      plate(x, D + 0.075, mid, 0.087, 0.081, to - from, metal);
      for (const z of [from, to]) {
        plate(x, D + 0.093, z, 0.306, 0.052, 0.306, 0x4f5858);
        rod([x, D + 0.11, z], [x, D + 0.51, z], 0.094, 0xe6b84a);
        rod([x, D + 0.5, z], [x, D + 0.536, z], 0.105, metal);
      }
    }
  }
  if (solano) {
    // Two hinged leaves secure the central boarding opening underway.
    const z = railEnd * L;
    for (const s of [-1, 1]) {
      const end = s * 0.045;
      rod([end, D + 0.19, z], [end, D + 1.06, z], 0.039, metal);
      for (const h of [0.21, 0.61, 1.04])
        rod([end, D + h, z], [s * 0.91, D + h, z], 0.029, metal);
      for (const h of [0.24, 0.97])
        plate(s * 0.91, D + h, z, 0.132, 0.127, 0.124, black);
      plate(s * 0.057, D + 1.02, z, 0.106, 0.093, 0.117, 0xe5ae39);
    }
  }
  outfit(yard, boat, D, back, top, base, pilot, half, span);
  deckGear(yard, L, B, D, base + 2.24, pilot, half, foil, back, top, design);
  return new Float32Array(yard.vertices);
}
