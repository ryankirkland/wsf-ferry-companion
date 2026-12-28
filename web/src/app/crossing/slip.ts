import type { boxes } from "./boxes";
import { guides } from "./guides";
import { transferTower } from "./transferTower";

type Add = ReturnType<typeof boxes>["add"];
const zinc = 0xb6bcb6,
  steel = 0x3e5659,
  ochre = 0xe5ac45;
// Align prefabricated spans to their own centreline, including the
// vertical rotations of the sheaves, braces and pitched roofs.
export function frame(add: Add, x: number, z: number, a: number): Add {
  const c = Math.cos(a),
    s = Math.sin(a);
  return (u, y, v, w, h, d, color, r = 0, style = 0, roof = 0) => {
    const tilt = style === -1 || style === -3;
    add(
      x + c * u - s * v,
      y,
      z + s * u + c * v,
      w,
      h,
      d,
      color,
      tilt ? a : a + r,
      tilt ? (style === -1 ? -5 : -6) : style,
      tilt ? r : roof,
    );
  };
}

export function slip(
  add: Add,
  x: number,
  z: number,
  number: number,
  angle = 0.196,
  dual = true,
  setback = 0,
) {
  const span = frame(add, x, z, angle);
  // The tower assembly faces west at Colman Dock. Rotate about its lip.
  const tower = frame(add, x, z, angle + Math.PI);
  transferTower(
    (u, y, v, ...parts) => tower(u - 21457, y, v, ...parts),
    0,
    number,
    false,
  );
  const length = 40 - setback;
  const mid = -40 + length / 2;
  span(mid, 2.9, 0, length, 1.24, 14.8, steel);
  span(mid, 3.54, 0, length - 0.04, 0.09, 13.9, 0x686867);
  if (!setback) span(-19, 3.6, 0, 37, 0.034, 0.17, zinc);
  for (const side of [-1, 1]) {
    span(mid, 3.8, side * 7, length, 0.48, 0.42, ochre);
    span(mid, 4.55, side * 7, length, 0.105, 0.13, zinc);
    for (let j = 1 + setback; j < 40; j += 2)
      span(-j, 4.24, side * 7, 0.1, 0.65, 0.1, steel);
    for (let j = 2 + setback; j < 37; j += 6)
      span(-j, 2, side * 6.8, 1.23, 1.57, 0.31, steel);
    for (const u of [7, 20, 33])
      if (u > setback) span(-u, 3.62, side * 3.4, 2.3, 0.04, 0.12, zinc);
  }
  guides(span, number, dual);
}
