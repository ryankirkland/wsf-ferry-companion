import type { boxes } from "./boxes";
type Place = ReturnType<typeof boxes>["add"];

// Low-detail vehicles for the distant WSF trestles opposite Fast Ferry berths.
// One box per axle, with a recessed underbody and tapered window band.
const finishes = [
  0xdcded8, 0x363f44, 0xabb1b5, 0x733533, 0x5a636a, 0xeaeae5, 0x27384c,
  0x8b887f, 0x25282d, 0x7c909e, 0xe9e6df, 0x4e5951,
];
// Cab length and offset are measured from the body centre. Long models
// are selected explicitly on the trestle, never in short parking stalls.
export const waitingBodies = {
  hatch: {
    length: 4.06,
    width: 1.79,
    roof: 1.53,
    sill: 0.89,
    cabin: 2.92,
    offset: -0.32,
  },
  sedan: {
    length: 4.61,
    width: 1.79,
    roof: 1.43,
    sill: 0.89,
    cabin: 3.04,
    offset: -0.12,
  },
  utility: {
    length: 4.94,
    width: 1.92,
    roof: 1.76,
    sill: 0.99,
    cabin: 3.67,
    offset: -0.32,
  },
  van: {
    length: 6.12,
    width: 2.04,
    roof: 2.57,
    sill: 1.17,
    cabin: 5.34,
    offset: -0.31,
  },
  pickup: {
    length: 5.86,
    width: 2.02,
    roof: 1.91,
    sill: 1.1,
    cabin: 2.72,
    offset: 0.53,
  },
} as const;
const parked = ["utility", "hatch", "sedan", "utility", "sedan"] as const;
export function waitingVehicle(
  place: Place,
  x: number,
  z: number,
  seed: number,
  road: number,
  model: keyof typeof waitingBodies = parked[Math.abs(seed) % parked.length]!,
  paint = finishes[
    Math.abs(Math.floor(7919 * Math.sin(seed * 9.45))) % finishes.length
  ]!,
) {
  const { length, width, roof, sill, cabin, offset } = waitingBodies[model];
  const rear = x - length * 0.5;
  const mid = x + offset;
  const taper = model === "van" ? 0.074 : model === "pickup" ? 0.136 : 0.219;
  const glass = 0x2b3b43;
  place(x, road + 0.221, z, length - 0.32, 0.21, width - 0.28, 0x252827);
  for (const s of [-1, 1]) {
    place(
      x + s * length * 0.31,
      road + 0.31,
      z,
      0.614,
      0.62,
      width + 0.038,
      0x1d2124,
    );
    place(
      rear + 0.056,
      road + sill - 0.14,
      z + s * width * 0.375,
      0.134,
      0.163,
      0.35,
      0x9a3027,
    );
    place(
      x + length * 0.5 - 0.064,
      road + sill - 0.164,
      z + s * width * 0.35,
      0.14,
      0.125,
      0.41,
      0xd3d8d6,
    );
  }
  place(
    x,
    road + (sill + 0.303) * 0.5,
    z,
    length,
    sill - 0.303,
    width,
    paint,
    0,
    0,
    0.026,
  );
  place(
    mid,
    road + (sill + roof) * 0.5 - 0.019,
    z,
    cabin,
    roof - sill + 0.047,
    width * 0.958,
    glass,
    0,
    0,
    taper,
  );
  place(
    mid,
    road + roof,
    z,
    cabin * (1.017 - taper),
    0.103,
    width * (0.994 - taper),
    paint,
    0,
    0,
    0.084,
  );
  place(
    mid - 0.162,
    road + (sill + roof) * 0.5,
    z,
    0.113,
    roof - sill,
    width * 0.944,
    0x192124,
    0,
    0,
    -taper,
  );
  if (model === "van") {
    // Solid cargo compartment behind the windshield, with a rear door seam.
    place(
      rear + 1.96,
      road + (sill + roof) * 0.5,
      z,
      3.91,
      roof - sill + 0.03,
      width * 0.98,
      paint,
      0,
      0,
      -0.057,
    );
    place(
      rear - 0.006,
      road + (roof + 0.36) * 0.5,
      z,
      0.043,
      roof - 0.37,
      0.042,
      0x505253,
    );
  } else if (model === "pickup") {
    // A dark bed liner below the raised side rails and tailgate.
    place(
      rear + 1.07,
      road + sill + 0.014,
      z,
      1.88,
      0.062,
      width - 0.29,
      0x303234,
    );
    for (const side of [-1, 1])
      place(
        rear + 1.04,
        road + sill + 0.066,
        z + side * (width * 0.5 - 0.123),
        2.05,
        0.16,
        0.153,
        paint,
      );
    place(
      rear + 0.083,
      road + sill + 0.065,
      z,
      0.136,
      0.16,
      width - 0.25,
      paint,
    );
  } else if (model === "utility") {
    for (const s of [-1, 1])
      place(
        mid,
        road + roof + 0.075,
        z + s * 0.584,
        cabin * 0.724,
        0.057,
        0.056,
        0x33393c,
      );
  }
}
