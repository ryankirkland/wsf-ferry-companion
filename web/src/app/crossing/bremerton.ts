import type { boxes } from "./boxes";
type Yard = ReturnType<typeof boxes>;
const steel = 0x929da1,
  dark = 0x465056,
  concrete = 0xb7afa2;

// Use a common sea-level datum for structures spanning land and water.
export function bremerton({ anchored }: Yard) {
  const add = anchored(340, 270);
  // Manette Bridge, from the mapped abutments. Deepen each girder
  // over its support with short stepped haunches.
  const a = Math.atan2(-152, 433),
    span = Math.hypot(433, 152) / 6;
  for (let i = 0; i <= 6; i++) {
    const x = 147 + (i * 433) / 6,
      z = -808 - (i * 152) / 6;
    add(x, 14, z, 4.7, 31, 11, concrete, a);
    add(x, 27, z, 9, 3, 16, concrete, a);
    for (const sign of [-1, 1]) {
      add(x, 29, z + sign * 5, 26, 3.7, 2.2, concrete, a);
      add(x, 33, z + sign * 7, 0.25, 6, 0.24, dark);
    }
    if (i === 6) break;
    const mid = x + 433 / 12,
      at = z - 152 / 12;
    add(mid, 31, at, span + 0.2, 3, 16, concrete, a);
    for (const side of [-1, 1])
      add(mid, 33, at + side * 7.5, span, 1, 0.32, concrete, a);
  }
  // USS Turner Joy. A low, fine bow, two stacks, stepped bridge,
  // foremast yards and enclosed mounts replace its building envelope.
  const ship = (
    u: number,
    y: number,
    w: number,
    h: number,
    d: number,
    color: number,
    taper = 0,
  ) => add(243 + u, y, -308 + u * 0.047, w, h, d, color, 0.047, 0, taper);
  ship(0, 1.6, 110, 5.1, 13, dark);
  ship(0, 4, 108, 1.45, 13.4, steel);
  for (let i = 0; i < 6; i++)
    for (const side of [-1, 1])
      ship(side * (55 + i * 2), 2, 2.1, 5.6, 12 - 1.91 * i, steel);
  ship(-3, 6.1, 72, 3.2, 11, steel);
  ship(16, 9, 19, 5.7, 9, steel, 0.12);
  ship(19, 11.6, 11, 1.5, 11, 0x35414a);
  ship(19, 12.6, 12, 0.6, 11.6, steel);
  for (const u of [-19, 2]) {
    ship(u, 11, 6, 9, 5, steel, 0.2);
    ship(u, 15.6, 5, 1.1, 4, dark);
  }
  for (const u of [-45, -30, 41]) {
    const h = u === -30 ? 10 : 7;
    ship(u, h, 6, 4, 6, steel, 0.33);
    ship(u + Math.sign(u) * 5, h, 6, 0.48, 0.48, dark);
  }
  ship(10, 20, 3, 24, 3, dark, 0.92);
  for (let j = 0; j < 4; j++)
    ship(10, 18 + j * 3, 14 - 2 * j, 0.42, 0.51, dark);
  ship(10, 32, 4, 1.1, 1.4, steel);
  // Shipyard dry dock walls, a grey hull and the Hammer Head crane.
  for (const x of [-888, -568, -294]) {
    for (const s of [-1, 1]) {
      add(x + 24 * s, 1, 297, 12, 6, 410, 0x726e65);
      add(x + 24 * s, 4.3, 297, 11, 0.7, 409, concrete);
      for (let j = 0; j < 15; j++)
        add(x + 18 * s, 2, 110 + j * 26, 2.4, 5, 3, dark);
    }
  }
  add(-568, 4, 310, 31, 12, 224, dark);
  add(-568, 12, 310, 27, 7, 197, steel);
  add(-568, 21, 291, 24, 12, 68, steel, 0, 0, 0.3);
  add(-568, 35, 278, 2, 23, 2, dark);
  add(-401, 1, 436, 47, 6, 38, concrete);
  add(-401, 1, 277, 15, 5, 315, concrete);
  for (const s of [-1, 1]) {
    add(-401 + s * 8, 18, 436, 4, 36, 14, steel);
    add(-401, 36 + s * 4, 436, 96, 1.5, 15, steel);
  }
  for (let i = -6; i <= 6; i++) add(-401 + i * 7.6, 36, 436, 1, 8, 14, steel);
  add(-431, 38, 436, 19, 12, 17, 0x777b77);
  add(-365, 26, 436, 0.55, 18, 0.56, dark);
  for (const x of [-872, -603, -316]) {
    add(x, 26, 163, 6, 52, 6, steel, 0, 0, 0.4);
    add(x, 49, 163, 11, 7, 8, dark);
    add(x, 65, 185, 2.5, 3, 69, steel, 0.59, -1);
  }
  // Five sculpted fountain heads along Harborside Fountain Park.
  for (let i = 0; i < 5; i++) {
    const x = -52 - i * 12,
      z = 42 + i * 14;
    add(x, 2.4, z, 14, 1.6, 15, concrete, 0.71);
    add(x, 3.27, z, 11, 0.2, 12, 0x477577, 0.71);
    for (let j = 0; j < 3; j++) {
      const angle = (j * Math.PI) / 6;
      add(x, 5.1, z, 3.7, 3.6, 3.7, 0x775646, angle, 0, 0.53);
      add(x, 7, z, 2.3, 0.66, 2.3, 0x4f4942, angle, 0, 0.54);
    }
  }
}
