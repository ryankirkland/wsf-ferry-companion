import type { boxes } from "./boxes";
type Place = ReturnType<typeof boxes>["add"];

// All dimensions are relative to the float. The flybridge, glass and
// cockpit follow the waterline length, leaving a narrow walk aft.
export function mooring(
  add: Place,
  x: number,
  z: number,
  heading: number,
  seed: number,
) {
  const sail = seed % 5 < 2;
  const length = 8 + (seed % 9) * 0.54;
  const beam = 2.64 + (length - 8) * 0.19;
  const canvas = [0x2e4359, 0x535c5a, 0x394f61, 0x66483e][seed % 4]!;
  const paint = 0xedece3;
  function part(
    u: number,
    y: number,
    l: number,
    h: number,
    b: number,
    color: number,
    taper = 0,
  ) {
    add(
      x + u * Math.cos(heading),
      y,
      z + u * Math.sin(heading),
      l,
      h,
      b,
      color,
      heading,
      0,
      taper,
    );
  }
  const freeboard = sail ? 0.94 : 1.34;
  part(
    -length * 0.09,
    (freeboard - 0.37) / 2,
    length * 0.82,
    freeboard + 0.37,
    beam,
    seed % 4 ? paint : canvas,
  );
  part(-length * 0.09, 0.28, length * 0.823, 0.13, beam + 0.06, 0x293840);
  for (let i = 0; i < 5; i++) {
    const w = beam * (1 - ((i + 0.45) / 5) ** 1.45);
    part(
      length * (0.337 + i * 0.036),
      freeboard * 0.5,
      length * 0.039,
      freeboard + 0.08,
      w,
      seed % 4 ? paint : canvas,
    );
  }
  part(
    -0.04 * length,
    freeboard + 0.14,
    0.74 * length,
    0.32,
    beam * 0.93,
    paint,
  );
  part(0, freeboard + 0.45, 0.46 * length, 0.46, beam * 0.83, paint, 0.14);
  part(0, freeboard + 0.77, 0.392 * length, 0.39, beam * 0.75, 0x273d48, 0.17);
  part(0, freeboard + 0.98, 0.37 * length, 0.13, beam * 0.73, paint);
  if (sail) {
    const mast = length * 1.24;
    part(
      0.104 * length,
      freeboard + 0.99 + mast / 2,
      0.125,
      mast + 0.12,
      0.125,
      paint,
    );
    part(-0.081 * length, freeboard + 1.87, length * 0.38, 0.23, 0.19, canvas);
    for (const t of [0.45, 0.72])
      part(
        0.104 * length,
        freeboard + 1 + mast * t,
        0.09,
        0.09,
        beam * 0.87,
        paint,
      );
  } else {
    part(
      -length * 0.295,
      freeboard + 0.62,
      0.22 * length,
      0.89,
      beam * 0.85,
      canvas,
      0.13,
    );
    part(
      0.038 * length,
      freeboard + 1.22,
      0.22 * length,
      0.44,
      beam * 0.6,
      canvas,
      0.11,
    );
    part(
      0.038 * length,
      freeboard + 1.48,
      0.24 * length,
      0.13,
      beam * 0.65,
      paint,
    );
    part(0, freeboard + 1.72, 0.39, 0.44, 0.36, paint);
  }
}
