import type { boxes } from "./boxes";
type Add = ReturnType<typeof boxes>["add"];

// Pier 53. Carry the promenade between Pier 54 and Colman Dock, over
// the coarse terrain cut in underWharf. Heights are relative to tide.
export function fireStation(add: Add) {
  const red = 0x9e3628,
    stone = 0xb1aca2,
    glass = 0x344956;
  add(21553, 3.12, -4674, 34, 0.84, 35, 0x989385);
  add(21566, 3.554, -4674, 2, 0.043, 34, 0x777a71);
  add(21553, 1.15, -4621.25, 38, 4.5, 70.5, 0x746f66);
  add(21553, 3.45, -4621.25, 38.1, 0.22, 70.5, 0xb5aea1);
  add(21583, 2.95, -4611, 22, 1.18, 50, 0xa9a79d);
  add(21578, 2.95, -4646.25, 12, 1.18, 20.5, 0xa9a79d);
  for (let j = 0; j < 7; j++) {
    add(21574, 3.552, -4651 + j * 10, 7, 0.035, 9.86, 0x95958a);
    add(21577.6, 3.58, -4651 + j * 10, 0.15, 0.046, 9.86, 0xddd4c1);
  }
  for (let i = 0; i < 14; i++) {
    const z = -4654 + i * 5;
    if (Math.abs(z + 4633) < 2.5) continue;
    add(21533.8, 1.6, z, 0.62, 4.2, 0.6, 0x62594d);
    add(21533.58, 3.35, z, 0.21, 0.53, 4.99, stone);
    add(21534, 4.02, z, 0.094, 1.14, 0.094, 0x505557);
  }
  for (const [a, b] of [
    [-4656.5, -4634.75],
    [-4631.25, -4586.5],
  ] as const) {
    add(21534, 4.56, (a + b) / 2, 0.108, 0.1, b - a, 0x42484b);
    for (const z of [a, b]) add(21534, 4.02, z, 0.094, 1.14, 0.094, 0x505557);
  }
  // Apparatus bays face Alaskan Way. The hose tower projects above
  // the low roof, with narrow glazing between the red vertical fins.
  add(21553, 7.3, -4622, 27, 7.5, 25, stone);
  add(21553, 11.2, -4622, 28, 0.39, 26, 0x515453);
  for (const side of [-1, 1]) {
    for (let j = 0; j < 5; j++) {
      add(
        21539.45,
        5.94 + j * 0.78,
        -4622 + side * 6,
        0.21,
        0.67,
        8,
        glass,
        0,
        2,
      );
      add(21542 + j * 5.55, 7.5, -4622 + side * 12.64, 0.46, 7.5, 0.37, stone);
    }
    add(21553, 8.72, -4622 + side * 12.55, 24, 2.23, 0.18, glass, 0, 2);
    add(21553, 10.56, -4622 + side * 12.76, 27.9, 0.43, 0.52, red);
    add(21539.18, 8.56, -4622 + side * 6, 0.42, 0.33, 9, red);
    add(21552, 11.63, -4622 + side * 6, 4, 0.74, 2.74, 0x898986);
  }
  add(21561, 14.8, -4631, 5, 22.5, 5.5, stone);
  for (const side of [-1, 1]) {
    add(21558.43, 18, -4631 + side * 1.2, 0.23, 14, 1.09, glass);
    add(21558.3, 18, -4631 + side * 1.98, 0.42, 14.5, 0.33, red);
  }
  add(21561, 26.22, -4631, 6, 0.4, 6.4, 0x555756);
  // Rotate the deck about its center, compensating for the small
  // sideways shift of the walking surface above that center.
  const run = 25,
    rise = 0.76,
    angle = Math.atan2(rise, run);
  const span = Math.hypot(run, rise);
  add(
    21521.5 + 0.17 * Math.sin(angle),
    3.18 - 0.17 * Math.cos(angle),
    -4633,
    span,
    0.34,
    3.4,
    0x8e8575,
    angle,
    -3,
  );
  for (const side of [-1, 1]) {
    const z = -4633 + side * 1.55;
    add(21521.5, 4.18, z, span, 0.13, 0.13, 0x626567, angle, -3);
    for (let j = 0; j <= 6; j++) {
      const f = j / 6;
      add(21509 + run * f, 3.3 + rise * f, z, 0.12, 1.04, 0.12, 0x626567);
    }
  }
}
