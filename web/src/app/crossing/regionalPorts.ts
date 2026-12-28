import { waitingVehicle } from "./waitingVehicle";
import type { boxes } from "./boxes";
import type { Point } from "./course";
import { random } from "./gpu";
import { mooring } from "./marina";
import type { Region } from "./routes";
import { shoreHome } from "./shoreHomes";
import { portBlock } from "./waterfront";
import { southworth, passengerApron } from "./southworth";
import { frame, slip } from "./slip";

type District = ReturnType<typeof boxes>;
type Add = District["add"];
type Block = [number, number, number, number, number, number, number];
const steel = 0x415958,
  rail = 0xbac4c1,
  timber = 0x604e43,
  concrete = 0x948f84;
export function berth([x, z]: Point, [a, b]: Point, reach: number, id: number) {
  const angle = Math.atan2(b - z, a - x),
    c = Math.cos(angle),
    s = Math.sin(angle);
  return {
    x,
    z,
    angle,
    c,
    s,
    reach,
    id,
    inside(px: number, pz: number, pad: number) {
      if (
        id === 20 &&
        Math.abs(px - x + 163) < 64 + pad &&
        Math.abs(pz - z - 116) < 25 + pad
      )
        return true;
      const u = (px - x) * c + (pz - z) * s,
        v = (pz - z) * c - (px - x) * s;
      return (
        u < 126 + pad &&
        u > -reach - 100 - pad &&
        Math.abs(v) < (u > 0 ? 27 : 32) + pad
      );
    },
  };
}
type Berth = ReturnType<typeof berth> & { bowLoading?: boolean };

function waitingHall(place: Add, id: number, large: boolean) {
  const cedar = id === 14,
    village = [11, 13, 15, 18, 21].includes(id);
  const length = cedar ? 46 : large ? 32 : village ? 13 : 20;
  const roof = village ? 0x48675f : cedar ? 0x475961 : 0x6a7475;
  const height = large ? 6 : 3.8;
  place(0, 2, 0, length + 4, 3.1, 14, concrete);
  place(0, 3.98, 0, length, 1, 11, cedar ? 0x956244 : 0x80786b);
  place(0, 4.35 + height / 2, 0, length, height, 10.96, steel, 0, 5);
  for (const side of [-1, 1]) {
    place(
      0,
      height + 5.37,
      side * 3.47,
      length + 3.6,
      0.45,
      7.42,
      roof,
      0,
      -5,
      -side * (cedar ? 0.31 : 0.22),
    );
    for (let i = -length / 2; i <= length / 2; i += 2) {
      place(
        i,
        4.24 + height / 2,
        side * 5.6,
        0.19,
        height + 0.22,
        0.24,
        cedar ? 0xab744a : steel,
      );
      place(
        i,
        height + 5.62,
        side * 3.47,
        0.085,
        0.12,
        7.41,
        0x859390,
        0,
        -5,
        -side * (cedar ? 0.31 : 0.22),
      );
    }
    place(0, height + 4.34, side * 5.67, length + 0.6, 0.4, 0.4, timber);
  }
  place(0, 4.96 + height, 0, length, 1.4, 8, 0x9e8267);
  for (let i = -length / 2; i < length / 2; i += 5)
    for (const side of [-1, 1])
      place(i, 0.74, side * 6.4, 0.72, 4.38, 0.72, timber);
}

function queue(place: Add, lanes: number, id: number) {
  const rand = random(111 * id);
  const width = lanes * 3.45;
  place(0, 1, 0, 90, 5, width + 5, 0x595a58);
  for (let j = 0; j <= lanes; j++) {
    const v = j * 3.45 - width / 2;
    place(0, 3.527, v, 89, 0.045, 0.12, j === 1 ? 0xe4b552 : rail);
    if (j === lanes || j === 0) continue;
    for (let i = 0; i < 10; i++) {
      if (rand() < 0.29) continue;
      const x = 36 - i * 6.9 - rand(),
        z = v + 1.73;
      const paint = [
        0x858d94, 0xcac9be, 0x333736, 0x9c5349, 0xe7e6e2, 0x283342,
      ][Math.floor(rand() * 6)]!;
      place(x, 4.11, z, 4.66, 0.8, 1.89, paint);
      place(x - 0.19, 4.76, z, 2.9, 0.67, 1.74, 0x28363c, 0, 0, 0.21);
      place(x - 0.19, 5.12, z, 2.33, 0.108, 1.39, paint);
      for (const side of [-1, 1]) {
        place(x + side * 1.48, 3.82, z, 0.61, 0.6, 1.93, 0x242522);
        place(x - 2.34, 4.24, z + side * 0.66, 0.08, 0.19, 0.35, 0xb03829);
      }
    }
  }
  for (const side of [-1, 1]) {
    // The Southworth walk-on lane flares out over the shore end.
    const cut = id === 20 && side === 1 ? 18 : 0;
    place(
      -cut / 2,
      3.82,
      side * (width / 2 + 1.4),
      90 - cut,
      0.66,
      0.48,
      concrete,
    );
    for (let u = -42; u < 45 - cut; u += 18) {
      place(u, 7.54, side * (width / 2 + 1.4), 0.18, 8, 0.18, steel);
      place(u, 11.44, side * (width / 2 + 0.7), 0.53, 0.26, 1.65, rail);
    }
  }
  if (lanes >= 5) {
    place(-38, 8.35, 0, 7, 0.54, width, steel);
    for (let v = -width / 2 + 2; v < width / 2; v += 5) {
      place(-38, 5.84, v, 0.59, 4.6, 0.75, rail);
      place(-38, 5.13, v, 3.8, 3.21, 1.69, 0x68776e, 0, 2);
    }
  }
}

