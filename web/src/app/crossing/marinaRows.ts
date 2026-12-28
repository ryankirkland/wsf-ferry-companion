import { breakwaterPath as path } from "./basin";
import type { boxes } from "./boxes";
import { mooring } from "./marina";
import { random } from "./gpu";

type District = ReturnType<typeof boxes>;

// Local OSM pier ways 560098785, 560096582, 1375960105 + 394820249
// and 577867814. A and B have individually mapped inner fingers.
// Each row gives the shore and outer ends, first berth, pair spacing
// and count. There are two boats between successive fingers.
const rows = [
  [124, -151, 283, -61, 33, 14, 10],
  [145, -200, 331, -121, 31, 13, 12],
  [152, -233, 340, -187, 27, 11.6, 14],
  [160, -273, 326, -250, 29, 11.9, 11],
] as const;

export function marinaRows({ anchored }: District) {
  const add = anchored(340, 270);
  const timber = 0x58493d;
  for (const [i, [x, z, ex, ez, start, step, count]] of rows.entries()) {
    const dx = ex - x,
      dz = ez - z,
      len = Math.hypot(dx, dz);
    const a = Math.atan2(dz, dx);
    const c = dx / len,
      s = dz / len;
    const point = (u: number, v: number) =>
      [x + u * c - v * s, z + u * s + v * c] as const;
    const rand = random(9324 + i * 113);
    // Stations where each centreline crosses the outside face of
    // the promenade. Keep the first float clear of landward piles.
    const entrance = [1.4, -0.36, 5.16, 8.89][i]!;
    const [mx, mz] = point((len + entrance) / 2, 0);
    add(mx, 0.53, mz, len - entrance, 0.71, 2.85, 0xc0b8ab, a);
    // Short stepped landing down to the floating walk.
    for (let j = 0; j < 11; j++) {
      const [tx, tz] = point(entrance + 0.16 + j * 0.32, 0);
      const top = 3 - ((j + 1) * (3 - 0.885)) / 12;
      add(tx, (top + 0.83) / 2, tz, 0.325, top - 0.83, 2.51, 0xb5b2a9, a);
      for (const v of [-1.18, 1.18]) {
        const [px, pz] = point(entrance + 0.16 + j * 0.32, v);
        if (j % 3 === 0 || j === 10)
          add(px, top + 0.49, pz, 0.08, 1.06, 0.08, 0x82878a, a);
        add(px, top + 1, pz, 0.35, 0.205, 0.089, 0x93999a, a);
      }
    }
    for (const side of [-1, 1]) {
      for (let j = 0; j <= count; j++) {
        const u = start + step * j;
        const reach = i === 0 ? 14 : 11.3;
        const [fx, fz] = point(u, side * (1.37 + reach / 2));
        add(fx, 0.57, fz, 1.14, 0.58, reach, 0xc0b7a8, a);
        const [px, pz] = point(u, side * (reach + 0.95));
        add(px, 1.17, pz, 0.42, 4.03, 0.42, timber);
        add(px, 3.23, pz, 0.47, 0.17, 0.47, 0xe0dbcf);
        const [rx, rz] = point(u, side * 0.98);
        add(rx, 1.4, rz, 0.54, 1.15, 0.53, 0xe5e1d7, a);
        if (j === count) continue;
        for (const slot of [0.25, 0.75]) {
          // Guest spaces on P are less busy than permanent moorage.
          const vacancy =
            i === 1 && side > 0 ? 0.54 : i === 0 && side > 0 ? 0.33 : 0.17;
          if (rand() < vacancy) continue;
          const [bx, bz] = point(
            u + step * slot,
            side * (8.39 + rand() * 0.76),
          );
          mooring(
            add,
            bx,
            bz,
            a + Math.PI * 0.5,
            1000 + i * 100 + side * 34 + j * 2 + (slot > 0.5 ? 1 : 0),
            i === 0 ? 1.13 : 1.07,
            0,
            i === 0,
          );
        }
      }
    }
  }
  breakwater(anchored);
}

// OSM 197806505 and 577867821. Low floating concrete pontoons,
// open fairways at both ends and a bridge to the P guest float.
function breakwater(anchored: District["anchored"]) {
  const add = anchored(340, 270);
  for (let k = 1; k < path.length; k++) {
    const [x, z] = path[k - 1]!,
      [ex, ez] = path[k]!;
    const dx = ex - x,
      dz = ez - z,
      len = Math.hypot(dx, dz),
      a = Math.atan2(dz, dx);
    const c = dx / len,
      s = dz / len;
    const spans = Math.ceil(len / 16);
    for (let j = 0; j < spans; j++) {
      const px = x + (dx * (j + 0.5)) / spans,
        pz = z + (dz * (j + 0.5)) / spans;
      const w = len / spans;
      add(px, 0.29, pz, w, 1.12, 7.2, 0x716d62, a);
      add(px, 0.91, pz, w - 0.12, 0.19, 7.18, 0xc3c0b9, a);
      // Occasional side ties leave the bridge, corners and both
      // navigation entrances unobstructed. Use larger visiting craft.
      if (
        (k === 1 && [2, 4, 5, 7].includes(j)) ||
        (k === 2 && [1, 3].includes(j)) ||
        (k === 3 && j === 2) ||
        (k === 4 && [1, 2, 4].includes(j))
      ) {
        mooring(add, px + 6.28 * s, pz - 6.28 * c, a, 1633 + k * 19 + j, 1.29);
      }
      if (j % 2 === 0) {
        add(px + 2.72 * s, 1.71, pz - 2.72 * c, 0.86, 1.47, 0.73, 0xe5e2d9, a);
        add(px + 2.72 * s, 2.45, pz - 2.72 * c, 0.9, 0.17, 0.78, 0x5f756c, a);
      }
      for (const side of [-1, 1]) {
        add(
          px - side * 3.58 * s,
          0.68,
          pz + side * 3.58 * c,
          w - 0.19,
          0.41,
          0.22,
          0x53483c,
          a,
        );
        const t = w * 0.42;
        add(
          px - side * 3.16 * s + t * c,
          1.16,
          pz + side * 3.16 * c + t * s,
          0.31,
          0.42,
          0.3,
          0x393b38,
        );
      }
    }
  }
  add(339.5, 0.65, -117.5, 21, 0.66, 3.2, 0x988f7b, 0.395);
}
