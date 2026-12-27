import { passengerPier } from "./pier50";
import { waterfrontCourts } from "./western";
import { federalOffice } from "./federal";
import { waterfrontTraffic } from "./alaskan";
import { pier54 } from "./pier54";
import type { boxes } from "./boxes";
type District = ReturnType<typeof boxes>;

// Several mapped roof heights describe only the podium. Keep the base
// and build a distinct crown on the same terrain sample.
export function seattle(district: District) {
  const { anchored } = district;
  federalOffice(district);
  waterfrontCourts(district);
  const glass = 0x547382,
    steel = 0x61757d;
  thirdAvenue(anchored(21731, -5023));
  const union = anchored(22044, -5384);
  union(22044, 96, -5384, 56, 192, 45, glass, -0.55, 1);
  union(22044, 198, -5384, 56, 13, 43, steel, -0.55, 0, 0.26);
  union(22055, 115, -5371, 12, 230, 11, 0xb5c6cc, -0.55, 1);
  const municipal = anchored(22228, -4782);
  municipal(22228, 95, -4782, 48, 190, 48, 0x867467, -0.545, 1);
  municipal(22228, 205, -4782, 51, 31, 51, steel, -0.545, 0, 0.49);
  // Rainier Square narrows above the podium.
  const rainier = anchored(21841, -5222);
  for (let i = 0; i < 11; i++) {
    const span = 42 + 55 * Math.exp(-i * 0.55);
    rainier(
      21841,
      12 + i * 23.5,
      -5222 + (span - 50) * 0.36,
      span,
      23.6,
      53,
      glass,
      1.021,
      1,
    );
  }
  // Pilings, decks, bays and gabled sheds south of the Great Wheel.
  const add = anchored(20700, -4500);
  for (const [x, z, w, d, paint] of [
    [21378, -4831, 125, 32, 0xb1815f],
    [21449, -4758, 70, 27, 0x905141],
    [21475, -4685, 121, 48, 0xd4c4a5],
    [21218, -5049, 147, 22, 0x38464b],
  ] as const) {
    const trim =
      z === -4831
        ? 0xe3b452
        : z === -4758
          ? 0xf3e1bd
          : z === -4685
            ? 0xc6d2c7
            : 0xadccc5;
    const awning =
      z === -4831
        ? 0xb1442a
        : z === -4758
          ? 0x225869
          : z === -4685
            ? 0x316044
            : 0x577785;
    add(x, 2.65, z, w + 14, 1.16, d + 9, 0x796958);
    // Pier 54's north wall steps down into the low glazed annex.
    const setback = z === -4685 ? 6 : 0;
    add(x, 7.36, z + setback * 0.5, w, 8.36, d - setback, paint);
    // Recessed timber bays and projecting canopies on the overwater sheds.
    const count = Math.floor(w / (d > 40 ? 9.3 : 6.9)),
      bay = w / count;
    for (const sign of [-1, 1]) {
      const face = z + sign * d * 0.5;
      for (let i = 0; i < count; i++) {
        const u = x - w * 0.5 + bay * (i + 0.5);
        if (setback && sign < 0) continue;
        const door = (i + count) % 5 === 0;
        const size = bay * (door ? 0.76 : 0.84);
        add(
          u,
          door ? 5.93 : 6.34,
          face + sign * 0.06,
          size,
          door ? 5.36 : 3.63,
          0.17,
          door ? 0x473f36 : 0x26383d,
        );
        add(u, 9.71, face + sign * 0.13, bay * 0.85, 1.29, 0.32, 0x435054);
        add(
          u - bay * 0.5 + 0.17,
          7.36,
          face + sign * 0.23,
          0.4,
          8.33,
          0.57,
          0x504038,
        );
        if (door) {
          for (let j = 1; j < 7; j++)
            add(
              u,
              3.36 + j * 0.73,
              face + sign * 0.17,
              size,
              0.052,
              0.09,
              0x827c6f,
            );
        } else {
          for (let j = -2; j <= 2; j++)
            add(
              u + (j * size) / 6,
              6.35,
              face + sign * 0.18,
              0.123,
              3.7,
              0.16,
              0xbfb8a8,
            );
        }
        if (z === -4758 || (i + count) % 4 < 2) {
          add(u, 8.53, face + sign * 1.25, bay, 0.42, 2.57, awning);
          add(
            u,
            8.29,
            face + sign * 2.5,
            bay,
            z === -4758 ? 0.47 : 0.19,
            0.13,
            trim,
          );
          if (z === -4831)
            for (let stripe = -2; stripe <= 2; stripe++)
              add(
                u + stripe * bay * 0.2,
                8.756,
                face + sign * 1.25,
                bay * 0.069,
                0.041,
                2.55,
                0xffefcf,
              );
        }
      }
    }
    if (z === -4685) pier54(add, x, z, w, d);
    else {
      // Public end of the pier. Harborside glazing, shade canopies
      // and benches sit inside the outer line of pilings.
      for (const sign of [-1, 1]) {
        const face = x - w / 2;
        const center = z + sign * d * 0.303;
        add(face - 0.14, 6.48, center, 0.41, 4.49, d * 0.267, 0x335467, 0, 2);
        add(face - 1.32, 8.87, center, 3.28, 0.38, d * 0.31, awning);
        for (const j of [-1, 1]) {
          add(
            face - 2.62,
            6.01,
            center + j * d * 0.14,
            0.16,
            5.77,
            0.16,
            0x423f36,
          );
          add(face - 4.51, 3.57, center + j * 2.14, 0.61, 0.69, 2.51, 0x80593b);
        }
      }
      // Support the outer deck edge across the full width of the shed.
      const rim = x - w / 2 - 6.2;
      for (const h of [3.69, 4.22]) add(rim, h, z, 0.11, 0.12, d + 8, steel);
      const spans = Math.ceil((d + 8) / 3.6);
      for (let j = 0; j <= spans; j++) {
        const at = z + (j / spans - 0.5) * (d + 8);
        add(rim, 3.68, at, 0.13, 1.17, 0.13, steel);
        if (j % 2 === 1) add(rim, 1, at, 0.96, 4.34, 0.96, 0x423931);
      }
      // Each remaining shed has one continuous ridge.
      const pitch = d < 26 ? 2.7 : z === -4831 ? 6.3 : 4.4;
      const roof = z === -5049 ? 0x3a444c : d < 28 ? 0x645047 : 0x3f5055;
      const mid = z;
      add(x, 11.5 + pitch / 2, mid, w + 3, pitch, d + 1.1, roof, 0, 0, -0.98);
      add(x, 11.5 + pitch, mid, w + 3, 0.39, 0.72, 0x888781);
      // Gable trim follows each roof pitch in the vertical plane.
      const run = (d + 1.1) * 0.5,
        front = x - w * 0.5 - 1.55;
      for (const side of [-1, 1])
        add(
          front,
          11.5 + pitch * 0.5,
          mid + side * run * 0.5,
          0.34,
          0.38,
          Math.hypot(run, pitch),
          trim,
          -side * Math.atan2(pitch, run),
          -1,
        );
      if (z === -5049) {
        add(x, 14.39, mid, 134, 2.1, 5.7, 0x405055);
        add(x, 15.97, mid, 135, 1.17, 6.42, 0x393f43, 0, 0, -0.96);
        for (const side of [-1, 1])
          for (let j = -21; j <= 21; j++) {
            add(
              x + j * 3,
              14.84,
              mid + side * 2.86,
              2.88,
              0.93,
              0.13,
              0xbec1bc,
            );
            add(
              x + j * 3,
              14.84,
              mid + side * 2.94,
              2.59,
              0.72,
              0.13,
              0x303939,
            );
          }
      }
      if (z === -4831) {
        // End the terrain cut under the landward end of Pier 56.
        add(21412, 1.07, mid, 1.26, 4.19, 58.5, 0x47403b);
        for (let j = -6; j <= 6; j++) {
          add(21411.24, 1.05, mid + 4.6 * j, 0.66, 4.27, 0.72, 0x34302c);
        }
        for (let j = 0; j < 12; j++) {
          const station = x - w / 2 + 1 + j * 8.16;
          add(station, 1.92, mid, 1.14, 0.65, d + 7.6, 0x574e42);
          for (const v of [-12, -4, 4, 12])
            add(station, 0.42, mid + v, 0.87, 3.25, 0.87, 0x39342f);
        }
        // Raised clerestory with recessed lights and roof cap.
        add(x, 17.81, mid, w * 0.7, 2.43, 4.91, 0x33434a);
        add(x, 19.12, mid, w * 0.72, 0.42, 5.72, 0xc0c2b8);
        for (let j = -10; j <= 10; j++)
          add(x + j * 4.23, 18.22, mid, 0.22, 1.47, 5.06, trim);
      }
      for (
        let j = 0;
        z !== -5049 && z !== -4831 && j < Math.floor(w / 19);
        j++
      ) {
        const u = x - w / 2 + 9.5 + j * 19;
        add(u, 11.5 + pitch, mid, 5.7, 0.68, 1.25, 0x767d7d);
        add(u, 11.9 + pitch, mid, 6, 0.27, 1.53, 0xa6aba9);
      }
      add(x - w * 0.5 - 0.19, 6.01, mid, 0.48, 5.55, 6.1, 0x343e41);
      for (const sign of [-1, 1]) {
        add(
          x - w * 0.5 - 0.39,
          6.21,
          mid + sign * 3.13,
          0.47,
          5.97,
          0.38,
          0xc9c4b4,
        );
        add(
          x - w * 0.5 - 1.16,
          9.14,
          mid + sign * 1.75,
          3.43,
          0.29,
          3.56,
          awning,
        );
      }
    }
    if (z !== -4685) add(x, 11, z, w + 3, 0.51, d + 2, 0xe5dcca);
    for (const side of [-1, 1]) {
      add(x, 4.22, z + side * (d / 2 + 4), w + 14, 0.12, 0.13, steel);
      for (let j = 0; j <= w + 12; j += 5) {
        add(
          x - w / 2 - 6 + j,
          1.05,
          z + side * (d / 2 + 3),
          1.1,
          4.27,
          1.1,
          0x493d35,
        );
        add(
          x - w / 2 - 6 + j,
          3.69,
          z + side * (d / 2 + 4),
          0.15,
          1.16,
          0.15,
          steel,
        );
      }
    }
  }
  // Stadium roofs, with Lumen's twin white trusses.
  for (const side of [-1, 1]) {
    const x = 22075 + side * 73;
    for (let i = -9; i <= 9; i++) {
      const y = 69 - 31 * (i / 10) ** 2,
        z = -3685 + 12 * i;
      if (i % 3 === 0) {
        add(x + side * 26, y * 0.5, z, 3.12, y, 3.7, 0xe2e1d9);
        add(x - side * 21, y * 0.5, z, 2.7, y, 3.2, 0x717778);
      }
      add(x, y, z, 66, 3, 12.3, 0x9ba6a7, Math.atan(-0.052 * i), -1);
      add(
        x + side * 27,
        y + 6,
        z,
        3,
        3.6,
        13,
        0xe7e5db,
        Math.atan(-0.052 * i),
        -1,
      );
      add(x + side * 27, y + 3, z, 1, 7, 1, 0xe7e5db);
    }
  }
  for (const side of [-1, 1])
    for (let i = -2; i <= 2; i++) {
      const h = 69 - 2.2 * i * i;
      add(22035 + side * 88, h / 2, -3267 + i * 36, 5, h, 5, steel);
    }
  for (let i = -5; i <= 5; i++)
    add(
      22035,
      69 - i * i * 0.55,
      -3267 + i * 18,
      184,
      6,
      19,
      0x555f64,
      -i * 0.061,
      -1,
    );
  // Terminal gantry cranes, with booms and cable stays.
  for (const z of [-2967, -2802, -2743, -2248, -2199]) {
    const x = 20954;
    for (const side of [-1, 1]) {
      add(x, 28, z + side * 10, 32, 53, 3, 0x974832, 0, 0, 0.44);
      add(x, 76, z + side * 9, 3, 55, 3, 0xb94022);
      for (const reach of [-62, 54])
        add(
          x + reach / 2,
          76.5,
          z + side * 9,
          Math.hypot(reach, 47),
          0.81,
          0.81,
          0x5d5956,
          Math.atan2(-47, reach),
          -3,
        );
    }
    add(x, 53, z, 132, 5, 19, 0xbe5430);
    add(x, 100, z, 4, 3, 23, 0xcc6032);
    add(x + 45, 59, z, 18, 8, 17, 0xece6da);
  }
}

