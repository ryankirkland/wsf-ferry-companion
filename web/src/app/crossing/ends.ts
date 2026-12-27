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

// Unequal headroom across the vehicle opening, boxed girders, weather
// housings and the wiper assemblies outside the raked pilothouse panes.
export function endHardware({ plate, rod, quad }: Yard, end: number) {
  const light = 0xcbd0c9,
    rubber = 0x202726;
  for (const side of [-1, 1]) {
    const z = end * 34.06;
    const x = side * 8.37;
    plate(x, 8.39, z, 0.52, 0.34, 0.19, 0x5e6967);
    plate(x, 8.37, z + end * 0.105, 0.41, 0.22, 0.04, 0xeee0b0);
    rod([side * 9.6, 7.84, z], [side * 10.92, 6.2, z], 0.14, light);
    for (const h of [5.31, 5.48, 5.65]) {
      rod(
        [side * 11.05, h, end * 31],
        [side * 11.05, h, end * 35.7],
        0.052,
        light,
      );
    }
    for (const u of [37.2, 39.63]) {
      const at = side * (11.32 - (u - 36) * 0.19);
      plate(at, 3.19, u * end, 0.29, 0.41, 0.61, 0x536260);
      plate(at + side * 0.15, 3.2, u * end, 0.11, 0.24, 0.42, 0x273132);
    }
  }
  const face = (x: number, y: number): [number, number, number] => [
    end * x,
    y,
    end * 34.09,
  ];
  quad(
    face(1.2, 7.81),
    face(4.8, 7.24),
    face(4.8, 8.31),
    face(1.2, 8.31),
    white,
  );
  rod(face(1.2, 7.81), face(4.8, 7.24), 0.057, light);
  plate(end * 2.1, 8.37, end * 34.105, 1.05, 0.27, 0.067, 0xb9954a);
  for (let i = -3; i <= 3; i++) {
    const x = (i + 0.5) * 0.98;
    const wiper = (offset: number, y: number): [number, number, number] => [
      x + offset,
      y,
      end * (32.93 + (y - 14.99) * 0.29),
    ];
    rod(wiper(-0.17, 14.94), wiper(0.18, 15.56), 0.014, rubber);
    rod(wiper(0.1, 15.12), wiper(0.26, 16.08), 0.022, rubber);
  }
}
