import { random } from "./gpu";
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
  scale = 1,
) {
  // Each slip gets a stable sequence. Spacings of 3, 5 or 9 in the
  // original pier indices must not force a row of identical craft.
  const next = random(
    Math.imul(seed, 0x9e3779b1) ^ Math.round(x * 47 - z * 109),
  );
  const family = next();
  const sail = family < 0.34,
    launch = family >= 0.34 && family < 0.53,
    fishing = family >= 0.53 && family < 0.71;
  const length = scale * (launch ? 6.48 + next() * 1.64 : 7.56 + 4.18 * next());
  const beam = 2.57 + (length - 8) * 0.18;
  const canvas = [0x243f61, 0x535c5a, 0x577882, 0x7f473f, 0xc4b598][
    Math.floor(next() * 5)
  ]!;
  const paint = [0xe4e6e8, 0xfffef2, 0xddd7c4][Math.floor(next() * 3)]!;
  const hull = next() < 0.34 ? canvas : paint;
  if (next() < 0.41) heading += Math.PI;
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
  const freeboard = launch ? 0.77 : sail ? 0.94 : 1.12 + 0.53 * next();
  part(
    -length * 0.09,
    (freeboard - 0.37) / 2,
    length * 0.82,
    freeboard + 0.37,
    beam,
    hull,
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
      hull,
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
  // Low canvas runabouts and forward-cabin fishing boats leave
  // more open water and cockpit area between the taller cruisers.
  if (launch || fishing) {
    const deck = freeboard + 0.3;
    const forward = length * (launch ? 0.09 : 0.15);
    const height = launch ? 0.46 : 1.25;
    part(
      -length * 0.18,
      deck + 0.024,
      length * 0.35,
      0.057,
      beam * 0.71,
      0x474747,
    );
    part(
      forward,
      deck + height * 0.46,
      length * 0.28,
      height,
      beam * 0.81,
      0x273e48,
      0.23,
    );
    part(
      forward,
      deck + height,
      length * 0.31,
      0.15,
      beam * 0.72,
      launch ? canvas : paint,
    );
    part(forward, deck + 0.11, length * 0.32, 0.25, beam * 0.84, paint);
    if (fishing) {
      part(forward, deck + height + 0.53, 0.079, 1.14, 0.08, paint);
      part(forward, deck + height + 0.29, 0.46, 0.31, 0.45, 0xc6ccd1);
    } else
      part(
        -length * 0.185,
        deck + 0.18,
        length * 0.27,
        0.34,
        beam * 0.67,
        canvas,
        0.2,
      );
    for (const side of [-1, 1]) {
      const across = side * 0.36 * beam;
      const u = -length * 0.187;
      add(
        x + u * Math.cos(heading) - across * Math.sin(heading),
        deck + 0.15,
        z + u * Math.sin(heading) + across * Math.cos(heading),
        length * 0.39,
        0.32,
        0.13,
        paint,
        heading,
      );
    }
    part(-length * 0.46, 0.81, 0.48, 0.93, 0.53, 0x30383c, 0.19);
    return;
  }
  part(0, freeboard + 0.45, 0.46 * length, 0.46, beam * 0.83, paint, 0.14);
  part(0, freeboard + 0.77, 0.392 * length, 0.39, beam * 0.75, 0x273d48, 0.17);
  part(0, freeboard + 0.98, 0.37 * length, 0.13, beam * 0.73, paint);
  if (sail) {
    const mast = length * (1.07 + 0.32 * next());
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
    const flybridge = next() < 0.58;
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
      (flybridge ? 0.42 : 0.28) * length,
      0.15,
      beam * 0.76,
      paint,
    );
    part(0, freeboard + 1.72, 0.39, 0.44, 0.36, paint);
    if (flybridge) {
      part(
        0.02 * length,
        freeboard + 1.88,
        0.25 * length,
        0.66,
        beam * 0.68,
        0x253b4a,
        0.16,
      );
      part(
        0.02 * length,
        freeboard + 2.26,
        0.31 * length,
        0.15,
        beam * 0.76,
        paint,
      );
      part(-0.03 * length, freeboard + 2.49, 0.53, 0.34, 0.53, paint);
    }
  }
}

// Rich Passage 1's published 72 by 28 foot envelope, alongside the
// passenger float. The berth and equipment layout are illustrative.
export function fastFerry(add: Place) {
  const a = -2.159,
    c = Math.cos(a),
    s = Math.sin(a);
  const navy = 0x18374b;
  function part(
    u: number,
    v: number,
    y: number,
    l: number,
    w: number,
    h: number,
    paint: number,
    taper = 0,
    yaw = 0,
  ) {
    const x = u - 24,
      z = v - 28;
    add(
      145 + x * c - z * s,
      y,
      37 + x * s + z * c,
      l,
      h,
      w,
      paint,
      a + yaw,
      0,
      taper,
    );
  }
  // Rubber buffers against the float. Breast lines lead from the
  // deck rail to bollards just inside the apron edge.
  for (const u of [-7.6, -1.3, 5.9]) {
    part(u, 5.79, 1.8, 0.7, 0.44, 2.39, 0x202528);
    part(u, 4.5, 1.85, 0.56, 0.67, 1.52, 0x292e30, 0.21);
  }
  for (const sign of [-1, 1]) {
    const bit = sign * 12;
    part(bit, 6.57, 3.17, 0.23, 0.25, 0.4, navy);
    part(bit, 6.57, 3.39, 0.42, 0.33, 0.11, navy);
    // Leave the full gangway clear between the two rail ends.
    const rail = sign > 0 ? 10.06 : 7.86;
    const run = 12 - rail;
    const reach = Math.hypot(run, 2.6);
    for (let j = 0; j < 8; j++) {
      const t = (j + 0.5) / 8;
      part(
        sign * (rail + run * t),
        3.97 + 2.6 * t,
        (sign > 0 ? 3.35 - 0.07 * t : 3.23 + 0.05 * t) -
          0.12 * Math.sin(t * Math.PI),
        reach / 8 + 0.04,
        0.069,
        0.075,
        0xd3ba86,
        0,
        sign * Math.atan2(2.6, run),
      );
    }
  }
  // Short transition from the 2.26 m aft deck to the 3 m pier.
  // Overlap successive treads so the pier lip never blocks the opening.
  for (let i = 0; i <= 20; i++) {
    const v = 4 + i * 0.113,
      h = 2.26 + (0.74 * i) / 20;
    part(8.65, v, h - 0.103, 2.41, 0.13, 0.206, 0x97a19d);
    for (const side of [-1, 1]) {
      const u = 8.65 + side * 1.12;
      if (i % 5 === 0) part(u, v, h + 0.49, 0.07, 0.07, 1.03, 0x647071);
      part(u, v, h + 1, 0.089, 0.13, 0.09, 0xd7c68d);
    }
  }
}