// Street-level foreground viewed over the Colman Dock vehicle spans.
// Lay out the promenade and terminal buildings on a common tidal datum.
export function alaskanWay({ anchored }: District) {
  const add = anchored(20700, -4500);
  const concrete = 0xb5b7b4,
    glass = 0x476172,
    frame = 0xe4e1d6;
  // Perimeter wall, bus bays and covered pedestrian connection.
  add(21606, 2.68, -4499, 23, 1.55, 238, 0x85847d);
  add(21606, 3.54, -4499, 17, 0.12, 238, 0x46494b);
  for (const x of [21597, 21615]) add(x, 3.63, -4499, 1.6, 0.21, 237, concrete);
  for (const side of [-1, 1]) {
    for (let i = 0; i < 40; i++) {
      const z = -4614 + i * 5.8;
      add(21606 + side * 3.6, 3.623, z, 0.16, 0.036, 2.8, 0xedebe5);
    }
  }
  add(21574, 9.47, -4495, 107, 1.1, 9.8, 0xa29f93);
  add(21574, 11.7, -4495, 107, 3.4, 8.1, glass, 0, 2);
  add(21574, 13.51, -4495, 108, 0.35, 10.1, frame);
  for (let j = 0; j < 9; j++) {
    const x = 21531 + j * 11.7;
    if (x < 21570 || x > 21615) add(x, 6.23, -4495, 1.05, 6.6, 5.7, concrete);
    add(x, 11.72, -4495, 0.28, 4, 8.4, frame);
  }
  passengerPier(add);
  // Frontage facing the dock. Vary setbacks, roof equipment and parapets.
  for (const [x, z, h, w, d, paint] of [
    [21646, -4457, 23, 32, 40, 0x916657],
    [21649, -4419, 19, 38, 31, 0x996d55],
    [21662, -4492, 36, 38, 27, 0xc4afa0],
    [21657, -4531, 27, 31, 37, 0x677c87],
    [21639, -4569, 18, 25, 25, 0x9a7161],
    [21689, -4395, 16, 29, 44, 0x905a45],
  ] as const) {
    const block = anchored(x, z);
    block(x, h * 0.5 - 1, z, w, h + 2, d, paint, 0, 1);
    block(x, h + 0.45, z, w + 1, 0.89, d + 1, concrete);
    block(x, h + 1.73, z, w * 0.44, 2.3, d * 0.55, 0x68696a);
    block(x - w * 0.5, 3, z, 0.85, 5, d - 0.5, glass, 0, 2);
    for (const y of [5.6, h - 1.6])
      block(x - w * 0.5, y, z, 1.3, 0.54, d + 0.5, frame);
    for (let j = -2; j <= 2; j++)
      block(x - w * 0.5, h * 0.5, z + j * d * 0.232, 0.73, h, 0.63, paint);
  }
  waterfrontTraffic(anchored);
  for (let i = 0; i < 22; i += 2) {
    const z = -4610 + i * 10.3;
    if (Math.min(Math.abs(z + 4470), Math.abs(z + 4540)) < 10) continue;
    add(21597, 7.77, z, 0.22, 8.4, 0.22, 0x37484d);
    add(21598, 11.96, z, 2.34, 0.22, 0.35, 0xcecdc8);
  }
  // Work from actual mapped pier coordinates north of the Wheel.
  // Leave open gaps between the Aquarium, Pier 62 and Bell Harbor.
  for (const [x, z, span, depth, a] of [
    [21083, -5173, 149, 37, 0.084],
    [20893, -5326, 208, 50, 0.708],
  ] as const) {
    const c = Math.cos(a),
      s = Math.sin(a);
    const pier = anchored(x, z);
    function part(
      u: number,
      v: number,
      y: number,
      w: number,
      h: number,
      d: number,
      tint: number,
      kind = 0,
      roof = 0,
    ) {
      pier(
        x + c * u - s * v,
        y,
        z + s * u + c * v,
        w,
        h,
        d,
        tint,
        a,
        kind,
        roof,
      );
    }
    for (let u = 6 - span / 2; u < span / 2; u += 7)
      for (const side of [-1, 1]) {
        part(u, side * (depth / 2 - 0.45), 1.62, 0.84, 4.97, 0.84, 0x534744);
        if (u > 0)
          part(u, side * (depth / 2 - 0.45), 6.41, 0.11, 4.88, 0.11, 0xe8e1c8);
      }
    if (x === 21083) {
      for (const k of [-1, 1]) {
        part(k * 36, 0, 4.57, 22, 2.61, 14, 0x937558);
        part(k * 36, 0, 6.35, 23, 0.99, 15, 0xe2d7bd, 0, -0.89);
      }
    } else {
      for (let j = -2; j <= 2; j++) {
        const h = 9.7 + (2 - Math.abs(j)) * 2.8;
        part(j * 32, 0, 3.25 + h * 0.5, 32, h, 29, 0xd6d1be, 2);
        part(j * 32, 0, 3.32 + h, 33, 0.62, 32, 0xe1ddd1);
        part(j * 32, 0, 5 + h, 32, 3.1, 32, 0x596d74, 0, -0.96);
        for (let k = -2; k <= 2; k++)
          part(j * 32 + k * 6, 14.75, 3.26 + h * 0.5, 0.57, h, 0.95, 0xe2daca);
      }
    }
  }
  for (const z of [-4593, -4470, -4399])
    for (let k = -7; k <= 7; k++)
      add(21606 + k * 1.09, 3.63, z, 0.61, 0.035, 4.61, 0xe4e2d6);
}

