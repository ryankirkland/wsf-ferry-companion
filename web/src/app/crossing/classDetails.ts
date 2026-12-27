import { fleet, standard, type Profile } from "./fleet";
import { rescueLaunch } from "./fittings";
import { type shipyard, surface } from "./shipyard";

type Yard = ReturnType<typeof shipyard>;
const ivory = 0xf4f3eb,
  green = 0x06563e,
  metal = 0x94a29e,
  glass = 0x273e44;

export function launchBay(yard: Yard, p: Profile, side: number) {
  const { plate, vertices, rod } = yard;
  const start = vertices.length;
  rescueLaunch(yard, side);
  if (!p.launch) return;
  // Move the davits down with the launch. The same station drives the
  // opening in the shell, the shadow pass and the overhead light atlas.
  const z = side * p.launch;
  for (let i = start; i < vertices.length; i += 10) {
    vertices[i] = vertices[i]! + side * 1.54;
    vertices[i + 1] = 2.94 + (vertices[i + 1]! - 9.2) * 0.91;
    vertices[i + 2] = z + (vertices[i + 2]! - side * 30.53) / p.longitudinal;
  }
  const width = 5.58 / p.longitudinal;
  plate(side * 10.45, 4.06, z, 0.08, 2.33, width, 0x1a2426);
  plate(side * 11.11, 5.17, z, 1.39, 0.083, width, metal);
  plate(side * 11.11, 2.98, z, 1.39, 0.098, width, metal);
  for (const k of [-1, 1]) {
    plate(side * 11.11, 4.08, z + (k * width) / 2, 1.39, 2.22, 0.093, ivory);
    rod(
      [side * 11.83, 3, z + (k * width) / 2],
      [side * 11.83, 5.17, z + (k * width) / 2],
      0.052,
      ivory,
      8,
    );
  }
  // Enclose the vacated upper bay with mullions and a brow.
  plate(side * 10.58, 10.72, side * 30.08, 0.47, 2.21, 5.09, ivory);
  for (let i = 0; i < 4; i++)
    plate(
      side * 10.84,
      10.78,
      side * (28.23 + i * 1.23),
      0.096,
      1.45,
      1.13,
      glass,
      surface.tinted,
    );
  plate(side * 10.88, 11.59, side * 30.07, 0.22, 0.105, 5.15, green);
}

export function classDetails({ plate, rod }: Yard, p: Profile, end: number) {
  if (p === standard || p === fleet.issaquah) return;
  const olympic = p === fleet.olympic,
    small = p === fleet["kwa-di-tabil"];
  const mark = p === fleet["jumbo-mark-ii"];
  const classic = p === fleet["evergreen-state"];
  // The mast platforms sit on the trunk, above the radar bar.
  if (olympic || mark) {
    const y = 18.64 + p.bridge,
      z = end * 24.85;
    rod([0, y - 0.98, z], [0, y, z], 0.43, metal, 16);
    rod([0, y, z], [0, y + 0.119, z], 1.32, ivory, 24);
    for (let j = 0; j < 12; j++) {
      const at = (i: number, h: number): [number, number, number] => [
        1.24 * Math.sin((i * Math.PI) / 6),
        y + h,
        z + 1.24 * Math.cos((i * Math.PI) / 6),
      ];
      rod(at(j, 0.11), at(j, 0.94), 0.022, metal, 5);
      for (const h of [0.56, 0.93])
        rod(at(j, h), at(j + 1, h), 0.024, metal, 5);
    }
  }
  if (olympic) {
    const z = end * 32.91;
    plate(0, 13.51, z, 8.16, 1.57, 0.61, ivory);
    for (let i = -3; i <= 3; i++)
      plate(
        i * 1.135,
        13.6,
        z + end * 0.34,
        1.046,
        1.07,
        0.1,
        glass,
        surface.tinted,
      );
    plate(0, 14.23, z, 8.43, 0.126, 1.03, green);
  }
  for (const side of [-1, 1]) {
    if (olympic) {
      for (let i = 0; i < 5; i++)
        plate(
          side * 4.09,
          13.6,
          end * (27.92 + i * 1.07),
          0.18,
          1.07,
          0.982,
          glass,
          surface.tinted,
        );
      plate(side * 4.15, 14.23, end * 30.14, 0.29, 0.126, 5.95, green);
      plate(side * 11.54, 8.91, end * 16, 0.08, 0.17, 31.93, green);
    }
    if (small) {
      const x = side * 11.84;
      plate(x, 5.74, end * 25.11, 0.088, 2.64, 2.72, 0x1d292a);
      for (let i = 0; i < 7; i++)
        plate(
          x + side * 0.089,
          5.74,
          end * (23.94 + i * 0.39),
          0.149,
          2.55,
          0.167,
          ivory,
        );
      // High solid shoulders carry the pilothouse on the short class.
      plate(
        side * 10.91,
        9.68,
        end * 33.95,
        0.72,
        3.84,
        6.83,
        ivory,
        0,
        0.67,
        4.38,
      );
      plate(side * 10.92, 11.61, end * 33.95, 0.86, 0.146, 4.53, green);
      rod(
        [side * 10.86, 11.62, end * 34.55],
        [side * 5.27, 15.07, end * 32.74],
        0.155,
        ivory,
        10,
      );
    }
    if (classic || p === fleet.jumbo || mark) {
      // Stepped equipment enclosures and louvres flank the central casing.
      const z = end * (mark ? 14.65 : 16.68),
        x = side * (mark ? 3.14 : 2.91);
      const length = mark ? 11.37 : classic ? 6.37 : 8.46;
      plate(x, 13.15, z, 4.12, 1.37, length, ivory, 0, 3.93, length - 1.97);
      plate(x, 13.89, z, 4.09, 0.187, length - 1.84, metal);
      for (let i = 0; i < 6; i++)
        plate(
          x + side * 2.032,
          12.78 + 0.141 * i,
          z,
          0.133,
          0.072,
          length - 2.16,
          0x445350,
        );
      for (let i = -2; i <= 2; i++)
        plate(x, 14.04, z + (i * (length - 2.4)) / 5, 2.94, 0.134, 0.5, ivory);
      if (mark) {
        plate(x, 14.14, end * 12.85, 3.88, 1.64, 6.81, ivory, 0, 3.62, 5.37);
        plate(x, 15.01, end * 12.85, 3.73, 0.118, 5.49, green);
        for (let i = -1; i <= 1; i++)
          plate(
            x + side * 1.91,
            14.47,
            end * 12.85 + i * 1.58,
            0.141,
            0.65,
            1.39,
            glass,
            surface.tinted,
          );
      }
    }
  }
}
