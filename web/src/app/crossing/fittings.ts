import { type shipyard, surface as m } from "./shipyard";

type Yard = ReturnType<typeof shipyard>;
const white = 0xe1e5df,
  metal = 0x8b9595,
  green = 0x085640,
  rubber = 0x212729,
  yellow = 0xd79a2f;

function bridge({ rod, plate }: Yard, end: number) {
  const z = end * 30;
  // Pendulum wipers, pivots, bridge brow and roof service lights.
  for (let i = -3; i <= 3; i++) {
    const x = (i * 8.1) / 7;
    rod(
      [x, 15.02, z + end * 2.89],
      [x * 1.075 + 0.27, 15.83, z + end * 3.145],
      0.021,
      rubber,
      4,
    );
    rod(
      [x * 1.03 + 0.152, 15.31, z + end * 2.994],
      [x * 1.106 + 0.343, 16.14, z + end * 3.248],
      0.024,
      rubber,
      4,
    );
    plate(x, 15.027, z + end * 2.89, 0.132, 0.094, 0.12, metal);
  }
  plate(0, 16.36, z + end * 3.61, 9.65, 0.088, 0.095, white);
  for (const side of [-1, 1]) {
    const x = side * 4.32;
    plate(x, 16.81, z + end * 2.63, 0.68, 0.135, 0.79, metal);
    rod([x, 16.87, z + end * 2.63], [x, 17.33, z + end * 2.63], 0.12, rubber);
    rod(
      [x, 17.31, z + end * 2.38],
      [x, 17.31, z + end * 2.9],
      0.218,
      white,
      10,
    );
    rod(
      [x, 17.31, z + end * 2.91],
      [x, 17.31, z + end * 2.934],
      0.184,
      0x71878b,
      10,
    );
    rod(
      [side * 3.22, 16.74, z - end * 2.29],
      [side * 3.22, 19.93, z - end * 2.29],
      0.026,
      rubber,
      4,
    );
    rod(
      [side * 3.22, 16.74, z - end * 2.29],
      [0, 21.34, end * 25.22],
      0.03,
      metal,
      4,
    );
    rod([0, 20.1, end * 25], [side * 7.31, 12.46, end * 12], 0.03, metal, 4);
    plate(side * 4.44, 14.58, z, 1, 0.43, 0.82, green);
    rod(
      [side * 4.69, 14.73, z],
      [side * 4.69, 15.09, z],
      0.148,
      side * end > 0 ? 0x245c47 : 0x9e312a,
      8,
    );
  }
  // Low radome and antenna trunk.
  plate(0, 16.84, z, 1.14, 0.12, 1.18, metal);
  rod([0, 16.86, z], [0, 17.54, z], 0.416, white, 12);
  rod([0, 17.55, z], [0, 17.68, z], 0.364, white, 12);
  rod([0, 22.91, end * 25.45], [0, 23.24, end * 25.45], 0.107, 0xe5cc9a);
}