// Low-rise street wall behind the piers. The long sides of these
// mapped blocks follow Western Avenue. Reuse the centre elevation so
// projecting bays and rooftop equipment don't step down the slope.
export function westernAvenue(
  { anchored }: District,
  x: number,
  z: number,
  angle: number,
) {
  const properties = [
    [21595, -4828, 73, 33, 13, 0xa27055, 9],
    [21639, -4835, 36, 33, 24, 0xbfb7a5, 6],
    [21643, -4749, 74, 33, 20, 0xbba186, 12],
    [21643, -4640, 74, 41, 19, 0xb99a82, 11],
  ] as const;
  const parcel = properties.find(([a, b]) => x === a && z === b);
  if (!parcel) return false;
  const [, , w, d, h, paint, bays] = parcel;
  const add = anchored(x, z);
  const c = Math.cos(angle),
    s = Math.sin(angle);
  function place(
    u: number,
    v: number,
    y: number,
    width: number,
    depth: number,
    height: number,
    tint: number,
    glass = 0,
  ) {
    add(
      x + c * u - s * v,
      y,
      z + s * u + c * v,
      width,
      height,
      depth,
      tint,
      angle,
      glass,
    );
  }
  place(0, 0, h / 2 - 3, w, d, h + 6, paint, 4);
  place(0, 0, h + 0.19, w + 0.69, d + 0.69, 0.55, 0x514f4a);
  const maritime = z === -4640;
  if (maritime) {
    place(0, 0, h + 0.59, w + 1, d + 1, 0.85, 0xd9ccbb);
    place(0, 0, h + 6.55, w - 5, d - 5, 11.16, 0x455664, 3);
    for (let i = 0; i < 4; i++)
      place(0, 0, h + 1.1 + i * 3.73, w - 4, d - 4, 0.43, 0x323e46);
    place(0, 0, h + 12.57, w - 2, d - 2, 0.57, 0x333e43);
    place(-12, 1, h + 14.11, 23, 12, 2.57, 0x697276);
  } else place(-w * 0.23, 1, h + 1.83, w * 0.24, 7, 2.92, 0x75736e);
  for (const k of [-1, 1]) {
    place(0, (k * d) / 2, h + 0.53, w + 0.79, 0.66, 1.21, 0xc7b8a0);
    place((k * w) / 2, 0, h + 0.53, 0.56, d, 1.21, paint);
  }
  const out = Math.sign(s);
  const bay = w / bays;
  for (let j = 0; j < bays; j++) {
    const u = (j + 0.5) * bay - w / 2;
    const front = (out * d) / 2;
    if (maritime) {
      place(
        u,
        front,
        1.96,
        bay - 0.53,
        0.45,
        4.01,
        j % 3 ? 0x3e535a : 0x716153,
        2,
      );
      place(
        u - bay * 0.5,
        front + out * 0.74,
        2.04,
        0.81,
        1.02,
        4.29,
        0xd9cbbd,
      );
      place(u, front + out * 0.81, 4.38, bay, 0.79, 0.35, 0xd9cbbd);
    } else place(u, front, 1.94, bay - 0.77, 1, 3.91, 0x344347);
    place(
      u,
      front + out * 0.83,
      4.1,
      bay - 0.19,
      2.96,
      0.22,
      j % 3 ? 0x3c5151 : 0x754539,
    );
    place(u - bay * 0.5, front, h * 0.5, 0.72, 1.42, h, paint);
    if (h === 20 && j % 3 !== 0) {
      place(u, front + out * 0.81, 11.34, bay - 0.59, 1.86, 12.4, 0x7d9094, 3);
      for (let k = 0; k < 5; k++)
        place(u, front + out, 5.14 + k * 3.1, bay - 0.44, 2.03, 0.31, 0xe1d9c7);
    }
    if (j % 4 === 2) place(u, 1.5, h + 1.04, 3.11, 3.21, 1.3, 0x8a8f89);
  }
  return true;
}

