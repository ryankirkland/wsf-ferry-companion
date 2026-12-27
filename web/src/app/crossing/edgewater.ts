import type { boxes } from "./boxes";
import { extrude, type Sections } from "./sections";

// OSM relation 3156102. The two outer ways meet on the north
// return and the promenade. Keep the cut across the west corner.
// Offsets in decimetres from a water sample just south of the hotel.
const footprint: Sections[number][number][4] = [
  [30, -290],
  [-470, -660],
  [-460, -880],
  [-30, -880],
  [-30, -580],
  [70, -490],
  [1070, -490],
  [1070, -450],
  [1170, -450],
  [1170, -380],
  [1290, -380],
  [1290, -290],
];
const triangles = [
  9, 11, 10, 9, 8, 7, 7, 6, 5, 1, 3, 2, 4, 0, 5, 11, 9, 0, 0, 7, 5, 3, 1, 4, 7,
  0, 9, 0, 4, 1,
];
export function edgewater(
  { anchored }: ReturnType<typeof boxes>,
  walls: number[],
) {
  const add = anchored(20500, -5560);
  const cedar = 0xbc926c,
    sill = 0xe1d5bf,
    beam = 0x51433b,
    dark = 0x34434b;
  extrude(
    walls,
    20500,
    -5560,
    [
      [2.45, 3.42, beam, "", footprint, triangles],
      [3.42, 16.56, 0xd5cdbf, "stone", footprint, triangles],
      [16.56, 17.14, cedar, "", footprint, triangles],
    ],
    sill,
  );
  // Recessed decks with vertical partitions and a deep top cornice.
  function bays(x: number, z: number, dx: number, dz: number, count: number) {
    const span = Math.hypot(dx, dz),
      angle = Math.atan2(dz, dx);
    function part(
      u: number,
      v: number,
      y: number,
      w: number,
      d: number,
      h: number,
      paint: number,
    ) {
      add(
        x + (dx * u - dz * v) / span,
        y,
        z + (dz * u + dx * v) / span,
        w,
        h,
        d,
        paint,
        angle,
      );
    }
    const pitch = span / count;
    part(span / 2, 0.73, 3.21, span, 1.65, 0.62, cedar);
    part(span / 2, 1, 16.82, span, 2.24, 0.68, cedar);
    for (let i = 0; i < count; i++) {
      const u = (i + 0.5) * pitch;
      part(u, 0.85, 1.06, 0.69, 0.79, 3.96, 0x3f3530);
      // Pairs of projecting light-clad rooms between darker balconies.
      const projecting = i % 5 === 1 || i % 5 === 2;
      part(
        u,
        0.36,
        9.88,
        pitch - 0.17,
        0.84,
        12.91,
        projecting ? 0xc2bbae : dark,
      );
      if (projecting) {
        // At 1.1 km the depth buffer cannot reliably distinguish
        // glazing placed 10 cm over siding. Leave real openings.
        const pane = pitch * 0.62,
          jamb = (pitch - 0.34 - pane) * 0.5;
        for (const sign of [-1, 1])
          part(
            u + sign * (pane + jamb) * 0.5,
            1.13,
            8.4,
            jamb,
            0.85,
            9.72,
            0xd3caba,
          );
        for (const h of [3.54, 6.78, 10.02]) {
          part(u, 1.13, h + 0.565, pane, 0.85, 1.13, 0xd3caba);
          part(u, 1.13, h + 3.005, pane, 0.85, 0.47, sill);
          part(
            u,
            1.245,
            h + 1.95,
            pane,
            0.31,
            1.64,
            (i + Math.floor(h)) % 3 === 0 ? 0x71818a : dark,
          );
        }
        part(u, 0.91, 14.89, 0.19, 0.27, 3.2, sill);
      } else part(u, 0.91, 9.9, 0.19, 0.27, 12.97, sill);
      part(i * pitch, 0.73, 9.94, 0.34, 1.52, 13.1, sill);
      // Diagonal knee from the partition into the top balcony.
      if (dz === 0)
        add(x + i * pitch, 12.72, z + 1.49, 0.19, 0.19, 1.22, cedar, 1.06, -1);
      for (const h of [3.54, 6.78, 10.02, 13.26]) {
        part(u, 0.91, h, pitch, 1.89, 0.23, beam);
        if (projecting && h < 13) continue;
        const blind = Math.sin(74 * i + 93 * h);
        if (blind > 0.01)
          part(
            u + 0.43,
            0.83,
            h + 1.54,
            1.7 + blind,
            0.19,
            2.65,
            blind > 0.53 ? 0xc6bdab : 0x877f72,
          );
        part(u, 1.68, h + 0.63, pitch, 0.11, 1.07, h > 13 ? beam : 0x71685e);
        part(u, 1.69, h + 1.16, pitch, 0.21, 0.085, sill);
      }
    }
  }
  bays(20503, -5589, 126, 0, 27);
  bays(20453, -5626, 50, 37, 13);
  bays(20454, -5648, -1, 22, 5);
  for (const x of [20466, 20485, 20524, 20558, 20593]) {
    const z = x < 20500 ? -5635 : -5599;
    add(x, 17.67, z, 4.6, 1.14, 3.17, 0x6d716e);
    add(x, 18.28, z, 4.82, 0.17, 3.41, 0xa3a39c);
  }
}
