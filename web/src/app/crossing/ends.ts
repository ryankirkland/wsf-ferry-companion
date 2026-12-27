import { shipyard, surface } from "./shipyard";
type Yard = ReturnType<typeof shipyard>;
const white = 0xf7f5ed,
  green = 0x006141,
  yellow = 0xd59b30;

// Carry the salon out under each wheelhouse. The four angled panes on
// each return have their own plane of reflection and continuous reveals.
export function observationBay({ loft, plate, quad }: Yard, end: number) {
  function bay(y: number, h: number, over: number, paint: number) {
    const near: [number, number, number, number] = [
      27.49 * end,
      9.9 + over,
      y,
      y + h,
    ];
    const far: [number, number, number, number] = [
      (31.3 + over) * end,
      4.32 + over,
      y,
      y + h,
    ];
    loft(end > 0 ? [near, far] : [far, near], paint);
  }
  bay(9.2, 2.81, 0, white);
  bay(11.99, 0.24, 0.28, white);
  bay(12.23, 0.12, 0.28, green);
  for (let i = -2; i <= 2; i++)
    plate(
      i * 1.73,
      10.81,
      31.32 * end,
      1.54,
      1.37,
      0.07,
      0x294551,
      surface.glass,
    );
  for (const side of [-1, 1]) {
    const point = (t: number, y: number): [number, number, number] => [
      side * (4.34 + 5.58 * t),
      y,
      end * (31.33 - 3.81 * t),
    ];
    for (let i = 0; i < 4; i++) {
      const a = (i + 0.05) / 4,
        b = (i + 0.95) / 4;
      const left = side === end ? a : b,
        right = a + b - left;
      quad(
        point(left, 10.125),
        point(right, 10.125),
        point(right, 11.495),
        point(left, 11.495),
        0x294551,
        surface.glass,
      );
    }
    plate(side * 3.81, 11.86, end * 32.3, 0.21, 0.32, 2.41, white);
  }
}

// One outboard lane rises to the mezzanine at each end. Leave the
// opposite side open for the watch station and main deck traffic.
export function mezzanine({ loft, rod, plate }: Yard, end: number) {
  // Haunched header steps down over the inner edge of the ramp.
  plate(end * 7.96, 7.55, end * 33.63, 6.48, 0.63, 0.77, white);
  rod(
    [end * 4.78, 7.37, end * 33.86],
    [end * 1.42, 7.94, end * 33.86],
    0.15,
    white,
  );
  plate(end * 7.96, 7.26, end * 34.02, 6.48, 0.12, 0.15, 0x848a84);
  const x = end * 8.03;
  const top: [number, number, number, number] = [31 * end, 1.47, 5.22, 5.475];
  const foot: [number, number, number, number] = [43 * end, 1.47, 2.77, 2.93];
  loft(end > 0 ? [top, foot] : [foot, top], 0x535956, 0, x);
  for (const side of [-1, 1]) {
    const edge = (t: number, h: number): [number, number, number] => [
      x + side * 1.4,
      5.475 - 2.545 * t + h,
      (31 + 12 * t) * end,
    ];
    for (const h of [0.065, 0.55, 1.02])
      rod(edge(0, h), edge(1, h), h < 0.1 ? 0.092 : 0.039, yellow);
    for (let i = 0; i <= 9; i++)
      rod(edge(i / 9, 0), edge(i / 9, 1.02), 0.041, yellow);
    for (const t of [0.25, 0.52, 0.79]) {
      const h = edge(t, 0)[1] - 3.1;
      plate(
        x + side * 1.32,
        2.92 + h / 2,
        (31 + 12 * t) * end,
        0.16,
        h,
        0.24,
        white,
      );
    }
  }
}
