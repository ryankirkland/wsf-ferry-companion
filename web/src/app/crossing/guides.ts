import type { boxes } from "./boxes";

type Add = ReturnType<typeof boxes>["add"];
const wet = 0x232a28,
  iron = 0x41494a,
  zinc = 0xaab3ae,
  amber = 0xd8a542;

// Coordinates in metres from the transfer span. The shared guide between
// paired berths needs rubbing faces on both sides of its pile cap.
export function guides(add: Add, number: number, dual: boolean) {
  for (const side of number === 1 ? [-1, 1] : [1]) {
    wing(add, side);
    // Mirror the inner wing into the second slip along the shared line.
    if (number === 2) wing(add, -1);
    const shared = dual && number === 1 && side === 1;
    for (const [u, bays] of [
      [12, 5],
      [54, 3],
      [102, 2],
    ] as const) {
      const pitch = 3.1,
        length = bays * pitch + 1;
      const v = side * 20.5;
      const cap = u === 12 ? 4.5 : u === 54 ? 3.85 : 3.42;
      for (let j = 0; j <= bays; j++) {
        const x = u + (j - bays / 2) * pitch;
        for (const row of [-1, 1]) {
          const z = v + row * 1.48;
          add(
            x,
            cap / 2 - 1,
            z,
            0.87,
            cap + 2,
            0.87,
            (j + row) % 3 ? 0x584b40 : 0x67574b,
          );
          add(x, 0.04, z, 0.91, 1.55, 0.91, wet);
          if (j < bays) {
            const dy = cap - 1.6;
            add(
              x + pitch / 2,
              1 + dy / 2,
              z + row * 0.46,
              Math.hypot(pitch, dy),
              0.29,
              0.18,
              iron,
              (j % 2 ? 1 : -1) * Math.atan2(dy, pitch),
              -3,
            );
          }
        }
        add(x, cap - 0.33, v, 0.65, 0.47, 4.68, iron);
      }
      add(u, cap, v, length, 0.42, 4.55, 0x898377);
      for (const face of shared ? [-1, 1] : [-side]) {
        for (const y of [1.02, cap - 0.52])
          add(u, y, v + face * 2.34, length, 0.48, 0.4, iron);
        for (let k = 0; k <= 2 * bays; k++) {
          const x = u + ((k - bays) * pitch) / 2;
          const z = v + face * 2.84;
          add(
            x,
            cap / 2,
            z,
            0.83,
            cap + 0.55,
            0.6,
            k % 3 ? 0x393634 : 0x51483e,
          );
          add(x, 0.05, z, 0.85, 1.45, 0.63, wet);
        }
      }
      // Open maintenance rail, mooring bits and outer marker.
      for (const y of [0.69, 1.24])
        add(u, cap + y, v, length, 0.095, 0.1, zinc);
      for (let j = 0; j <= bays; j++)
        add(u + (j - bays / 2) * pitch, cap + 0.7, v, 0.11, 1.18, 0.11, zinc);
      for (const end of [-1, 1]) {
        const x = u + end * (length / 2 - 0.9);
        add(x, cap + 0.49, v + side, 0.52, 0.62, 0.52, iron);
        add(x, cap + 0.82, v + side, 0.8, 0.13, 0.7, amber);
      }
      if (u === 102) {
        add(u, cap + 1.59, v + side, 0.38, 2.8, 0.38, amber);
        add(u, cap + 3.1, v + side, 0.48, 0.4, 0.48, 0xefefdf);
      }
    }
  }
}

// Tie the inshore cap back to the transfer tower. Stop each wing
// short of the vessel envelope at the lip of the span.
function wing(add: Add, side: number) {
  const a = side * Math.atan2(11, 18);
  const l = Math.hypot(11, 18);
  for (const y of [1.3, 3.88]) add(-5, y, side * 14.75, l, 0.58, 1.38, iron, a);
  add(-5, 4.32, side * 14.75, l, 0.34, 1.86, 0x877c68, a);
  for (const y of [5, 5.59]) add(-5, y, side * 14.75, l, 0.1, 0.11, zinc, a);
  for (let i = 0; i <= 10; i++) {
    const x = -14 + i * 1.8,
      z = side * (9.25 + 1.1 * i);
    add(x, 1.24, z, 0.8, 6.08, 0.91, 0x574c3e, a);
    add(x, 0, z, 0.84, 1.64, 0.96, wet, a);
    add(x, 5.01, z, 0.12, 1.23, 0.12, zinc, a);
    add(x + 0.49, 2.28, z - side * 0.8, 0.94, 4.42, 0.41, 0x333536, a);
  }
}
