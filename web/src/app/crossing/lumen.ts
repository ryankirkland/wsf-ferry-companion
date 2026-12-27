import type { boxes } from "./boxes";

const span = 720 * 0.3048;
const center = -3685;
const steel = 0xe7e7de,
  shade = 0x454f56,
  brick = 0xa56048;

// Both tied arches share a datum. Members lie in vertical planes
// parallel to the sidelines. Bearings and panel counts are illustrative.
export function lumenField({ anchored }: ReturnType<typeof boxes>) {
  const add = anchored(22075, center);
  function beam(
    x: number,
    z0: number,
    h0: number,
    z1: number,
    h1: number,
    w: number,
    h: number,
    paint: number,
  ) {
    const dz = z1 - z0,
      dy = h1 - h0;
    add(
      x,
      (h0 + h1) * 0.5,
      (z0 + z1) * 0.5,
      w,
      h,
      Math.hypot(dz, dy) + 0.07,
      paint,
      Math.atan2(dy, dz),
      -1,
    );
  }
  const bays = 24;
  const station = (i: number) => center + span * (i / bays - 0.5);
  const crown = (i: number) => 1 - ((i * 2) / bays - 1) ** 2;
  const deck = (i: number) => 40 + 21 * crown(i);
  const arch = (i: number) => 43 + 33 * crown(i);
  for (const side of [-1, 1]) {
    const x = 22075 + side * 81;
    const outer = x + side * 24,
      inner = x - side * 29;
    // Continuous tie, stepped seating edge and recessed concourse bands.
    for (const level of [17, 23, 29, 35]) {
      add(x, level, center, 54, 4.8, span, shade);
      add(x, level + 2.57, center, 56, 0.84, span, 0x9f9f94);
    }
    for (const end of [-1, 1]) {
      const z = center + end * span * 0.5;
      add(x, 13, z, 55, 26, 10, brick);
      for (const edge of [inner, outer]) {
        add(edge, 19, z, 6.4, 40, 7.1, 0xa59b8e);
        add(edge, 40.5, z, 5.7, 5, 5.7, brick);
      }
    }
    for (const edge of [inner, outer]) {
      add(edge, 38.8, center, 1.54, 1.67, span, shade);
      for (let i = 0; i < bays; i++) {
        const a = station(i),
          b = station(i + 1);
        beam(edge, a, arch(i), b, arch(i + 1), 1.63, 1.38, steel);
        beam(edge, a, deck(i), b, deck(i + 1), 1.65, 1.07, steel);
        beam(
          edge,
          a,
          deck(i) - 4.2,
          b,
          deck(i + 1) - 4.2,
          1.24,
          0.74,
          0x969fa3,
        );
        beam(
          edge,
          a,
          i % 2 ? arch(i) : deck(i),
          b,
          i % 2 ? deck(i + 1) : arch(i + 1),
          0.87,
          0.84,
          steel,
        );
        for (let j = 0; j < 4; j++) {
          const p = i + j * 0.25;
          beam(
            edge,
            station(p),
            deck(p) - (j % 2 ? 4.2 : 0),
            station(p + 0.25),
            deck(p + 0.25) - (j % 2 ? 0 : 4.2),
            0.57,
            0.52,
            0xadb0ac,
          );
        }
        if (i % 2 === 0 && deck(i) > 43) {
          add(
            edge,
            (deck(i) + 34.6) * 0.5,
            a,
            0.63,
            deck(i) - 43,
            0.63,
            0xbfc2be,
          );
        }
      }
    }
    for (let i = 0; i < bays; i++) {
      beam(
        x,
        station(i),
        deck(i) - 0.64,
        station(i + 1),
        deck(i + 1) - 0.64,
        64,
        1.25,
        0x848d92,
      );
      add(x, deck(i) - 2.13, station(i), 64, 3.5, 0.83, shade);
    }
  }
  // Scoreboard tower at the open north end.
  const z = center - span * 0.5 - 8;
  add(22075, 34, z + 1.1, 21, 52, 2.3, 0x32393d);
  // North-facing service landings, central mast and open diagonal braces.
  for (let level = 8; level < 61; level += 6.5) {
    add(22075, level, z - 1.64, 22, 0.47, 4.1, 0x979b9a);
    if (level + 6.5 > 61) break;
    for (const side of [-1, 1]) {
      add(
        22075 + side * 5.35,
        level + 3.25,
        z - 3.29,
        12.61,
        0.59,
        0.63,
        0xa2a3a2,
        -side * Math.atan2(6.5, 10.7),
        -3,
      );
    }
  }
  add(22075, 34, z - 3.3, 0.62, 54, 0.65, 0x888a87);
  add(22075, 66, z, 0.42, 10, 0.42, steel);
  add(22072.4, 69.2, z, 5.2, 2.92, 0.17, 0x213855);
  add(22072.4, 68.04, z, 5.2, 0.32, 0.21, 0x99bfb5);
  for (const x of [22064, 22086]) add(x, 32, z, 2.2, 64, 7.5, 0x777972);
  add(22075, 61, z, 24, 1.65, 8, 0x575d5d);
}
