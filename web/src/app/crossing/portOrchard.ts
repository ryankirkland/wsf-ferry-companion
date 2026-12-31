import type { boxes } from "./boxes";
type District = ReturnType<typeof boxes>;
type Add = District["add"];

// Across Sinclair Inlet a roof is only a few pixels high. Keep the profile
// and the shaded eaves, and let the shared city material handle the glazing.
export function orchardBlock(
  yard: District,
  x: number,
  z: number,
  w: number,
  d: number,
  angle: number,
) {
  const add = yard.anchored(x, z);
  const key = Math.abs(31 * x + 19 * z);
  const large = w * d > 650;
  const shop = large || (z < 2310 && x < 0 && x > -1190 && w * d > 240);
  const colors = shop
    ? [0xac7260, 0xd6bea0, 0xc09976, 0xe5d9c8]
    : [0xd9d8c9, 0xabb6b8, 0x9a8175, 0xe5dac3, 0xbbc7ca];
  const h = large ? 9 + (key % 6) : shop ? 7 + (key % 5) : 5 + (key % 4);
  add(
    x,
    h / 2 - 3,
    z,
    w,
    h + 6,
    d,
    colors[key % colors.length]!,
    angle,
    shop ? 7 : 1,
  );
  const roof = [0x424c53, 0x695c56, 0x526567, 0x7c8080][key % 4]!;
  if (shop) {
    if (large) {
      add(x, h - 0.32, z, w + 0.36, 0.62, d + 0.36, 0xeee6d8, angle);
      add(x, h + 1.6, z, w * 0.35, 1.8, d * 0.31, 0xaca79d, angle);
    }
    add(x, h + 0.34, z, w + 0.6, 0.78, d + 0.6, roof, angle);
  } else {
    const long = Math.max(w, d),
      short = Math.min(w, d);
    add(
      x,
      h + 1.16,
      z,
      long + 0.9,
      2.45,
      short + 1,
      roof,
      w < d ? angle + Math.PI / 2 : angle,
      0,
      -0.96,
    );
  }
}