function apron({ plate, rod, quad, skin }: Yard, end: number) {
  const z = 48.91 * end;
  // Gate infill, reflective tabs and catches.
  for (const side of [-1, 1]) {
    // One physical screen. Two sides of a thin box would composite twice.
    const gateX = 3.4 * side;
    quad(
      [gateX - 3.305, 3.151, z],
      [gateX + 3.305, 3.151, z],
      [gateX + 3.305, 3.989, z],
      [gateX - 3.305, 3.989, z],
      rubber,
      m.mesh,
    );
    for (let j = 0; j < 4; j++)
      plate((j * 1.7 + 0.85) * side, 4, z, 0.46, 0.068, 0.099, 0xf0e5b8);
    plate(side * 0.107, 3.56, z, 0.12, 1.21, 0.127, yellow);
    plate(side * 6.86, 3.62, z, 0.31, 1.4, 0.38, yellow);
    plate(side * 6.86, 4.35, z, 0.33, 0.12, 0.41, rubber);
    plate(side * 6.86, 2.997, z, 0.52, 0.158, 0.522, metal);
    for (const y of [3.29, 3.86]) {
      plate(side * 6.72, y, z, 0.42, 0.154, 0.434, 0x9d7429);
      for (const offset of [-0.086, 0.086])
        rod(
          [side * 6.72 + offset, y, z - 0.236],
          [side * 6.72 + offset, y, z + 0.236],
          0.032,
          metal,
        );
    }
    for (const y of [3.25, 3.882]) {
      plate(side * 0.112, y, z, 0.102, 0.168, 0.17, metal);
      rod(
        [side * 0.112, y, z - 0.104],
        [side * 0.112, y, z + 0.104],
        0.034,
        rubber,
      );
    }
    // Twin mooring bitts, fairlead, roller caps and a spare line.
    const x = side * 7.49;
    plate(x, 2.98, 46.35 * end, 0.84, 0.117, 1.79, 0x373e3c);
    for (const j of [-1, 1]) {
      const at = (46.35 + j * 0.447) * end;
      rod([x, 3.02, at], [x, 3.63, at], 0.192, green, 10);
      rod([x, 3.62, at], [x, 3.685, at], 0.251, rubber, 10);
      rod(
        [side * 8.41, 2.98, at - 0.56 * end],
        [side * 8.41, 3.34, at - 0.56 * end],
        0.147,
        metal,
        10,
      );
    }
    plate(side * 8.42, 3.37, 45.79 * end, 0.481, 0.074, 1.36, green);
    for (let i = 0; i < 65; i++) {
      const rope = (j: number): [number, number, number] => {
        const a = j * 0.483,
          r = 0.231 + 0.0037 * j;
        return [
          side * 7.97 + Math.cos(a) * r,
          2.959 + 0.009 * Math.sin(a * 2),
          44.1 * end + Math.sin(a) * r * 1.35,
        ];
      };
      rod(rope(i), rope(i + 1), 0.029, 0xb4a487, 4);
    }
    for (let j = 0; j < 2; j++) {
      const u = side * (6.22 + j * 0.51 + side * end * 0.11);
      const coneZ = end * (46.18 + j * 0.25 + side * 0.34);
      plate(u, 2.957, coneZ, 0.374, 0.074, 0.374, rubber);
      const rim = (y: number, r: number) =>
        Array.from({ length: 20 }, (_, i): [number, number, number] => {
          const a = (-i * Math.PI) / 10;
          return [u + r * Math.cos(a), y, coneZ + r * Math.sin(a)];
        });
      const orange = 0xe7581c;
      skin(
        [rim(2.991, 0.155), rim(3.026, 0.146), rim(3.334, 0.084)],
        orange,
        m.enamel,
      );
      skin([rim(3.334, 0.084), rim(3.431, 0.065)], white, m.enamel);
      skin(
        [
          rim(3.431, 0.065),
          rim(3.631, 0.026),
          rim(3.655, 0.025),
          rim(3.655, 0.016),
        ],
        orange,
        m.enamel,
      );
      skin([rim(3.655, 0.016), rim(3.593, 0.018)], rubber, m.enamel);
    }
    // Side name on the green sheer strake at the tapered end.
    const h = (station: number, y: number): [number, number, number] => [
      (10.917 - (station - 42) * 0.35) * side,
      y,
      station * end,
    ];
    const p = side * end > 0 ? 42.2 : 46.8,
      q = 89 - p;

    const l = h(p, 2.06),
      r = h(q, 2.06);
    const topL = h(p, 2.71),
      topR = h(q, 2.71);

    const yardQuad = [l, topL, topR, r] as const;

    quad(...yardQuad, green, m.port);
  }
  plate(0, 3.57, z, 0.48, 0.221, 0.166, metal);
  for (let i = -7; i <= 7; i++)
    plate(i * 0.899, 2.928, 49.65 * end, 0.427, 0.019, 0.269, 0xc69436);
}

