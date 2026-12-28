import type { boxes } from "./boxes";
import { centerDolphin } from "./dolphin";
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
  span(-20, 2.9, 0, 40, 1.24, 14.8, steel);
  span(-20, 3.54, 0, 39.96, 0.09, 13.9, 0x686867);
  span(-19, 3.6, 0, 37, 0.034, 0.17, zinc);
  for (const side of [-1, 1]) {
    span(-20, 3.8, side * 7, 40, 0.48, 0.42, ochre);
    span(-20, 4.55, side * 7, 40, 0.105, 0.13, zinc);
    for (let j = 1; j < 40; j += 2)
      span(-j, 4.24, side * 7, 0.1, 0.65, 0.1, steel);
    for (let j = 2; j < 37; j += 6)
      span(-j, 2, side * 6.8, 1.23, 1.57, 0.31, steel);
    for (const u of [7, 20, 33])
      span(-u, 3.62, side * 3.4, 2.3, 0.04, 0.12, zinc);
  }
  // Three lines of guide structures serve the two slips.
  for (const side of number === 1 ? [-1, 1] : [1]) {
    for (const u of [18, 57, 105]) {
      const v = side * 20.5;
      centerDolphin(
        add,
        x + Math.cos(angle) * u - Math.sin(angle) * v,
        z + Math.sin(angle) * u + Math.cos(angle) * v,
        u === 57 ? 29 : 16,
        7,
        angle,
      );
    }
  }
}
