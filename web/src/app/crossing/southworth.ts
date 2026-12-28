import type { boxes } from "./boxes";

type Add = ReturnType<typeof boxes>["add"];
const timber = 0x534437,
  zinc = 0xb3bdbb,
  yellow = 0xf4be4c,
  blue = 0x34475e,
  white = 0xebeae1;

// The existing waiting room is on piles beside the transfer span. Its
// square white roof and dark fascia are prominent on the approach from sea.
function waitingRoom(add: Add) {
  add(-50, 3.12, 19.5, 20, 0.9, 18, 0x978e7e);
  for (let u = -59; u <= -41; u += 3) {
    add(u, 2.43, 19.5, 0.56, 0.55, 18, timber);
    for (let v = 11; v <= 28; v += 3.4) {
      add(u, 0.38, v, 0.53, 4.4, 0.53, timber);
      add(u, 0.1, v, 0.56, 1.12, 0.56, 0x302f2a);
    }
  }
  for (const u of [-59.8, -40.2]) {
    for (const y of [4.14, 4.72]) add(u, y, 19.5, 0.1, 0.1, 18, zinc);
    for (let v = 10.5; v <= 28.5; v += 3)
      add(u, 4.15, v, 0.11, 1.2, 0.11, zinc);
  }
  for (const y of [4.14, 4.72]) add(-50, y, 28.4, 20, 0.1, 0.1, zinc);
  for (let u = -58; u <= -42; u += 2) add(u, 4.15, 28.4, 0.11, 1.2, 0.11, zinc);

  // Keep the arcade open along the lane side of the room.
  add(-50, 5.42, 20, 15, 3.7, 13.6, 0xdcdad0);
  add(-50, 7.39, 19.2, 17.2, 0.6, 16.7, blue);
  add(-50, 7.75, 19.2, 17.3, 0.14, 16.8, white);
  for (const u of [-58.5, -41.5]) add(u, 7.91, 19.2, 0.16, 0.23, 16.7, zinc);
  for (const v of [10.9, 27.5]) add(-50, 7.91, v, 17.3, 0.23, 0.16, zinc);
  for (const v of [18, 23, 25]) {
    add(-55, 8.14, v, 0.38, 0.7, 0.38, 0x7a7873);
    add(-55, 8.52, v, 0.62, 0.12, 0.62, zinc);
  }
  add(-44.9, 7.96, 18, 3.4, 0.32, 4.3, 0xa5a297);
  for (const u of [-57.5, -42.5]) {
    for (let v = 17; v <= 25.4; v += 2.8) {
      add(u, 5.78, v, 0.16, 1.69, 2.62, blue);
      add(u, 5.78, v, 0.2, 1.47, 2.42, 0x263c47);
    }
    add(u, 4.91, 21.2, 0.36, 0.14, 11.3, zinc);
  }
  for (let u = -57; u <= -43; u += 3.5) {
    add(u, 5.41, 11.23, 0.17, 3.7, 0.17, blue);
    add(u, 5.74, 26.8, 2.47, 1.6, 0.16, 0x2d4954);
  }
  for (const u of [-54, -46]) {
    add(u, 5, 13.17, 2.68, 2.86, 0.16, blue);
    for (const side of [-1, 1])
      add(u + side * 0.64, 5.22, 13.07, 1.11, 2.04, 0.09, 0x49646b);
  }
}

export function southworth(add: Add) {
  waitingRoom(add);
  // Walk-ons follow the painted curb to a gate beside the loading lanes.
  add(-98, 3.64, 8.94, 116, 0.16, 3.08, 0xaaa69b);
  add(-101, 3.78, 7.42, 110, 0.32, 0.28, yellow);
  for (const y of [4.27, 4.86]) add(-108, y, 10.32, 96, 0.12, 0.14, zinc);
  for (let u = -156; u <= -60; u += 3) {
    add(u, 4.24, 10.32, 0.14, 1.3, 0.14, zinc);
    add(u, 0.49, 9.96, 0.49, 4.93, 0.49, timber);
    if ((u + 150) % 24 === 0) {
      add(u, 7.47, 10.32, 0.19, 7.68, 0.19, blue);
      add(u, 11.3, 9.43, 0.56, 0.24, 1.97, zinc);
    }
  }
  for (const v of [7.47, 10.34]) {
    add(-44, 5.12, v, 0.2, 3.03, 0.2, blue);
    add(-44, 4.1, v, 0.35, 0.96, 0.35, yellow);
  }
  add(-44, 6.56, 8.91, 0.34, 0.73, 3.36, blue);
  add(-44, 6.97, 8.91, 0.51, 0.12, 3.54, zinc);
  add(-44, 4.35, 8.91, 0.14, 0.18, 2.8, white);
  for (const v of [7.91, 8.91, 9.91])
    add(-44, 4.35, v, 0.16, 0.2, 0.38, 0xca5036);

  // Two files of vehicles wait short of the stop bars. Leave the other
  // half of the trestle clear for unloading.
  const paint = [0xeeeae0, 0xaab3b9, 0x34444e, 0x9f4536, 0xedece9];
  for (const lane of [0, 1]) {
    const v = 1.77 + lane * 3.54;
    add(-68, 3.58, v, 0.44, 0.05, 3.29, white);
    for (let i = 0; i < 11 - lane * 3; i++) {
      const u = -72 - i * 7.08 - Math.sin(i * 4 + lane) * 0.51;
      const color = paint[(i * 3 + lane * 2) % paint.length]!;
      add(u, 4.14, v, 4.68, 0.8, 1.85, color);
      add(u - 0.19, 4.83, v, 3.08, 0.64, 1.72, 0x28343c, 0, 0, 0.22);
      add(u - 0.19, 5.18, v, 2.43, 0.1, 1.37, color);
      for (const side of [-1, 1]) {
        add(u + side * 1.46, 3.86, v, 0.63, 0.62, 1.91, 0x242522);
        add(u + 2.35, 4.22, v + side * 0.61, 0.1, 0.18, 0.43, white);
      }
    }
  }
}
