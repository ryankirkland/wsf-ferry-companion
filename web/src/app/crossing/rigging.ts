import type { shipyard } from "./shipyard";
type Point = [number, number, number];

// The raked trunk is white at deck level and dark above the scanner.
// Heights and fitting sizes are estimated from Kitsap photographs.
export function rigging(
  { rod, plate, skin }: ReturnType<typeof shipyard>,
  end: number,
) {
  const iron = 0x273033,
    metal = 0x858985,
    ivory = 0xe2e3d9;
  const station = (y: number) => end * (24 + ((y - 12.45) * 1.45) / 10.55);
  const at = (x: number, y: number, dz = 0): Point => [
    x,
    y,
    station(y) + end * dz,
  ];
  rod(at(0, 12.45), at(0, 17.78), 0.216, ivory, 12);
  skin(
    [
      [17.76, 0.223],
      [18.18, 0.215],
      [20.07, 0.168],
      [20.15, 0.125],
      [22.96, 0.081],
    ].map(([y, r]) =>
      Array.from({ length: 12 }, (_, i) =>
        at(
          r! * Math.cos((i * Math.PI) / 6),
          y!,
          -r! * Math.sin((i * Math.PI) / 6) * end,
        ),
      ),
    ),
    iron,
    0,
  );
  // Open scanner bar on a pedestal, with a fixed support below it.
  const z = station(17.98);
  plate(0, 17.76, z, 1.33, 0.11, 0.87, metal);
  rod([0, 17.81, z + 0.34 * end], [0, 18.17, z + 0.34 * end], 0.21, ivory, 10);
  plate(0, 18.22, z + 0.41 * end, 2.83, 0.14, 0.26, ivory);
  for (const side of [-1, 1]) {
    rod([side * 3, 16.7, 30 * end], [side * 3, 19, 30 * end], 0.035, ivory);
    rod([side * 3, 12.47, 24 * end], at(0, 20), 0.031, metal, 4);
    const tip = at(side * 1.28, 20.44);
    rod(at(0, 20.1), tip, 0.085, iron, 8);
    rod(at(0, 19.81), tip, 0.043, iron);
    rod(tip, [side * 1.94, 16.73, 27.18 * end], 0.032, metal, 4);
    rod(at(0, 21.65), at(0.62 * side, 21.65), 0.044, iron);
    rod(at(0.62 * side, 21.65), at(0.62 * side, 21.99), 0.032, iron);
    rod(at(0, 22.96), at(0.44 * side, 22.96), 0.038, metal);
    rod(at(0.44 * side, 22.96), at(0.44 * side, 23.07), 0.061, ivory);
  }
  for (let i = 0; i < 14; i++) {
    const y = 18.51 + i * 0.293;
    rod(at(0, y), at(i % 2 ? 0.34 : -0.34, y), 0.018, iron, 4);
  }
  for (const y of [18.6, 20.14, 21.65, 22.66]) {
    const r = y < 20.18 ? 0.231 : 0.151;
    rod(at(0, y - 0.06), at(0, y + 0.06), r, iron, 10);
    rod(at(0, y), at(0, y, 0.297), 0.068, iron);
    rod(at(0, y, 0.297), at(0, y + 0.118, 0.297), 0.088, metal);
  }
  rod([0, 16.74, 30 * end], at(0, 20, -0.03), 0.022, metal, 4);
  // Paired fittings on the centerline below the nameboard.
  const front = (x: number, y: number, z: number): Point => [
    x,
    y,
    end * (30 + z),
  ];
  for (const y of [12.78, 13.25]) {
    plate(0, y, end * 32.58, 0.28, 0.265, 0.085, metal);
    rod(front(0, y, 2.61), front(0, y - 0.04, 2.94), 0.083, iron, 8);
    rod(front(0, y - 0.04, 2.92), front(0, y - 0.06, 3.04), 0.133, metal, 10);
    rod(front(0, y - 0.06, 3.035), front(0, y - 0.064, 3.055), 0.103, iron, 10);
  }
  // A diagonal support ends below the board. The thin flexible
  // lead has a little slack between clips along the bulkhead.
  rod(front(-0.66, 12.25, 2.6), front(0.11, 14.12, 3.06), 0.037, ivory, 8);
  rod(front(1.03, 14.11, 2.92), front(1.01, 13.14, 2.74), 0.027, metal);
  rod(front(1.01, 13.14, 2.74), front(0.92, 12.35, 2.56), 0.027, metal);
  for (const side of [-1, 1]) {
    const edge = side * 4.31;
    rod(front(edge, 14.74, -3.12), front(edge, 14.74, 3.12), 0.04, ivory);
    for (let i = -2; i <= 2; i++)
      rod(
        front(edge, 14.31, i * 1.56),
        front(edge, 14.75, i * 1.56),
        0.033,
        ivory,
      );
    rod(front(edge, 14.74, 3.12), front(side * 1.7, 14.74, 3.12), 0.039, ivory);
    rod(
      front(side * 1.7, 14.74, 3.12),
      front(side * 1.7, 14.31, 3.12),
      0.036,
      ivory,
    );
  }
}
