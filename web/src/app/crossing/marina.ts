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
  fingerEdge = 0,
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
  const paint = [0xd8dbdd, 0xefede2, 0xd6cdb9][Math.floor(next() * 3)]!;
  const hull = next() < 0.34 ? canvas : paint;
  if (next() < 0.41) {
    heading += Math.PI;
    fingerEdge *= -1;
  }
  // At guest berths use the actual edge of the adjacent dock as the
  // reference. Two fenders fill the gap, regardless of beam or heading.
  const sideAtDock = Math.sign(fingerEdge);
  if (fingerEdge) {
    const move = fingerEdge - sideAtDock * (beam * 0.5 + 0.23);
    x -= Math.sin(heading) * move;
    z += Math.cos(heading) * move;
  }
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
  const freeboard = launch
    ? 0.69 + 0.16 * family
    : sail
      ? 0.77 + 0.49 * family
      : 1.12 + 0.53 * next();
  const deck = freeboard + 0.3;
  const deckThickness = 0.31;
  // Successive sections share a chine and waterline. The taper
  // parameter below -1 selects longitudinal narrowing in city.ts.
  const section = (from: number, to: number, width: number, tip: number) => {
    const center = length * (to + from) * 0.5;
    const span = length * (to - from);
    const taper = tip === width ? 0 : -1 - (1 - tip / width);
    part(
      center,
      (freeboard - 0.37) * 0.5,
      span,
      freeboard + 0.37,
      width * beam,
      hull,
      taper,
    );
    part(center, 0.16, span, 0.29, width * (beam + 0.056), 0x1d3036, taper);
    part(
      center,
      deck - deckThickness / 2,
      span,
      deckThickness,
      width * beam * 0.965,
      paint,
      taper,
    );
  };
  const shoulder = fingerEdge ? (sail ? 0.105 : launch ? 0.19 : 0.155) : 0.23;
  const chine = fingerEdge ? (sail ? 0.51 : fishing ? 0.68 : 0.6) : 0.72;
  section(-0.5, shoulder, 1, 1);
  section(shoulder, 0.375, 1, chine);
  section(0.375, 0.5, chine, 0.054);
  if (fingerEdge) {
    const c = Math.cos(heading),
      s = Math.sin(heading);
    const point = (u: number, v: number) =>
      [x + c * u - s * v, z + s * u + c * v] as const;
    function line(
      u: number,
      v: number,
      y: number,
      to: number,
      across: number,
      top: number,
      diameter: number,
      color: number,
    ) {
      const [px, pz] = point((u + to) / 2, (v + across) / 2);
      const span = Math.hypot(to - u, across - v);
      add(
        px,
        (y + top) / 2,
        pz,
        Math.hypot(span, top - y),
        diameter,
        diameter,
        color,
        heading + Math.atan2(across - v, to - u),
        -6,
        Math.atan2(top - y, span),
      );
    }
    for (const sign of [-1, 1]) {
      const dock = sideAtDock * (beam / 2 + 0.47);
      const target = sign * Math.min(length * 0.46, 3.48);
      const [cx, cz] = point(target, dock);
      add(cx, 0.88, cz, 0.39, 0.18, 0.12, 0x666765, heading);
      const tie = sign * length * 0.29;
      const rail = sideAtDock * beam * (sign > 0 ? 0.33 : 0.46);
      line(tie, rail, deck, target, dock, 0.96, 0.053, 0xc5bda9);
      const [fx, fz] = point(
        sign * length * 0.105,
        sideAtDock * (beam / 2 + 0.115),
      );
      add(
        fx,
        0.77,
        fz,
        0.24,
        0.65,
        0.246,
        sign > 0 ? 0xe7e1ca : 0x324767,
        heading,
        0,
        0.17,
      );
      line(
        sign * length * 0.105,
        sideAtDock * beam * 0.47,
        deck,
        sign * length * 0.105,
        sideAtDock * (beam / 2 + 0.115),
        1.055,
        0.044,
        0xadaba2,
      );
      // Split bow pulpit follows the two forward chines.
      const high = deck + (launch ? 0.21 : 0.42);
      const v = sign * beam * chine * 0.48;
      line(
        shoulder * length,
        sign * beam * 0.47,
        deck,
        length * 0.375,
        v,
        high,
        0.067,
        0xacb6b8,
      );
      line(length * 0.375, v, high, length * 0.49, 0, high, 0.067, 0xc8cdcb);
      line(length * 0.375, v, deck, length * 0.375, v, high, 0.054, 0xa4aaab);
    }
    // Stepped transom and contrasting rub strake.
    part(-length * 0.51, 0.53, 0.48, 0.16, beam * 0.79, 0x8b8073);
    part(
      (length * (shoulder - 0.5)) / 2,
      freeboard - 0.08,
      length * (0.5 + shoulder),
      0.103,
      beam + 0.025,
      0x283b46,
    );
    if (fishing || launch) {
      part(-length * 0.51, 0.79, 0.59, 0.94, 0.66, 0x252e39, 0.16);
      part(-length * 0.51, 1.26, 0.54, 0.091, 0.57, 0x576470);
    }
  }
  // Low canvas runabouts and forward-cabin fishing boats leave
  // more open water and cockpit area between the taller cruisers.
  if (launch || fishing) {
    const forward = length * (launch ? 0.09 : 0.15);
    const height = fingerEdge
      ? launch
        ? 0.42
        : 1.11 + (family - 0.53) * 2.55
      : launch
        ? 0.46
        : 1.25;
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
      fingerEdge ? (launch ? 0.39 : 0.27) : 0.23,
    );
    part(
      forward,
      deck + height,
      length * (fingerEdge && fishing ? 0.38 : 0.31),
      0.15,
      beam * 0.72,
      launch ? canvas : paint,
    );
    part(forward, deck + 0.11, length * 0.32, 0.25, beam * 0.84, paint);
    if (fingerEdge && fishing) {
      part(
        forward - length * 0.138,
        deck + height * 0.52,
        0.094,
        height * 0.94,
        beam * 0.74,
        paint,
        0.15,
      );
      part(
        forward - length * 0.138 - 0.068,
        deck + height * 0.51,
        0.078,
        height * 0.66,
        beam * 0.52,
        0x253947,
      );
      part(
        forward - length * 0.138 - 0.128,
        deck + height * 0.51,
        0.065,
        height * 0.71,
        0.078,
        paint,
      );
    }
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
    if (!fingerEdge)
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
      fingerEdge ? 0.65 : 0.89,
      beam * 0.85,
      canvas,
      fingerEdge ? 0.33 : 0.13,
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
      a,
      0,
      taper,
    );
  }
  // Rubber buffers against the float.
  for (const u of [-7.6, -1.3, 5.9]) {
    part(u, 5.79, 1.8, 0.7, 0.44, 2.39, 0x202528);
    part(u, 4.5, 1.85, 0.56, 0.67, 1.52, 0x292e30, 0.21);
  }
  for (const sign of [-1, 1]) {
    const bit = sign > 0 ? 12 : -12.32;
    // Set the post outside the guardrail. Both lines pass over the
    // yellow nosing before they drop under the head of the bollard.
    const edge = 6.13;
    part(bit, edge, 3.17, 0.23, 0.17, 0.4, navy);
    part(bit, edge, 3.39, 0.42, 0.21, 0.11, navy);
    // Lead from the deck bitt through a low fairlead below the
    // rail, then up to the bollard. Keep clear of the stern gate.
    const deck = sign > 0 ? 10.32 : -9.52;
    const inward = sign > 0 ? 3.39 : 2.58;
    const lip = sign > 0 ? 4 : 3.69;
    const low = sign > 0 ? 2.43 : 2.55;
    if (sign > 0) {
      part(deck, inward, 2.42, 0.17, 0.17, 0.34, navy);
      part(deck, inward, 2.61, 0.34, 0.17, 0.075, navy);
    }
    part(deck, (inward + lip) / 2, low, 0.072, lip - inward, 0.072, 0xbac3bd);
    part(deck, lip, low - 0.103, 0.48, 0.24, 0.137, 0x565957);
    for (const side of [-1, 1])
      part(deck + side * 0.19, lip, low + 0.012, 0.075, 0.12, 0.207, navy);
    const run = bit - deck;
    const reach = edge - lip;
    const plan = Math.hypot(run, reach);
    const height = (t: number) => low + (3.257 - low) * t - 0.34 * t * (1 - t);
    for (let j = 0; j < 12; j++) {
      const t = (j + 0.5) / 12;
      const y0 = height(j / 12),
        y1 = height((j + 1) / 12);
      const u = deck + t * run - 24,
        v = lip + t * reach - 28;
      add(
        145 + u * c - v * s,
        (y0 + y1) / 2,
        37 + u * s + v * c,
        Math.hypot(plan / 12, y1 - y0) + 0.006,
        0.072,
        0.072,
        0xbac3bd,
        a + Math.atan2(reach, run),
        -6,
        Math.atan2(y1 - y0, plan / 12),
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
