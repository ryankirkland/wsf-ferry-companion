import type { boxes } from "./boxes";

const spacing = Math.hypot(12, 14);
const c = 14 / spacing,
  s = 12 / spacing;

// Along the chain of pools, each station is 12 m west and 14 m south.
// Keep the paths and bronze ribs on one level above the plaza.
export function fountainPark(
  { anchored }: ReturnType<typeof boxes>,
  mesh: number[],
  plants: number[],
) {
  const add = anchored(340, 270);
  for (let i = 0; i < 5; i++) {
    const x = -52 - i * 12,
      z = 42 + i * 14;
    const at = (u: number, v: number) =>
      [x + c * u - s * v, z + s * u + c * v] as const;
    // Emit adjoining elliptical courses into the existing city triangle
    // buffer. The paving narrows at one end of the reflecting pool.
    type Profile = [number, number, number];
    function band(a: Profile, b: Profile, paint: number, kind = 0, egg = 0) {
      const count = 32;
      function point([y, w, d]: Profile, j: number) {
        const angle = (j * 2 * Math.PI) / count;
        const u = Math.cos(angle),
          v = Math.sin(angle);
        const [px, pz] = at(w * u * (1 + egg * v), d * v);
        mesh.push(
          px,
          y,
          pz,
          (paint >> 16) / 255,
          ((paint >> 8) & 255) / 255,
          (paint & 255) / 255,
          c * u - s * v,
          s * u + c * v,
          i,
          kind,
          7.3,
          3.37,
          340,
          270,
        );
      }
      for (let j = 0; j < count; j++) {
        point(a, j);
        point(a, j + 1);
        point(b, j);
        point(b, j);
        point(a, j + 1);
        point(b, j + 1);
      }
    }
    // The narrow bow of each basin opens into a broad apron.
    // Carry the taper through the rim, water and lower surround.
    band([2, 7.7, 8.9], [3.21, 7.7, 8.9], 0xaa9e89, 0, 0.42);
    band([3.21, 7.7, 8.9], [3.21, 5.62, 7.37], 0xc4ad94, 0, 0.42);
    band([3.21, 5.62, 7.37], [3.44, 5.62, 7.37], 0x756556, 0, 0.42);
    band([3.44, 5.62, 7.37], [3.44, 5.29, 7.04], 0xb6a18f, 0, 0.42);
    band([3.44, 5.29, 7.04], [3.37, 5.29, 7.04], 0x514844, 0, 0.42);
    band([3.37, 5.29, 7.04], [3.37, 0, 0], 0x477577, 0, 0.42);
    band([3.37, 1.44, 2.27], [7.17, 0.86, 1.27], 0x925338, 8);
    band([7.17, 0.86, 1.27], [7.17, 0, 0], 0x664932, 8);
    for (const side of [-1, 1]) {
      // Sweep the walk and its stone curb around the broad end.
      // Endpoints match at each inter-pool crossing.
      const bow = (v: number) =>
        6.23 +
        2.85 *
          Math.cos((v * Math.PI) / spacing) ** 2 *
          (1 + 0.71 * Math.sin((v * Math.PI) / spacing));
      for (let k = 0; k < 16; k++) {
        const a = (k / 16 - 0.5) * spacing,
          b = a + spacing / 16;
        const [ax, az] = at(side * bow(a), a),
          [bx, bz] = at(side * bow(b), b);
        const angle = Math.atan2(bz - az, bx - ax);
        const length = Math.hypot(bx - ax, bz - az);
        const cx = (ax + bx) / 2,
          cz = (az + bz) / 2;
        add(cx, 2.56, cz, length + 0.43, 1.23, 2.52, 0xb7a58a, angle);
        const crossing =
          side === 1 && i % 2 === 0 && Math.abs((a + b) / 2) < 2.31;
        if (!crossing) {
          add(
            cx + side * Math.sin(angle) * 1.28,
            3.19,
            cz - side * Math.cos(angle) * 1.28,
            length + 0.41,
            0.21,
            0.24,
            0x91816e,
            angle,
          );
        }
      }
      for (let j = -1; j <= 1; j++) {
        if (side === 1 && j === 0 && i % 2 === 0) continue;
        const along = j * 5.61;
        const center = side * (j === -1 ? 11.22 : j === 1 ? 12.61 : 12.76);
        const [px, pz] = at(center, along);
        const angle = Math.atan2(s, c);
        add(px, 2.37, pz, 3.31, 1.94, 5.58, 0x43502b, angle, 0, 0.1);
        plants.push(
          px,
          pz,
          3.28,
          5.81 + 2.53 * Math.sin(i * 3.9 + j * 1.94) + j * 0.61,
        );
        // Low mounds fill out each bed beneath the taller canopy.
        for (let k = -1; k <= 1; k++) {
          const phase = 8 * i + 3 * j + k + side;
          const [u, v] = at(
            center + 0.96 * Math.cos(phase * 2.1),
            along + k * 1.76,
          );
          plants.push(u, v, 3.29, 1.57 + 0.52 * Math.sin(phase * 7.31));
        }
      }
    }
    if (i < 4) {
      const [cx, cz] = at(0, spacing * 0.5);
      add(cx, 2.63, cz, 12.6, 1.13, 6.7, 0xad9f8d, Math.atan2(s, c));
    }
  }
  // The garden strip narrows towards the shipyard. Leave a paved
  // break at each crosswalk and keep the furniture off the seawall.
  const angle = Math.atan2(s, c);
  for (const [u, v, length] of [
    [24.8, -26, 7.1],
    [21, -14, 5.4],
    [25.7, -8, 4.3],
    [23.9, 11, 8.7],
    [20.4, 25, 6.4],
  ] as const) {
    const x = -76 + c * u - s * v,
      z = 70 + s * u + c * v;
    add(x, 2.76, z, 3.09, 1.19, length, 0xa09480, angle);
    add(x, 3.38, z, 2.74, 0.14, length - 0.35, 0x474834, angle);
    plants.push(x, z, 3.45, 5.75 + 1.94 * Math.cos(v));
    for (const end of [-1, 1]) {
      const along = end * (length * 0.5 - 0.83);
      plants.push(
        x - s * along,
        z + c * along,
        3.45,
        1.83 + 0.3 * Math.sin(end * v),
      );
    }
    for (const sign of [-1, 1]) {
      const along = sign * 0.91;
      add(
        x - 1.78 * c - s * along,
        3.12,
        z - 1.78 * s + c * along,
        0.54,
        0.83,
        0.13,
        0x484446,
        angle,
      );
    }
    for (let i = 0; i < 4; i++) {
      const edge = 1.58 + i * 0.13;
      add(
        x - edge * c,
        3.58,
        z - edge * s,
        0.112,
        0.104,
        2.57,
        0x916146,
        angle,
      );
    }
  }
}
