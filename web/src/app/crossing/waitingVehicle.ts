import type { boxes } from "./boxes";
type Place = ReturnType<typeof boxes>["add"];

// Low-detail vehicles for the distant WSF trestles opposite Fast Ferry berths.
// One box per axle, with a recessed underbody and tapered window band.
const finishes = [
  0xdcded8, 0x363f44, 0xabb1b5, 0x733533, 0x5a636a, 0xeaeae5, 0x27384c,
  0x8b887f, 0x25282d, 0x7c909e, 0xe9e6df, 0x4e5951,
];
export function waitingVehicle(
  place: Place,
  x: number,
  z: number,
  seed: number,
  road: number,
) {
  const model = Math.abs(seed) % 5;
  const utility = model === 0 || model === 3;
  const hatch = model === 1;
  const paint =
    finishes[
      Math.abs(Math.floor(7919 * Math.sin(seed * 9.45))) % finishes.length
    ]!;
  const length = hatch ? 4.06 : utility ? 4.94 : 4.61;
  const width = utility ? 1.92 : 1.79;
  const roof = utility ? 1.76 : hatch ? 1.53 : 1.43;
  const sill = utility ? 0.99 : 0.89;
  const cabin = length * (utility ? 0.743 : hatch ? 0.72 : 0.659);
  const rear = x - length * 0.5;
  const mid = x - (utility || hatch ? 0.32 : 0.12);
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
    0.219,
  );
  place(
    mid,
    road + roof,
    z,
    cabin * 0.798,
    0.103,
    width * 0.775,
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
    -0.216,
  );
  if (utility) {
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
