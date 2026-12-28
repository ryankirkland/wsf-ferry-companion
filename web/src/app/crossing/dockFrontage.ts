import { serviceRoof } from "./roofscape";
import type { boxes } from "./boxes";

// Fronts face west across Alaskan Way. Keep masonry returns and shop
// canopies on the same foundation as the upper floors and roof plant.
export function dockFrontage(anchored: ReturnType<typeof boxes>["anchored"]) {
  for (const [x, z, h, w, d, paint, bays, trim, awning] of [
    [21646, -4457, 23, 32, 40, 0x815043, 6, 0xb89472, 0x284338],
    [21649, -4419, 19, 38, 31, 0x906450, 4, 0x713a31, 0x803f2b],
    [21662, -4492, 36, 38, 27, 0xc4afa0, 5, 0xd5c7ae, 0x374449],
    [21657, -4531, 27, 31, 37, 0x677c87, 7, 0x929491, 0x38464b],
    [21639, -4569, 18, 25, 25, 0x9a7161, 3, 0x65463a, 0x613735],
    [21689, -4395, 16, 29, 44, 0x905a45, 6, 0xba9879, 0x3b5246],
  ] as const) {
    // The first five entrances sit on the level road apron. Use the
    // street datum, not the hillside beneath the rear of the block.
    const add = anchored(21610, -4500);
    const face = x - w / 2,
      pitch = (d - 1) / bays;
    const historic = h < 25;
    const cornice = historic ? 0.74 : 0.41;
    const plaza = z === -4395;
    if (plaza) {
      // Split at the shop lintel so the doors actually sit behind the
      // brick face. Keep the upper windows registered to the original roof.
      const lintel = 4.12;
      const door = z + 1.5 * pitch;
      const setback = 1.8;
      add(x, (h + lintel) / 2, z, w, h - lintel, d, paint, 0, 7);
      add(
        x + setback / 2,
        lintel / 2 - 3,
        z,
        w - setback,
        lintel + 6,
        d,
        paint,
      );
      for (const side of [-1, 1]) {
        const edge = z + (side * d) / 2;
        const jamb = door + (side * (pitch - 0.87)) / 2;
        add(
          face + setback / 2,
          lintel / 2 - 3,
          (edge + jamb) / 2,
          setback,
          lintel + 6,
          Math.abs(edge - jamb),
          paint,
        );
      }
    } else {
      add(x, h * 0.5 - 3, z, w, h + 6, d, paint, 0, historic ? 7 : 1);
    }
    // The southern parcel straddles the coarse tideline. Carry the
    // sidewalk to the curb on a plinth that extends below low water.
    if (plaza) {
      const curb = 21617.5;
      add(
        (curb + face - 4) / 2,
        -2.52,
        z + 8,
        face - curb - 4,
        5.04,
        28,
        0x87837a,
      );
      add(face - 2, -2.52, z, 4, 5.04, d, 0x87837a);
    }
    add(x, h + 0.15, z, w + 0.21, 0.31, d + 0.21, 0x555555);
    serviceRoof(add, x, z, w, d, h + 0.3, 0);
    for (const sign of [-1, 1]) {
      add(x + (sign * (w - 0.45)) / 2, h + 0.53, z, 0.46, 1.06, d, paint);
      add(
        x,
        h + 0.53,
        z + (sign * (d - 0.45)) / 2,
        w - 0.46,
        1.06,
        0.46,
        paint,
      );
      add(x + (sign * (w - 0.45)) / 2, h + 1.13, z, 0.72, 0.19, d + 0.22, trim);
      add(x, h + 1.13, z + (sign * (d - 0.45)) / 2, w - 0.67, 0.19, 0.72, trim);
    }
    add(face - 0.27, h - 0.3, z, 1.25, cornice, d + 0.65, trim);
    add(face - 0.18, h - 0.9, z, 0.84, 0.29, d + 0.36, paint);
    // Iron platforms across the southern warehouse bays, with an
    // open rail and a narrow ladder between landings.
    if (z === -4419) {
      const center = z + pitch;
      const iron = 0x352f2b;
      for (const y of [6.72, 10.33, 13.94]) {
        add(face - 1.03, y, center, 2.12, 0.19, 10.4, iron);
        for (const dy of [0.5, 1.09])
          add(face - 2.02, y + dy, center, 0.085, 0.081, 10.36, iron);
        for (let k = -6; k <= 6; k++)
          add(
            face - 2.02,
            y + 0.55,
            center + k * 0.855,
            0.084,
            1.12,
            0.08,
            iron,
          );
        add(face - 1.06, y + 1.09, center + 5.13, 1.99, 0.08, 0.08, iron);
      }
      for (const end of [-1, 1])
        add(
          face - 1.24 + end * 0.34,
          10.34,
          center - 5.23,
          0.08,
          7.37,
          0.08,
          iron,
        );
      for (let i = 0; i < 23; i++)
        add(
          face - 1.24,
          6.96 + i * 0.31,
          center - 5.23,
          0.73,
          0.06,
          0.06,
          iron,
        );
    }
    if (z === -4457) {
      for (let k = -15; k <= 15; k++)
        add(face - 0.54, h - 1.01, z + 1.26 * k, 0.7, 0.74, 0.52, trim);
      add(face - 0.27, 6.56, z, 1.16, 0.4, d + 0.2, trim);
    }
    const top = historic ? 4.4 : 5.49;
    // Piers stand proud of the windows. Alternate transom height,
    // recessed glazing, door surrounds and individual fabric awnings.
    for (let i = 0; i <= bays; i++) {
      const edge = z + (i - bays / 2) * pitch;
      const width = historic ? 0.87 : 0.51;
      add(face - 0.22, h * 0.48, edge, 0.78, h * 0.96, width, paint);
      add(face - 0.28, top, edge, 1.05, 0.46, width + 0.28, trim);
      if (i === bays) break;
      const mid = edge + pitch / 2;
      const entrance = (i + bays) % 3 === 1;
      const span = pitch - width;
      if (plaza && i === 4) {
        // Recessed double leaves behind splayed display returns.
        const bronze = 0x443f37;
        add(face + 1.71, 1.97, mid, 0.18, 4.26, span, 0x272625);
        add(face + 0.8, 3.93, mid, 1.7, 0.38, span - 0.05, 0x332d28);
        add(face - 0.32, 4.29, mid, 0.74, 0.4, pitch, trim);
        add(face - 0.63, 3.89, mid, 2.35, 0.35, span + 0.4, awning);
        add(face - 1.72, 3.69, mid, 0.19, 0.23, span + 0.42, 0x273830);
        add(face - 0.36, 3.47, mid, 1.21, 0.24, span, 0x272923);
        add(face - 0.22, -0.1, mid, 4.04, 0.42, span, 0x8c8373);
        for (const side of [-1, 1]) {
          add(face - 0.35, 1.82, mid + side * 2.86, 1.54, 3.54, 0.58, trim);
          add(face - 0.35, 0.39, mid + side * 2.86, 1.72, 0.61, 0.72, 0x776a59);
          add(
            face + 0.65,
            1.77,
            mid + side * 1.85,
            0.14,
            3.34,
            2.41,
            0x425052,
            side * 0.7,
            6,
          );
          add(face + 1.49, 1.56, mid + side * 0.52, 0.13, 2.9, 1, bronze);
          add(
            face + 1.405,
            1.7,
            mid + side * 0.52,
            0.07,
            2.31,
            0.83,
            0x364c53,
            0,
            6,
          );
          add(face + 1.32, 1.31, mid + side * 0.19, 0.11, 0.7, 0.07, 0xb89a6a);
        }
        add(face + 1.48, 3.38, mid, 0.14, 0.74, 2.23, 0x536466, 0, 6);
        continue;
      }
      add(
        face - 0.09,
        top * 0.5,
        mid,
        0.25,
        top,
        span + 0.02,
        entrance ? 0x27373c : 0x48606b,
        0,
        2,
      );
      add(face - 0.32, top - 0.1, mid, 0.74, 0.37, pitch, trim);
      add(face - 0.29, top - 0.96, mid, 0.38, 0.17, span, 0x343633);
      if (entrance) {
        add(face - 1.05, -0.09, mid, 2.15, 0.48, span, 0x88867d);
        add(face - 0.26, 1.56, mid, 0.35, 3.12, 1.72, 0x20282a);
        add(face - 0.53, 1.65, mid, 0.28, 2.44, 1.26, 0x43555a, 0, 2);
        add(face - 1.13, top - 0.48, mid, 2.45, 0.32, span + 0.31, awning);
        add(face - 2.29, top - 0.71, mid, 0.22, 0.45, span + 0.34, awning);
      } else if (historic) {
        add(face - 0.56, top - 0.42, mid, 1.06, 0.6, span - 0.11, awning);
        add(face - 0.34, 0.46, mid, 0.71, 0.92, span, paint);
      }
    }
  }
}
