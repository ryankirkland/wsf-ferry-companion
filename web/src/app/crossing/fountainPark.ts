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
    band([2, 7.7, 8.9], [3.21, 7.7, 8.9], 0xaa9e89, 0, 0.18);
    band([3.21, 7.7, 8.9], [3.21, 5.62, 7.37], 0xc4ad94, 0, 0.18);
    band([3.21, 5.62, 7.37], [3.44, 5.62, 7.37], 0x756556, 0, 0.18);
    band([3.44, 5.62, 7.37], [3.44, 5.29, 7.04], 0xb6a18f, 0, 0.18);
    band([3.44, 5.29, 7.04], [3.37, 5.29, 7.04], 0x514844, 0, 0.18);
    band([3.37, 5.29, 7.04], [3.37, 0, 0], 0x477577, 0, 0.18);
    band([3.37, 1.44, 2.27], [7.17, 0.86, 1.27], 0x925338, 8);
    band([7.17, 0.86, 1.27], [7.17, 0, 0], 0x664932, 8);
    for (const side of [-1, 1]) {
      const [ax, az] = at(side * 8.32, 0);
      add(ax, 2.58, az, 3.36, 1.19, spacing + 0.02, 0xb7a58a, Math.atan2(s, c));
      for (let j = -1; j <= 1; j++) {
        // Leave the three east-west pedestrian connections clear.
        if (side === 1 && j === 0 && i % 2 === 0) continue;
        const [px, pz] = at(side * (11.8 + Math.sin(i * 6.7 + j)), j * 5.61);
        add(px, 2.37, pz, 3.3, 1.94, 5.58, 0x53633c, Math.atan2(s, c), 0, 0.17);
        plants.push(
          px,
          pz,
          3.28,
          6.4 + 2.66 * Math.sin(i * 3.9 + j * 1.94) + j * 0.6,
        );
      }
    }
    if (i < 4) {
      const [cx, cz] = at(0, spacing * 0.5);
      add(cx, 2.63, cz, 14, 1.13, 8.8, 0xad9f8d, Math.atan2(s, c));
    }
  }
}