function landing(district: District, port: Berth) {
  const { x, z, c, s, angle, id, reach } = port;
  const add = district.anchored(x + 75 * c, z + 75 * s);
  const place = frame(add, x, z, angle);
  const big = [1, 5, 8, 12, 14].includes(id);
  const dual = [1, 5, 12, 22].includes(id);
  const width = big || dual ? 31 : 21;
  // Only replace the outer leaf of the vehicle span for fast sailings.
  const setback = id === 20 && port.bowLoading ? 10 : 0;
  slip(add, x, z, 1, angle, dual, setback);
  if (setback) passengerApron(place, setback);
  const length = Math.max(14, reach - 39);
  const center = -40 - length / 2;
  place(center, 2.52, 0, length + 0.35, 1.91, width, concrete);
  place(center, 3.51, 0, length, 0.078, width - 0.6, 0x5c5c59);
  for (const side of [-1, 1]) {
    if (id === 20 && side === 1) continue;
    const edge = side * (width / 2 - 0.46);
    place(center, 3.86, edge, length, 0.6, 0.5, concrete);
    place(center, 4.76, edge, length, 0.095, 0.11, rail);
    for (let i = 0; i < length; i += 4)
      place(-40 - i, 4.41, edge, 0.1, 0.8, 0.11, steel);
    for (let i = 1; i < length; i += 8) {
      place(-40 - i, 0.39, edge - side, 0.87, 4.69, 0.87, timber);
      place(-40 - i, 1.55, 0, 1.32, 0.76, width, concrete);
    }
    for (let i = 2; i < length; i += 26) {
      place(-40 - i, 7.5, edge, 0.19, 8.02, 0.19, steel);
      place(-40 - i, 11.48, edge - side * 0.52, 0.62, 0.32, 1.44, rail);
    }
  }
  for (let j = -2; j <= 2; j++)
    place(
      center,
      3.579,
      j * 3.54,
      length,
      0.05,
      0.137,
      j === 0 ? 0xe4b437 : rail,
    );
  if (dual) {
    const tx = x - 41 * s,
      tz = z + 41 * c;
    slip(add, tx, tz, 2, angle);
    place(center, 2.55, 30.5, length + 0.22, 1.89, 31, 0x616361);
    for (const side of [16, 45]) {
      place(center, 4, side, length, 0.82, 0.45, concrete);
      for (let i = 42; i < reach; i += 14) {
        place(-i, 7.56, side, 0.16, 8, 0.16, steel);
        place(-i, 11.58, side, 1.47, 0.19, 0.44, rail);
      }
    }
    for (let v = 19; v <= 33; v += 3.5) {
      place(center, 3.537, v, length, 0.044, 0.137, rail);
      for (let i = 67; i < reach - 7; i += 7.2) {
        const seed = Math.sin(i * 23 + v * 5 + id);
        if (seed < -0.45 || (id === 22 && i < reach * 0.63)) continue;
        if (id === 12) {
          const index = Math.round((i - 67) / 7.2);
          const key = 13 * index + Math.round(v * 29);
          waitingVehicle(
            place,
            -i + 0.755 * Math.cos(key),
            v + 1.71 + 0.16 * Math.sin(key * 2.3),
            key,
            3.495,
          );
          continue;
        }
        const paint = seed > 0.74 ? 0xf0f1ed : seed < 0 ? 0x354453 : 0x807979;
        place(-i, 4.1, v + 1.7, 4.77, 1.02, 1.89, paint);
        place(-i, 4.85, v + 1.7, 2.86, 0.61, 1.71, 0x293b42, 0, 0, 0.2);
        place(-i, 5.18, v + 1.7, 2.28, 0.1, 1.38, paint);
      }
    }
    for (let u = 42; u < reach; u += 7)
      for (const v of [22, 47]) place(-u, 0.3, v, 0.85, 4.6, 0.85, timber);
    for (const v of [37, 41, 45])
      place(center, 3.541, v, length, 0.042, 0.157, rail);
  }
  const inland = Math.max(54, reach);
  if (id === 20) {
    // The holding lanes follow the shoreline road, not the trestle axis.
    const plaza = frame(add, x - 163, z + 116, 0.04);
    queue(plaza, 7, id);
    const dx = 163 - 156 * c - 8.94 * s,
      dz = -116 - 156 * s + 8.94 * c;
    return southworth(
      place,
      plaza,
      dx * Math.cos(0.04) + dz * Math.sin(0.04),
      dz * Math.cos(0.04) - dx * Math.sin(0.04),
    );
  }
  queue(
    frame(add, x - c * (inland + 44), z - s * (inland + 44), angle),
    big ? 9 : dual ? 7 : 4,
    id,
  );

  const offset = -width / 2 - 6;
  const u = -inland + (big ? 12 : 0);
  waitingHall(
    frame(add, x + u * c - offset * s, z + u * s + offset * c, angle),
    id,
    big,
  );
  if (big || dual) {
    const run = inland - 12,
      v = -width / 2 + 2.7;
    place(-run / 2 - 9, 7.8, v, run, 0.65, 4.35, concrete);
    place(-run / 2 - 9, 9.85, v, run, 3.46, 4, steel, 0, 5);
    place(-run / 2 - 9, 11.72, v, run + 0.5, 0.37, 4.87, 0x5d7074);
    for (let j = 10; j < run + 9; j += 5) {
      place(-j, 9.75, v + 2.06, 0.19, 3.72, 0.21, steel);
      if (j % 15 === 10) place(-j, 3.6, v, 0.94, 8.44, 0.94, concrete);
    }
  }
}

