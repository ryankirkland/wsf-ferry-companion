import type { boxes } from "./boxes";
import type { Sections } from "./sections";
type Add = ReturnType<typeof boxes>["add"];

// Keep every ledge on its own mapped wall, including the oblique
// southwest faces of the Denny Triangle towers. Rings use decimetres.
export function towerTrim(
  add: Add,
  x: number,
  z: number,
  sections: Sections[number],
) {
  const first = x === 21372 && z === -5651;
  const helios = x === 21468 && z === -5412;
  const emerald = x === 21403 && z === -5404;
  const century = x === 21634 && z === -5367;
  const tint =
    x === 21437 && z === -6009
      ? 0xcc9164
      : x === 21575 && z === -5887
        ? 0x709ba3
        : x === 21542 && z === -6054
          ? 0x829775
          : 0;
  if (!first && !century && !tint && !helios && !emerald) return;
  for (const [low, top, , , ring] of sections) {
    if (top < 90) continue;
    for (let i = 0; i < ring.length; i++) {
      const [a, b] = ring[i]!,
        [c, d] = ring[(i + 1) % ring.length]!;
      const u = x + 0.05 * (a + c),
        v = z + 0.05 * (b + d);
      const angle = Math.atan2(d - b, c - a);
      const length = 0.1 * Math.hypot(c - a, d - b);
      if (length < 3) continue;
      if (helios || emerald) {
        // Trace the stepped rooftop enclosures and terraces separately.
        const crown = top > 130;
        add(
          u,
          top - 0.42,
          v,
          length,
          crown ? 1.84 : 0.77,
          1.05,
          crown ? 0xe1e4df : 0xa6b9bf,
          angle,
        );
        if (crown && top - low > 3.5) {
          for (let j = 1; j <= 3; j++)
            add(
              u,
              top - 1.44 - j * 0.63,
              v,
              length,
              0.31,
              0.82,
              0xb8c2c4,
              angle,
            );
        }
        // Helios has fritted spandrels facing south and west.
        if (helios && low === 0 && length > 15 && (d < b || c < a)) {
          for (let j = 1; j < 33; j++) {
            const along = length * 0.23 * Math.sin(0.89 * j + i);
            add(
              u + along * Math.cos(angle),
              (top * j) / 33,
              v + along * Math.sin(angle),
              length * 0.51,
              1.04,
              0.92,
              j % 4 ? 0x718897 : 0x4c6476,
              angle,
            );
          }
        }
        continue;
      }
      const trim = first ? 0xcbd0c9 : century ? 0xbfb2a2 : 0x89999c;
      add(u, top - 0.38, v, length, 0.86, first ? 2.2 : 1.24, trim, angle);
      if (top - low < 54) continue;
      if (first) {
        // Exposed balcony slabs beneath the elevated roof garden.
        for (let j = 1; j < 33; j++) {
          const h = low + ((top - low) * j) / 33;
          add(u, h, v, length, 0.31, 2.44, 0xb2bab9, angle);
        }
      } else if (length > 15) {
        const count = Math.ceil(length / (century ? 6.85 : 8.2));
        for (let j = 0; j < count; j++) {
          const f = (j + 0.5) / count;
          const offset = century ? 0 : 2.8 * (j % 3);
          add(
            x + 0.1 * (a + (c - a) * f),
            0.5 * (top + low) + offset,
            z + 0.1 * (b + (d - b) * f),
            century ? 0.91 : 0.54,
            top - low - 2 * offset,
            1.34,
            century ? trim : tint,
            angle,
          );
        }
      }
    }
  }
}

// 1600 Seventh. Alternate pale spandrels with inset window ribbons
// between full-height piers. Roof equipment stays within the parapet.
export function seventh(
  add: Add,
  x: number,
  z: number,
  w: number,
  d: number,
  h: number,
  angle: number,
) {
  function part(
    u: number,
    v: number,
    y: number,
    width: number,
    depth: number,
    height: number,
    color: number,
    material = 0,
  ) {
    add(
      x + Math.cos(angle) * u - Math.sin(angle) * v,
      y,
      z + Math.sin(angle) * u + Math.cos(angle) * v,
      width,
      height,
      depth,
      color,
      angle,
      material,
    );
  }
  part(0, 0, h / 2 - 3, w - 1.2, d - 1.2, h + 6, 0x455865, 3);
  for (let j = 0; j <= 33; j++)
    part(0, 0, 5 + (j * (h - 6)) / 33, w, d, 1.29, 0xbabbb6);
  for (const sign of [-1, 1]) {
    for (let i = -3; i <= 3; i++)
      part(
        (i * (w - 2)) / 6,
        sign * (d / 2 - 0.41),
        h / 2,
        1.86,
        1.56,
        h,
        0xd4d6cf,
      );
    for (let i = -1; i <= 1; i++)
      part(sign * (w / 2 - 0.42), i * d * 0.31, h / 2, 1.46, 2.4, h, 0xc8c9c5);
  }
  part(0, 0, h - 1.15, w + 0.35, d + 0.35, 2.38, 0xd9d7cf);
  part(-4, 0, h + 2.1, w * 0.62, d * 0.53, 4.4, 0x838882);
  for (let j = -1; j <= 1; j++)
    part(-4 + j * 8, 0, h + 4.65, 6.28, 8, 0.94, 0x596366);
}