// Equal speeds within each lane keep the initial gaps through wraparound.
// The outer lanes run more slowly and carry buses and delivery vans.
// 1201 Third. Keep the setbacks and limestone piers in the same local
// axes as the mapped podium. The bays narrow in the upper storeys.
function thirdAvenue(add: District["add"]) {
  const angle = -0.555,
    c = Math.cos(angle),
    s = Math.sin(angle);
  const stone = 0xc8bda9,
    glass = 0x263f54;
  function part(
    u: number,
    v: number,
    y: number,
    w: number,
    d: number,
    h: number,
    color: number,
    style = 0,
    taper = 0,
  ) {
    add(
      21731 + c * u - s * v,
      y,
      -5023 + s * u + c * v,
      w,
      h,
      d,
      color,
      angle,
      style,
      taper,
    );
  }
  for (const [base, top, size, bays] of [
    [11, 151, 51, 7],
    [151, 207, 43, 5],
    [207, 224, 34, 5],
    [224, 231, 23, 3],
  ] as const) {
    const height = top - base,
      center = (base + top) * 0.5;
    part(0, 0, center, size, size, height, glass, 3);
    part(0, 0, top - 0.84, size + 1.4, size + 1.4, 1.65, stone);
    for (const side of [-1, 1]) {
      for (let i = 0; i <= bays; i++) {
        const pos = size * (i / bays - 0.5),
          edge = side * size * 0.5;
        const wide = i === 0 || i === bays || i === 2 || i === bays - 2;
        const width = wide ? 1.91 : 0.61;
        part(pos, edge, center, width, 2.2, height + 1.3, stone);
        if (i > 0 && i < bays)
          part(edge, pos, center, 2.2, width, height + 1.3, stone);
        if (wide) {
          part(pos, edge, top + 1.3, width, 2.21, 3.2, stone, 0, 0.32);
          if (i > 0 && i < bays)
            part(edge, pos, top + 1.3, 2.21, width, 3.2, stone, 0, 0.32);
        }
      }
    }
  }
  part(0, 0, 237, 23, 23, 12, 0x96948a, 0, 0.85);
  part(0, 0, 247, 1.52, 1.52, 12, stone, 0, 0.79);
}

// The narrow walks are independent mapped ways around Pier 56.
// Each piling and deck uses the same datum as the adjoining shed.
export function pier56Walk(
  { anchored }: District,
  x: number,
  z: number,
  w: number,
  d: number,
  angle: number,
) {
  if (!(
    (x === 21391 && z === -4812) ||
    (x === 21371 && z === -4856) ||
    (x === 21410 && z === -4855)
  ))
    return false;
  const add = anchored(20700, -4500);
  add(x, 2.83, z, w, 0.78, d, 0x796958, angle);
  const spans = Math.ceil(w / 8);
  for (let i = 0; i <= spans; i++) {
    const u = (i / spans - 0.5) * (w - 1.5);
    for (const side of [-1, 1]) {
      const v = side * (d * 0.5 - 0.69);
      add(
        x + u * Math.cos(angle) - v * Math.sin(angle),
        0.62,
        z + v * Math.cos(angle) + u * Math.sin(angle),
        0.85,
        3.91,
        0.85,
        0x393635,
        angle,
      );
    }
  }
  return true;
}