export function portOrchard(yard: District) {
  const add = yard.anchored(340, 270);
  const steel = 0x616e73,
    white = 0xe1dfd2;
  function float(
    x: number,
    z: number,
    toX: number,
    toZ: number,
    width: number,
    top: number,
    color: number,
  ) {
    const length = Math.hypot(toX - x, toZ - z),
      angle = Math.atan2(toZ - z, toX - x);
    add(
      (x + toX) / 2,
      (top - 0.7) / 2,
      (z + toZ) / 2,
      length,
      top + 0.7,
      width,
      color,
      angle,
    );
  }
  // North, east and west breakwaters. The public float is on the outside.
  float(-1091, 1933, -793, 1891, 6, 1.64, steel);
  float(-795, 2069, -793, 1891, 4, 1.55, steel);
  float(-1070, 1948, -1071, 2060, 4, 1.55, steel);
  for (let i = 0; i <= 15; i++) {
    const x = -1091 + i * 19.8,
      z = 1933 - i * 2.8;
    add(x, 1.8, z, 1.4, 5, 1.4, 0x4c4942);
    add(x, 4.45, z, 1.54, 0.53, 1.54, white);
    if (i % 5 === 0) add(x, 5, z, 1, 1, 1, 0xffdd99, 0, 20);
  }
  // A through F floats. Leave the visitor side open to the inlet.
  for (const [i, [x, front, back]] of (
    [
      [-1028, 1965, 2088],
      [-996, 1939, 2075],
      [-954, 1931, 2076],
      [-916, 1925, 2099],
      [-880, 1919, 2099],
    ] as const
  ).entries()) {
    float(x, front, x, 2091 + ((x + 1067) * 23) / 233, 3, 1.16, 0xa29987);
    if (i === 1 || i === 2 || i === 4)
      cover(add, x, front + 17, x, back - 7, i === 2 ? 24 : 22);
    else
      for (let j = 0; j < (back - front - 9) / 9; j++) {
        const z = front + 5 + j * 9;
        add(x, 2, z, 1, 5, 1, steel);
        for (const side of [-1, 1]) {
          if ((j + side + i) % 5 === 0) continue;
          const mid = x + side * 8;
          add(mid, 0.83, z, 12, 1.85, 4, (i + j) % 4 === 0 ? 0x405b71 : white);
          add(mid - side, 2.44, z, 7, 1.63, 3.7, white, 0, 0, 0.28);
          if ((j * 3 + i + side) % 4 === 0) {
            const mast = 14 + ((j * 7 + i) % 11);
            add(mid, mast / 2 + 2, z, 0.38, mast, 0.38, 0xc7c4bb);
            add(mid + 2, 4, z, 5, 0.54, 0.64, steel);
          }
        }
      }
  }
  // Foot ferry landing and waterfront walkway below the library.
  float(-853, 2107, -841, 1961, 7, 1.96, 0x857d72);
  float(-841, 1959, -813, 1959, 9, 1.75, 0x807565);
  add(-838, 4, 1959, 15, 4.6, 7, white);
  add(-838, 6.87, 1959, 17, 1.7, 9, 0x425e67, 0, 0, -0.88);
  for (const x of [-852, -818]) add(x, 4, 1957, 2.4, 10, 2.4, steel);
  float(-1067, 2091, -834, 2114, 7, 2.64, 0xa79c89);
  float(-834, 2114, -644, 2150, 6, 2.64, 0x958c7a);
  // The angled covered slips farther west have a very different silhouette.
  cover(add, -1358, 2190, -1249, 2321, 27);
  cover(add, -1390, 2220, -1280, 2352, 21);
  cover(add, -1551, 2420, -1474, 2528, 22);
  cover(add, -1592, 2454, -1522, 2560, 24);
  cover(add, -1639, 2400, -1572, 2593, 22);
  civicBuildings(yard);
}
function cover(
  add: Add,
  x: number,
  z: number,
  x2: number,
  z2: number,
  width: number,
) {
  const a = Math.atan2(z2 - z, x2 - x),
    length = Math.hypot(x2 - x, z2 - z);
  const cx = (x + x2) / 2,
    cz = (z + z2) / 2;
  add(cx, 3.8, cz, length, 2.3, width - 0.4, 0x39464a, a);
  add(cx, 6.38, cz, length + 1, 3.15, width, 0xc6cecb, a, 0, -0.96);
  for (let j = 0; j <= length / 10; j++) {
    const t = (j * 10) / length;
    add(
      x + (x2 - x) * t,
      2.4,
      z + (z2 - z) * t,
      1,
      5.5,
      width + 0.1,
      0xd2cdbc,
      a,
    );
    add(x + (x2 - x) * t, 1, z + (z2 - z) * t, 7, 2.3, width - 1, 0xdfded0, a);
  }
}
function civicBuildings(yard: District) {
  const add = yard.anchored(-1038, 2311),
    sand = 0xdecbb0,
    slate = 0x425963;
  for (const side of [-1, 1]) {
    add(-1038 + side * 14, 4, 2311, 20, 18, 26, sand, 0, 7);
    add(-1038 + side * 14, 14.8, 2311, 21, 4, 28, slate, 0, 0, -0.94);
  }
  add(-1038, 8, 2300, 11, 25, 12, sand);
  add(-1038, 16, 2293.7, 7, 7, 1, slate);
  add(-1038, 16, 2293, 4.6, 4.6, 0.6, 0xffedc0, 0, 20);
  add(-1038, 21, 2300, 13, 1.4, 14, slate);
  add(-1038, 26, 2300, 12, 10, 13, slate, 0, 0, 0.96);
  const county = yard.anchored(-1012, 2624);
  county(-1012, 4, 2624, 71, 21, 42, 0xb48c70, 0, 7);
  county(-1012, 15, 2624, 74, 1.6, 44, slate);
  county(-992, 11, 2601, 25, 16, 12, 0x7c999e, 0, 4);
  county(-992, 20, 2601, 27, 2.5, 14, slate);
}