export function fittings(yard: Yard) {
  const { rod, plate } = yard;
  for (const end of [-1, 1]) {
    bridge(yard, end);
    apron(yard, end);
    for (const side of [-1, 1]) {
      const x = side * 2.86;
      // Roof hatches, dogs, cable trays and ventilator slots.
      plate(x, 12.53, end * 12, 1.83, 0.14, 2.74, 0x535c5b);
      plate(x, 12.645, end * 12, 1.69, 0.12, 2.62, 0xbcc5be);
      for (let i = -1; i <= 1; i++)
        plate(
          x + side * 0.85,
          12.72,
          end * 12 + i * 0.87,
          0.215,
          0.12,
          0.124,
          rubber,
        );
      for (let j = 0; j < 3; j++)
        rod(
          [side * (4.44 + 0.154 * j), 12.61, end * 5],
          [side * (4.44 + 0.154 * j), 12.61, end * 23.7],
          0.058,
          metal,
        );
      for (let j = 0; j < 7; j++)
        plate(
          side * 4.61,
          12.54,
          end * (5.8 + j * 2.89),
          0.73,
          0.13,
          0.208,
          rubber,
        );
      for (let j = 0; j < 6; j++)
        plate(
          side * 7.54,
          12.66 + j * 0.172,
          end * 20,
          0.131,
          0.083,
          3.52,
          0x495556,
        );
      for (let j = 0; j < 5; j++) {
        const at = end * (7.55 + j * 2.3);
        for (const offset of [-0.59, 0.59]) {
          plate(side * 8.7, 12.556, at + offset, 1.08, 0.192, 0.127, rubber);
          rod(
            [side * 8.7, 13, at + offset - 0.044],
            [side * 8.7, 13, at + offset + 0.044],
            0.513,
            0x697472,
            10,
          );
        }
      }
      plate(side * 10.54, 4.26, end * 38, 0.238, 2.68, 0.26, yellow);
      plate(side * 10.54, 5.68, end * 38, 0.41, 0.233, 0.42, rubber);
      for (let j = 0; j < 4; j++)
        plate(
          side * 10.54,
          3.41 + j * 0.52,
          end * 38,
          0.246,
          0.165,
          0.27,
          rubber,
        );
    }
  }
}

// Inflate the collar around a recessed footwell. Short lifting strops
// meet at the blocks so the launch hangs clear of the promenade.
export function rescueLaunch({ loft, rod, plate }: Yard, side: number) {
  const x = side * 9.86,
    z = side * 30.53,
    orange = 0xd94a16;
  loft(
    [
      [z - 2.02, 0.49, 9.88, 10.27],
      [z + 1.47, 0.51, 9.88, 10.27],
      [z + 2.27, 0.18, 10.16, 10.41],
    ],
    orange,
    0.14,
    x,
  );
  plate(x, 10.279, z - 0.24, 0.89, 0.035, 3.41, 0x414647);
  plate(x, 10.48, z + 0.21, 0.46, 0.44, 0.37, white, 0, 0.39, 0.32);
  plate(x, 10.53, z - 0.47, 0.48, 0.17, 0.54, rubber);
  plate(x, 10.47, z - 2.29, 0.42, 0.65, 0.49, 0x2f383f, 0, 0.385, 0.43);
  rod([x, 9.68, z - 2.34], [x, 10.27, z - 2.34], 0.094, rubber);
  rod([x - 0.2, 10.64, z - 2.31], [x + 0.2, 10.64, z - 2.31], 0.035, metal);
  for (const j of [-1, 1]) {
    const u = x + j * 0.537;
    rod([u, 10.35, z - 2.19], [u, 10.35, z + 1.46], 0.212, orange, 12);
    rod(
      [u, 10.35, z + 1.39],
      [x + j * 0.27, 10.51, z + 2.13],
      0.213,
      orange,
      12,
    );
    rod(
      [x + j * 0.27, 10.51, z + 2.04],
      [x, 10.57, z + 2.32],
      0.212,
      orange,
      12,
    );
    rod(
      [u + j * 0.194, 10.36, z - 2.12],
      [u + j * 0.194, 10.36, z + 1.38],
      0.04,
      rubber,
    );
    for (const k of [-1.73, -0.53, 0.67, 1.31])
      rod([u, 10.35, z + k], [u, 10.35, z + k + 0.053], 0.217, 0x943811, 12);
    const davit = z + j * 1.41;
    const foot = x - side * 0.87;
    plate(foot, 9.31, davit, 0.39, 0.22, 0.48, green);
    rod([foot, 9.32, davit], [foot, 11.42, davit], 0.084, white, 10);
    rod([foot, 11.39, davit], [x, 11.57, davit], 0.08, white, 10);
    rod([foot, 10.89, davit], [x, 11.57, davit], 0.046, metal);
    rod([x, 11.59, davit], [x, 11.12, davit], 0.021, rubber);
    plate(x, 11.14, davit, 0.125, 0.2, 0.127, metal);
    for (const k of [-1, 1])
      rod([x, 11.12, davit], [x + k * 0.53, 10.52, davit], 0.019, rubber);
  }
}

