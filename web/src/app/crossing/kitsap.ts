import { fleet, standard } from "./fleet";
import { launchBay, classDetails } from "./classDetails";
import { promenade, uptake, raiseBridge, bridgeWalk } from "./upperWorks";
import { galleryLevels, galleryShell } from "./gallery";
import { rigging } from "./rigging";
import { riders } from "./riders";
import {
  deckEdge,
  deckCasing,
  deckWings,
  observationBay,
  mezzanine,
  endHardware,
} from "./ends";
import { bridge, fittings, lifeRing } from "./fittings";
import { apronQueue, galleryVehicle } from "./vehicle";
import { shipyard, surface as m } from "./shipyard";
const white = 0xf7f5ed,
  green = 0x006141,
  dark = 0x192427,
  black = 0x11191c,
  glass = 0x294551,
  rail = 0xdde3df,
  orange = 0xe05923;
type Yard = ReturnType<typeof shipyard>;
function pilothouse(yard: Yard, end: number) {
  const { plate, rod, quad } = yard;
  const z = 30 * end;
  // The base steps back from the sloping glass. Keep the nameboard
  // on the projecting bridge fascia, above the observation salon.
  const base = z - end * 0.22;
  plate(0, 13.15, base, 8, 1.9, 5.56, white, 0, 7.5, 5.56);
  // The bridge projects beyond the salon. Give its deck an exposed
  // underside and perimeter coaming above the forward windows.
  plate(0, 12.105, base, 8.35, 0.19, 5.83, 0x959e99);
  plate(0, 12.204, base, 8.43, 0.14, 5.91, green);
  for (const side of [-1, 1]) {
    rod(
      [side * 3.94, 12.21, z + end * 2.57],
      [side * 3.72, 14.1, z + end * 2.57],
      0.058,
      rail,
      10,
    );
    plate(side * 4.08, 12.11, z + end * 1.3, 0.14, 0.15, 2.72, rail);
  }
  plate(0, 14.21, z, 8.68, 0.24, 6.32, white);
  plate(0, 14.64, z, 8.1, 0.73, 5.7, white);
  plate(0, 15.66, z, 8.1, 1.34, 5.7, glass, m.glass, 9.1, 6.48);
  for (const side of [-1, 1]) {
    for (let i = -3.5; i <= 3.5; i++)
      rod(
        [(i * 8.1) / 7, 14.99, z + side * 2.87],
        [(i * 9.1) / 7, 16.34, z + side * 3.26],
        0.078,
        white,
      );
    for (let i = -1.5; i <= 1.5; i++)
      rod(
        [side * 4.06, 14.99, z + i * 1.14],
        [side * 4.57, 16.34, z + i * 1.296],
        0.056,
        white,
      );
    // Clear the launch roof below the outboard pilothouse wall.
    const ringZ = side === end ? end * 31.9 : z;
    const ringY = side === end ? 13.47 : 13.22;
    for (const dz of [-0.41, 0.41])
      rod(
        [side * 3.76, ringY, ringZ + dz],
        [side * 4.17, ringY, ringZ + dz],
        0.052,
        rail,
      );
    for (let j = 0; j < 12; j++) {
      const t = (j * Math.PI) / 6;
      rod(
        [side * 4.17, ringY + 0.45 * Math.sin(t), ringZ + 0.45 * Math.cos(t)],
        [
          side * 4.17,
          ringY + 0.45 * Math.sin(t + 0.524),
          ringZ + 0.45 * Math.cos(t + 0.524),
        ],
        0.087,
        j % 3 ? orange : white,
      );
    }
    rod(
      [side * 4.2, 14.17, z + end * 2.6],
      [side * 4.2, 9.24, z + end * 3.48],
      0.092,
      rail,
      14,
    );
    const foot = z + end * 3.48;
    plate(side * 4.2, 9.23, foot, 0.46, 0.057, 0.37, 0x808b89);
    rod(
      [side * 4.2, 9.24, foot],
      [side * 4.2, 9.37, foot - 0.022 * end],
      0.148,
      rail,
      14,
    );
    for (const i of [-1, 1])
      for (const j of [-1, 1]) {
        const x = side * 4.2 + 0.184 * i,
          z = foot + 0.139 * j;
        rod([x, 9.257, z], [x, 9.269, z], 0.035, dark, 12);
        rod([x, 9.267, z], [x, 9.294, z], 0.024, 0x929895);
        rod([x, 9.293, z], [x, 9.305, z], 0.012, 0x5b6362);
      }
  }
  plate(0, 16.425, z, 10.44, 0.21, 7.8, green, 0, 9.86, 7.41);
  plate(0, 16.64, z, 9.86, 0.23, 7.4, 0x235150);
  plate(0, 14.31, z + end * 3.19, 2.83, 0.55, 0.1, 0x543f27);
  plate(0, 14.31, z + end * 3.25, 2.74, 0.47, 0.046, 0x8a4c28, m.name);
  for (const side of [-1, 1]) {
    rod(
      [side * 1.22, 14.05, z + end * 2.53],
      [side * 1.22, 14.05, z + end * 3.18],
      0.055,
      rail,
    );
    for (const h of [14.12, 14.5])
      rod(
        [side * 1.31, h, z + end * 3.25],
        [side * 1.31, h, z + end * 3.29],
        0.022,
        rail,
      );
  }
  const mast = 24 * end;
  rigging(yard, end);
  if (end < 0) {
    for (let i = 0; i < 16; i++) {
      const a = mast - 1.21 - i * 0.163,
        b = a - 0.163;
      quad(
        [0, 21.14, a],
        [0, 21.14, b],
        [0, 19.81, b],
        [0, 19.81, a],
        white,
        m.flag,
      );
    }
  }
}
export function kitsap(people: number[] = []) {
  return buildFerry(people, standard);
}
export function buildFerry(people: number[], profile = standard) {
  const yard = shipyard(people),
    { plate, rod, loft, vertices } = yard;
  // Keep car wheelbases in metres while distributing rows along a longer deck.
  function placeVehicle(draw: () => void) {
    const start = vertices.length;
    draw();
    if (profile.longitudinal <= 1) return;
    let min = Infinity,
      max = -Infinity;
    for (let i = start + 2; i < vertices.length; i += 10) {
      min = Math.min(min, vertices[i]!);
      max = Math.max(max, vertices[i]!);
    }
    const center = (min + max) / 2;
    for (let i = start + 2; i < vertices.length; i += 10)
      vertices[i] = center + (vertices[i]! - center) / profile.longitudinal;
  }
  const stations = [
    [-50, 7.2],
    [-47, 9.11],
    [-42, 10.86],
    [-36, 11.64],
    [-30, 11.98],
    [30, 11.98],
    [36, 11.64],
    [42, 10.86],
    [47, 9.11],
    [50, 7.2],
  ] as const;
  loft(
    stations.map(([z, w]) => [z * 0.957, w * 0.974, -1.3, 1.97]),
    dark,
    0.84,
  );
  loft(
    stations.map(([z, w]) => [z, w + 0.04, 1.97, 2.77]),
    green,
  );
  loft(
    stations.map(([z, w]) => [z, w, 2.77, 2.92]),
    0x707575,
    0,
    0,
    m.apron,
  );
  loft(
    stations.map(([z, w]) => [z, w + 0.113, 1.68, 1.99]),
    0x303537,
    0.095,
  );
  for (const sign of [-1, 1]) {
    plate(0, 2.74, sign * 50, 14.5, 0.22, 0.42, 0x84775d);
    for (let j = -4; j <= 4; j++)
      plate(j * 1.48, 1.72, sign * 48.6, 0.21, 0.46, 2.5, 0x30393a);
    launchBay(yard, profile, sign);
  }
  plate(0, 5.36, 0, 4.6, 4.93, 56, 0x657175);
  for (const end of [-1, 1]) {
    deckCasing(yard, end);
    for (let j = -4; j <= 4; j++) {
      plate(j * 2.29, 7.62, end * 30, 0.14, 0.41, 7.93, 0x878d87);
      if (j % 2) {
        plate(j * 2.29, 7.4, end * 32, 0.23, 0.09, 2.37, 0x737a78);
        plate(j * 2.29, 7.34, end * 32, 0.18, 0.069, 2.24, 0xfff1d3, m.fixture);
      }
    }
    for (const side of [-1, 1]) {
      // The low davit recess replaces the inboard posts and guard rail.
      const first =
        side === end && profile.launch
          ? Math.max(30, profile.launch + 2.79 / profile.longitudinal + 0.22)
          : 30;
      const posts = Math.max(1, Math.round((35.34 - first) / 1.78));
      for (let j = 0; j <= posts; j++) {
        const z = end * (first + (j * (35.34 - first)) / posts);
        plate(side * 10.93, 5.26, z, 0.23, 4.76, 0.15, rail);
        plate(side * 10.84, 3.36, z, 0.19, 0.88, 0.21, 0xdd9e32);
      }
      rod(
        [side * 10.71, 4.14, end * first],
        [side * 10.71, 4.14, end * 35.34],
        0.058,
        green,
      );
      if (side === end) continue;
      plate(side * 7.38, 6.62, end * 31.12, 1.95, 2.21, 0.16, 0x77827e);
      plate(side * 7.38, 6.74, end * 31.24, 1.34, 0.85, 0.09, glass, m.glass);
    }
  }
  for (const side of [-1, 1]) {
    plate(side * 8.81, 5.34, 0, 5.03, 0.27, 62, 0x4c5453);
    plate(side * 6.16, 6.59, 0, 0.22, 2.54, 61, 0x364248);
    for (const level of galleryLevels) {
      if ((level > 4 && profile.upper < 0) || (level < 4 && profile.lower < 0))
        continue;
      const count = Math.round(5 * profile.longitudinal);
      for (let i = -count; i <= count; i++) {
        const seed =
          i +
          Math.max(6, count + 1) +
          (level > 4 ? 13 : 0) +
          (side > 0 ? 23 : 0);
        const at = (i * 5.39 * 5) / count + (level > 4 ? 0.65 : 0);
        if (
          level < 4 &&
          profile.launch &&
          Math.abs(at - side * profile.launch) < 5.92
        )
          continue;
        placeVehicle(() => galleryVehicle(yard, side, level, at, seed));
      }
    }
    for (let j = -6; j <= 6; j++)
      plate(side * 8.82, 5.11, 4.66 * j, 5, 0.19, 0.21, rail);
    for (let j = -4; j <= 4; j++)
      plate(side * 11.85, 2.46, j * 7.16, 0.16, 0.28, 1.24, dark);
  }
  plate(0, 8.37, 0, 22.9, 1.12, 68, white);
  plate(0, 9.02, 0, 22.85, 0.21, 68, white);
  for (const side of [-1, 1])
    plate(side * 11.431, 9.02, 0, 0.041, 0.167, 67.89, green);
  plate(0, 9.16, 0, 22.4, 0.09, 67.8, 0x717a7b, m.deck);
  plate(0, 10.64, 0, 19.8, 2.88, 55, white);
  plate(0, 12.13, 0, 21.2, 0.28, 58, white);
  plate(0, 12.32, 0, 21.19, 0.13, 58, green);
  plate(0, 12.42, 0, 20.9, 0.11, 57.8, 0x989e99, m.roof);
  const roof = promenade(yard, profile);
  if (profile === standard || profile === fleet.issaquah) {
    // Central casing, three exhaust outlets and equipment lockers.
    plate(0, 12.84, 0, 10, 0.8, 9.4, green);
    plate(0, 14.56, 0, 10, 2.7, 9.4, white, m.funnel, 8, 6.89);
    plate(0, 16.16, 0, 8, 0.54, 7, black, 0, 7.71, 6.63);
    // Raised collars with blackened rims and a service platform
    // between the end uptakes.
    for (const z of [-2.49, 0, 2.49]) {
      rod([0, 16.25, z], [0, 16.52, z], 0.854, 0x353939, 20);
      for (const y of [16.55, 17.39])
        rod([0, y, z], [0, y + 0.064, z], 0.754, 0x434644, 20);
      rod([0, 16.51, z], [0, 17.59, z], 0.72, 0x282d30, 20);
      rod([0, 17.58, z], [0, 17.69, z], 0.758, 0x414744, 20);
      rod([0, 17.69, z], [0, 17.701, z], 0.646, 0x06090a, 20);
    }
    for (const sign of [-1, 1]) {
      for (let j = 0; j < 6; j++) {
        plate(
          sign * (4.916 - 0.135 * j),
          13.61 + 0.222 * j,
          -1.95,
          0.101,
          0.109,
          1.77,
          0x2d383a,
        );
      }
    }
  } else uptake(yard, profile, roof ?? 12.47);
  for (const side of [-1, 1]) {
    for (const station of [-26.9, -11.6, 11.6, 26.9]) {
      plate(side * 12.034, 2.405, station, 0.055, 0.683, 1.93, 0xe6e5de);
      for (const j of [-1, 1])
        plate(
          side * 12.073,
          2.42,
          station + j * 0.83,
          0.064,
          0.097,
          0.108,
          0x626863,
        );
    }
  }
  for (let i = -3; i <= 3; i++)
    // Terminate before either watchkeeper's planted boot and shadow.
    plate(i * 2.64, 2.939, 0, 0.085, 0.03, 92, 0xc7b782);
  for (const side of [-1, 1]) {
    // Continuous white gallery with two rows of vehicle openings.
    galleryShell(yard, side, profile);
    observationBay(yard, side);
    mezzanine(yard, side);
    endHardware(yard, side);
    for (const end of [-1, 1]) {
      // Follow the narrowing sheer instead of cantilevering beyond it.
      const edge = (t: number, y: number): [number, number, number] => [
        side * (11.79 - (y > 7 ? 0.88 : 1.98) * t),
        y,
        end * (35.98 + ((y > 7 ? profile.cap : profile.toe) - 35.98) * t),
      ];
      for (const offset of [0, -0.44]) {
        const corner = (t: number, y: number): [number, number, number] => {
          const p = edge(t, y);
          p[0] += side * offset;
          return p;
        };
        const a = side * end * (offset === 0 ? 1 : -1) > 0 ? 1 : 0;
        yard.quad(
          corner(a, 2.92),
          corner(1 - a, 2.92),
          corner(1 - a, 7.98),
          corner(a, 7.98),
          white,
        );
      }
      for (const y of [2.92, 7.98]) {
        const start = y > 7 === (side === end) ? 1 : 0;
        const a = edge(start, y),
          b = edge(1 - start, y);
        yard.quad(
          a,
          b,
          [b[0] - 0.44 * side, y, b[2]],
          [a[0] - 0.44 * side, y, a[2]],
          white,
        );
      }
      const toe = edge(1, 2.92),
        cap = edge(1, 7.98);
      const [bottom, top] = side === end ? [toe, cap] : [cap, toe];
      yard.quad(
        bottom,
        top,
        [top[0] - 0.44 * side, top[1], top[2]],
        [bottom[0] - 0.44 * side, bottom[1], bottom[2]],
        white,
      );
      rod(edge(0, 8), edge(1, 8), 0.072, white);
      rod(toe, cap, 0.085, white);
      // Folded stiffeners follow the raked gallery return. Stop them
      // short of the main deck and fit a flange on the inboard edge.
      for (const t of [0.12, 0.31, 0.5, 0.69, 0.88]) {
        const web = (
          f: number,
          inset: number,
          dz: number,
        ): [number, number, number] => {
          const a = edge(t, 2.92),
            b = edge(t, 7.98);
          return [
            a[0] + (b[0] - a[0]) * f - side * inset,
            2.92 + 5.06 * f,
            a[2] + (b[2] - a[2]) * f + end * dz,
          ];
        };
        yard.quad(
          web(0.015, 0.4, 0),
          web(0.985, 0.4, 0),
          web(0.985, 0.69, 0),
          web(0.015, 0.69, 0),
          0xb6bcb6,
        );
        yard.quad(
          web(0.015, 0.69, -0.088),
          web(0.985, 0.69, -0.088),
          web(0.985, 0.69, 0.088),
          web(0.015, 0.69, 0.088),
          white,
        );
        rod(web(0.25, 0.7, -0.08), web(0.25, 0.7, 0.08), 0.044, 0x6f7776);
      }
      const post = (i: number, y: number): [number, number, number] => [
        side * (11.59 - 0.145 * i),
        y,
        end * (36 + (i * (profile.cap - 36.06)) / 6),
      ];
      for (let i = 0; i <= 6; i++) rod(post(i, 8), post(i, 8.95), 0.04, rail);
      for (const y of [8.48, 8.95]) rod(post(0, y), post(6, y), 0.045, rail);
    }
    for (const end of [-1, 1]) {
      // Short scuppers at the ends of the vehicle deck.
      for (const station of [31.2, 34.6]) {
        const x = side * 11.84;
        plate(
          x,
          3.08,
          end * station,
          0.087,
          0.194,
          0.55,
          0x465253,
          0,
          0.088,
          0.48,
        );
        plate(x, 2.985, end * station, 0.136, 0.061, 0.62, rail);
      }
    }
    plate(side * 11.46, 8.36, 0, 0.12, 0.78, 62, white);
    plate(side * 11.76, 8.37, 0, 0.15, 0.83, 16, white, m.operator);
    plate(side * 11.84, 2.44, 0, 0.21, 0.2, 67, green);
    // Raked panes sit between projecting jambs with a continuous
    // rain lip. Keep the return clear of the launch at each end.
    const pitch = 53.07 / (2 * profile.panes + 1);
    for (let j = -profile.panes; j <= profile.panes; j++) {
      const center = j * pitch;
      const first = center + side * (pitch / 2 - 0.095),
        last = center - side * (pitch / 2 - 0.095);
      yard.quad(
        [side * 9.93, 10.125, first],
        [side * 9.93, 10.125, last],
        [side * 10.097, 11.495, last],
        [side * 10.097, 11.495, first],
        glass,
        m.glass,
      );
      plate(
        side * 9.992,
        10.81,
        center + pitch / 2,
        0.194,
        1.42,
        0.18,
        white,
        0,
        0.46,
        0.18,
      );
    }
    plate(
      side * 9.992,
      10.81,
      -26.535,
      0.194,
      1.42,
      0.18,
      white,
      0,
      0.46,
      0.18,
    );
    plate(side * 10.02, 11.548, 0, 0.29, 0.106, 53.26, white);
    plate(side * 9.967, 10.088, 0, 0.159, 0.084, 53.26, rail);
    for (let j = -17; j <= 17; j++) {
      if (Math.abs(j) === 16) {
        plate(
          side * 10.61,
          9.72,
          j * 1.86,
          0.085,
          1.04,
          0.085,
          rail,
          m.boardingGate,
        );
        continue;
      }
      rod(
        [side * 10.61, 9.2, j * 1.86],
        [side * 10.61, 10.24, j * 1.86],
        0.043,
        rail,
        4,
      );
    }
    for (const end of [-1, 1]) {
      const x = side * 10.61,
        z = end * 33.76;
      plate(x, 9.221, z, 0.19, 0.032, 0.19, 0x9fa8a6);
      rod([x, 9.229, z], [x, 10.24, z], 0.043, rail, 10);
    }
    // Sliding rail panels between the existing posts at stations 15 and 17.
    for (let j = 0; j < 4; j++) {
      const x = side * 10.61,
        y = 9.46 + j * 0.26,
        r = j === 3 ? 0.046 : 0.027,
        color = j === 3 ? green : rail;
      rod([x, y, -27.9], [x, y, 27.9], r, color, 10);
      for (const end of [-1, 1]) {
        plate(x, y, end * 29.76, 2 * r, 2 * r, 3.72, color, m.boardingGate);
        rod([x, y, end * 31.62], [x, y, end * 33.76], r, color, 8);
      }
    }
    for (let j = -12; j <= 12; j++)
      rod(
        [side * 10.2, 12.48, j * 2.3],
        [side * 10.2, 13.45, j * 2.3],
        0.039,
        rail,
        4,
      );
    rod([side * 10.2, 13.45, -28], [side * 10.2, 13.45, 28], 0.054, rail);
    for (let j = -3; j <= 3; j++)
      rod([j * 2, 1.89, side * 50], [j * 2, 2.82, side * 50], 0.21, black);
    deckWings(yard, side);
    for (let j = -5; j <= 5; j++) {
      const x = j * 1.73,
        z = side * (deckEdge(x) - 0.24);
      plate(x, 9.221, z, 0.194, 0.032, 0.192, 0x9fa8a6);
      rod([x, 9.234, z], [x, 9.281, z], 0.071, green, 12);
      for (const i of [-1, 1])
        for (const k of [-1, 1])
          rod(
            [x + 0.071 * i, 9.237, z + 0.067 * k],
            [x + 0.071 * i, 9.252, z + 0.067 * k],
            0.014,
            0x788683,
          );
      rod([x, 9.24, z], [x, 10.24, z], 0.037, green, 12);
      for (let k = 0; k < 4; k++) {
        const y = 9.46 + k * 0.26;
        rod(
          [x - 0.057, y, z],
          [x + 0.057, y, z],
          k === 3 ? 0.054 : 0.034,
          green,
          12,
        );
      }
    }
    for (let k = 0; k < 48; k++) {
      const a = -10.61 + (k * 21.22) / 48,
        b = a + 21.22 / 48;
      const net = (x: number, y: number): [number, number, number] => [
        x,
        y,
        side * (deckEdge(x) - 0.218),
      ];
      yard.quad(
        net(a, 9.25),
        net(b, 9.25),
        net(b, 9.98),
        net(a, 9.98),
        green,
        m.mesh,
      );
      for (let j = -1; j < 4; j++) {
        const y = j < 0 ? 9.25 : 9.46 + j * 0.26;
        const setback = j < 0 ? 0.036 : 0.24;
        rod(
          [a, y, side * (deckEdge(a) - setback)],
          [b, y, side * (deckEdge(b) - setback)],
          j < 0 ? 0.085 : j === 3 ? 0.046 : 0.027,
          green,
        );
      }
    }
    const center = 6.055;
    lifeRing(
      yard,
      side,
      center,
      deckEdge(center) - 0.24,
      (deckEdge(center + 0.1) - deckEdge(center - 0.1)) / 0.2,
    );
    for (let j = -4; j <= 4; j++)
      rod(
        [j * 1.7, 2.92, side * 48.9],
        [j * 1.7, 4.12, side * 48.9],
        0.065,
        0xc18736,
      );
    for (let j = 0; j < 3; j++)
      rod(
        [-6.9, 3.15 + j * 0.42, side * 48.9],
        [6.9, 3.15 + j * 0.42, side * 48.9],
        0.043,
        0xf1b74f,
      );
    for (const end of [-1, 1]) {
      if (profile !== fleet.super)
        plate(
          side * 5.9,
          13.16,
          end * 20,
          3.3,
          1.54,
          6.1,
          white,
          0,
          3.17,
          4.28,
        );
      for (let j = 0; j < 5; j++)
        rod(
          [side * 8.7, 13, end * (6.5 + j * 2.3)],
          [side * 8.7, 13, end * (8.5 + j * 2.3)],
          0.49,
          rail,
          10,
        );
      apronQueue(side, end, (draw) => placeVehicle(() => draw(yard)));
      if (profile !== fleet.super)
        for (let j = 0; j < 4; j++) {
          plate(
            side * 5.9,
            13.99,
            end * (18.7 + j * 0.89),
            2.61,
            0.15,
            0.51,
            0x657273,
          );
          plate(
            side * 5.9,
            14.1,
            end * (18.7 + j * 0.89),
            2.72,
            0.07,
            0.61,
            rail,
          );
        }
      for (let j = 0; j < 3; j++) {
        const t = (j * Math.PI) / 6;
        rod(
          [
            side * (9.78 + 1.25 * Math.sin(t)),
            6.64 + 1.25 * Math.cos(t),
            end * 34,
          ],
          [
            side * (9.78 + 1.25 * Math.sin(t + 0.524)),
            6.64 + 1.25 * Math.cos(t + 0.524),
            end * 34,
          ],
          0.143,
          rail,
        );
      }
    }
    const start = vertices.length;
    pilothouse(yard, side);
    bridge(yard, side);
    raiseBridge(vertices, start, profile.bridge);
    bridgeWalk(yard, profile, side);
    classDetails(yard, profile, side);
  }
  fittings(yard);
  riders(yard);
  return new Float32Array(vertices);
}
