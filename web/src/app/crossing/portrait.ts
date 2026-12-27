import type { shipyard } from "./shipyard";

type Point = (x: number, y: number, z: number) => [number, number, number];
type Yard = ReturnType<typeof shipyard>;

// Small details only on the figures close to the deck cameras. Keep
// the eyelids in shadow rather than drawing bright points at distance.
export function portrait(
  at: Point,
  rod: Yard["rod"],
  quad: Yard["quad"],
  scale: number,
  skin: number,
  hair: number,
  cap?: number,
) {
  const shadow = ((skin & 0xfefefe) >>> 1) + ((skin & 0xfcfcfc) >>> 2);
  for (const side of [-1, 1]) {
    const p = (x: number, y: number, z: number) => at(side * x, y, z);
    rod(p(0.013, 1.644, 0.219), p(0.057, 1.641, 0.195), 0.006 * scale, hair, 5);
    rod(
      p(0.019, 1.626, 0.216),
      p(0.049, 1.625, 0.201),
      0.004 * scale,
      0x422e25,
      5,
    );
    rod(
      p(0.016, 1.606, 0.217),
      p(0.024, 1.599, 0.206),
      0.009 * scale,
      shadow,
      5,
    );
    rod(p(0, 1.575, 0.208), p(0.026, 1.574, 0.2), 0.004 * scale, shadow, 5);
    // Sideburns and the ear shadow beneath the cap.
    rod(p(0.091, 1.647, 0.139), p(0.093, 1.609, 0.126), 0.009 * scale, hair, 6);
    rod(p(0.1, 1.625, 0.088), p(0.098, 1.602, 0.094), 0.009 * scale, shadow, 5);
  }
  if (cap === undefined) return;
  // Curved bill, thin at the edge, with a dark underside.
  const rim = (i: number, front: boolean, drop: number) => {
    const u = i / 5;
    return at(
      0.104 * u,
      1.697 - 0.027 * u * u - drop - (front ? 0.012 : 0),
      (front ? 0.287 : 0.181) - (front ? 0.084 : 0.063) * u * u,
    );
  };
  for (let i = -5; i < 5; i++) {
    const panel = (
      a: boolean,
      b: boolean,
      h: number,
      k: number,
      paint: number,
    ) =>
      quad(
        rim(i, a, h),
        rim(i + 1, a, h),
        rim(i + 1, b, k),
        rim(i, b, k),
        paint,
      );
    panel(true, false, 0, 0, cap);
    panel(false, true, 0.008, 0.008, 0x111923);
    panel(true, true, 0.008, 0, 0x354252);
  }
  rod(at(0, 1.78, 0.086), at(0, 1.792, 0.086), 0.015 * scale, cap);
}