// Two clips carry the buoy on the outboard face of the rail.
// The grab line droops between the four retroreflective bands.
export function lifeRing(
  { rod, quad }: Yard,
  end: number,
  x: number,
  z: number,
  slope: number,
) {
  const cos = 1 / Math.hypot(1, slope);
  // Keep the carrier inboard of the buoy. The sign faces back
  // toward the passenger walkway on both ends of the ship.
  function local(
    u: number,
    v: number,
    offset: number,
  ): [number, number, number] {
    return [
      x + cos * (u - offset * slope),
      9.63 + v,
      end * (z + cos * (u * slope + offset)),
    ];
  }
  const point = (a: number, r: number, offset: number) =>
    local(r * Math.cos(a), r * Math.sin(a), offset);
  for (const sign of [-1, 1]) {
    const u = sign * 0.463;
    rod(local(u, -0.38, -0.033), local(u, 0.59, -0.033), 0.023, green, 8);
    for (const h of [-0.35, 0.34]) {
      rod(local(u, h, -0.033), local(0, h, -0.033), 0.019, green, 8);
      rod(local(u, h, -0.065), local(u, h, 0.025), 0.014, metal, 8);
    }
    rod(
      local(0, sign * 0.09, -0.069),
      local(sign * 0.318, sign * 0.34, -0.033),
      0.018,
      green,
    );
    rod(
      local(0, sign * 0.09, -0.069),
      local(-sign * 0.318, sign * 0.34, -0.033),
      0.018,
      green,
    );
  }
  function panel(w: number, h: number, depth: number, paint: number) {
    const u = w * end;
    quad(
      local(-u, -h, depth),
      local(-u, h, depth),
      local(u, h, depth),
      local(u, -h, depth),
      paint,
    );
  }
  panel(0.127, 0.104, -0.078, white);
  panel(0.098, 0.077, -0.081, green);
  for (let i = 0; i < 18; i++)
    rod(
      point((i * Math.PI) / 9, 0.052, -0.088),
      point(((i + 1) * Math.PI) / 9, 0.052, -0.088),
      0.009,
      white,
    );
  for (let i = 0; i < 48; i++) {
    const a = (i * Math.PI) / 24,
      b = ((i + 1) * Math.PI) / 24;
    const tape = i % 12 >= 4 && i % 12 <= 6;
    rod(
      point(a, 0.286, 0.139),
      point(b, 0.286, 0.139),
      tape ? 0.081 : 0.079,
      tape ? white : 0xcb3819,
      12,
    );
    const line = (t: number) =>
      point(t, 0.361 + 0.047 * Math.cos(2 * t) ** 2, 0.139);
    rod(line(a), line(b), 0.009, 0xc2b695);
  }
  for (const a of [Math.PI * 0.25, Math.PI * 0.75]) {
    rod(point(a, 0.292, 0), point(a, 0.292, 0.145), 0.023, metal);
    rod(point(a, 0.292, 0), point(a, 0.495, 0), 0.02, green);
  }
}
