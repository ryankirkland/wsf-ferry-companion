import type { boxes } from "./boxes";

// T-Mobile Park, looking inland from Terminal 46. Separate the three
// rolling roof sections from the brick concourse and east runout rails.
export function ballpark({ anchored }: ReturnType<typeof boxes>) {
  const x = 22035,
    z = -3267,
    add = anchored(x, z);
  const steel = 0x344248,
    trim = 0x899597,
    brick = 0x884932;
  for (const side of [-1, 1]) {
    const end = z + side * 99;
    add(x + 50, 40, end, 308, 3.5, 4, steel);
    for (let i = 0; i <= 9; i++) {
      const u = x - 100 + i * 33;
      add(u, 20, end, 3.6, 40, 4.6, steel);
      add(u, 31, end, 27, 2.3, 2.7, steel, i % 2 ? 0.61 : -0.61, -3);
    }
    add(x, 22, end, 182, 43, 10, brick);
  }
  for (let i = 0; i < 4; i++) {
    add(x - 92, 18 + i * 6, z, 18, 5.8, 166, 0x223238);
    add(x - 92, 21 + i * 6, z, 20, 0.84, 168, 0xb3ac94);
  }
  for (let i = -6; i <= 6; i++) {
    add(x - 103, 19, z + i * 12, 5, 38, 4.1, brick);
    add(x - 103, 38, z + i * 12, 6, 1.5, 5, 0xbaaa90);
  }
  const height = (i: number) => 45 + 26 * (1 - (i / 10) ** 2);
  for (let i = -10; i < 10; i++) {
    const rise = height(i + 1) - height(i),
      mid = height(i) + rise / 2;
    const run = Math.hypot(10, rise) + 0.12,
      a = Math.atan2(rise, 10);
    const v = z + 10 * i + 5;
    for (const [offset, span] of [
      [-76, 53],
      [0, 98],
      [76, 53],
    ] as const) {
      const y = mid + (offset === 0 ? 4 : 0);
      add(x + offset, y, v, span, 2.9, run, 0x626f72, a, -1);
      add(x + offset, y - 0.48 * rise + 1.54, v - 4.8, span, 0.63, 0.86, trim);
    }
    for (const edge of [-103, -49, 103]) {
      const u = x + edge,
        drop = 7 + 8 * (1 - (i / 10) ** 2);
      add(u, mid, v, 1.9, 2.7, run, steel, a, -1);
      add(u, mid - drop, v, 1.7, 1.45, run, steel, a, -1);
      const dy = rise + (i % 2 ? drop : -drop);
      add(
        u,
        mid - drop / 2,
        v,
        1.24,
        1.25,
        Math.hypot(10, dy),
        steel,
        Math.atan2(dy, 10),
        -1,
      );
    }
  }
}