export function ports(
  region: Region,
  points: Point[],
  blocks: Block[],
  floats: [number, number, number, number][],
) {
  const ends = [
    berth(points[0]!, points[1]!, region.from, region.dep),
    berth(points.at(-1)!, points.at(-2)!, region.to, region.arr),
  ];
  const defines =
    "\n#define REGIONAL" +
    ends
      .map(({ x, z, c, s, reach, id }, i) => {
        const tag = i === 0 ? "A" : "B";
        return (
          "\n#define PORT_" +
          tag +
          " vec2(" +
          x.toFixed(2) +
          "," +
          z.toFixed(2) +
          ")\n#define AXIS_" +
          tag +
          " vec2(" +
          c.toFixed(7) +
          "," +
          s.toFixed(7) +
          ")\n#define REACH_" +
          tag +
          " " +
          reach.toFixed(1) +
          (id === 20 ? "\n#define SOUTHWORTH PORT_" + tag : "")
        );
      })
      .join("");
  function build(district: District) {
    waterfront(district, ends, blocks, floats);
  }
  return { defines, build };
}
export function waterfront(
  district: District,
  ends: Berth[],
  blocks: Block[],
  floats: [number, number, number, number][],
  clear?: Berth,
) {
  for (const port of ends) landing(district, port);
  if (clear) ends = [...ends, clear];
  const rand = random(838);
  for (const [x, z, w, d, h, , angle] of blocks) {
    if (ends.some((p) => p.inside(x, z, Math.hypot(w, d) / 2))) continue;
    const add = district.anchored(x, z);
    const color = [0xd4cebb, 0xb1aca2, 0x956b53, 0xece9d8, 0x8e9fa1][
      Math.floor(rand() * 5)
    ]!;
    if (w * d < 450 && h < 10) {
      shoreHome(
        add,
        x,
        z,
        w,
        d,
        1.4 + (h || 3.6 + rand() * 4.1),
        color,
        angle,
        !h,
      );
    } else {
      const rise = h || 6 + rand() * 7;
      // Keep the detailed shop fronts local to Friday Harbor's waterfront.
      // Other chart origins do not share Bremerton's shipyard coordinates.
      if (
        Math.min(w, d) > 7 &&
        rise >= 5 &&
        ends.some((p) => p.id === 10 && Math.hypot(x - p.x, z - p.z) < 360)
      ) {
        portBlock(
          district,
          x,
          z,
          Math.max(w, d),
          Math.min(w, d),
          rise,
          w < d ? angle + Math.PI / 2 : angle,
          false,
        );
        continue;
      }
      add(x, rise / 2 - 4, z, w, 8 + rise, d, color, angle, 10);
      add(x, rise + 0.27, z, w + 0.35, 0.54, d + 0.35, 0x606363, angle);
      add(x, rise + 0.93, z, 3.4, 1.13, 2.45, 0x9a9a94, angle);
    }
  }
  for (const [x, z, a, b] of floats) {
    const l = Math.hypot(a - x, b - z);
    if (ends.some((p) => p.inside((x + a) / 2, (z + b) / 2, l / 2))) continue;
    const pier = frame(
      district.anchored((x + a) / 2, (z + b) / 2),
      x,
      z,
      Math.atan2(b - z, a - x),
    );
    pier(l / 2, 0.67, 0, l, 0.63, 2.15, 0xa19a8a);
    for (let i = 1; i < l; i += 9) {
      pier(i, 1.07, 1, 0.44, 4.8, 0.44, timber);
      if (i > 8 && l > 26 && rand() < 0.76) {
        const side = rand() < 0.5 ? -1 : 1;
        mooring(pier, i, side * 6.2, 1.57, Math.floor(x + i), 0.9);
        if (rand() < 0.32) pier(i, 6.1, side * 6.2, 0.098, 11.42, 0.098, rail);
      }
    }
  }
}
