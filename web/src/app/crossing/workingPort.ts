import { harborIsland } from "./harborIsland";
import type { boxes } from "./boxes";
import { random } from "./gpu";

type Add = ReturnType<typeof boxes>["add"];
const rust = 0xb44930,
  cream = 0xd8d6c5,
  coal = 0x30353a;
const paint = [
  0x903f31, 0x345872, 0x963726, 0xbab8aa, 0x197471, 0x425164, 0xc87639,
  0x77372d,
];

// Local +x is inland. The wharf runs along +z. Keep everything on
// the tidal datum, including the waterside ends of the raised booms.
function berth(add: Add, x: number, z: number, yaw: number) {
  const c = Math.cos(yaw),
    s = Math.sin(yaw);
  return (
    u: number,
    y: number,
    v: number,
    w: number,
    h: number,
    d: number,
    color: number,
    pitch = 0,
    material = 0,
  ) =>
    add(
      x + c * u - s * v,
      y,
      z + s * u + c * v,
      w,
      h,
      d,
      color,
      yaw,
      pitch ? -6 : material,
      pitch,
    );
}
type Part = ReturnType<typeof berth>;

function gantry(
  part: Part,
  station: number,
  scale: number,
  lift: number,
  color: number,
) {
  function frame(
    u: number,
    h: number,
    v: number,
    w: number,
    y: number,
    d: number,
    paint = color,
    pitch = 0,
  ) {
    part(
      u * scale,
      3.8 + h * scale,
      station + v * scale,
      w * scale,
      y * scale,
      d * scale,
      paint,
      pitch,
    );
  }
  function bar(
    x: number,
    y: number,
    u: number,
    h: number,
    v: number,
    size: number,
    paint = color,
  ) {
    frame(
      (x + u) / 2,
      (y + h) / 2,
      v,
      Math.hypot(x - u, y - h) + 0.24,
      size,
      size,
      paint,
      Math.atan2(h - y, u - x),
    );
  }
  const end = 7 - 68 * Math.cos(lift),
    top = 49 + 68 * Math.sin(lift);
  for (const side of [-1, 1]) {
    const v = side * 8;
    for (const foot of [7, 38]) {
      frame(foot, 2, v, 5, 4, 12, 0x493e37);
      bar(foot, 3, foot === 7 ? 9 : 31, 49, v, 3.2);
    }
    frame(22, 16, v, 32, 2.4, 2.4);
    bar(9, 17, 31, 48, v, 1.45);
    bar(36, 17, 9, 48, v, 1.45);
    bar(9, 48, 13, 91, v, 2.6);
    bar(32, 48, 13, 91, v, 1.7);
    bar(13, 91, 69, 49, v, 0.92, coal);
    bar(13, 91, end, top, v, 0.79, coal);
    bar(13, 91, (end + 7) * 0.5, (top + 49) * 0.5, v, 0.66, coal);
    frame(39, 49, v, 65, 3.3, 2.6);
    bar(7, 49, end, top, v, 2.65);
  }
  for (const u of [7, 38]) frame(u, 16, 0, 3.3, 3.1, 21);
  frame(13, 92, 0, 4, 3, 20);
  part(
    end * scale,
    3.8 + (top + 2) * scale,
    station,
    1.55,
    1.35,
    1.55,
    0xff4432,
    0,
    20,
  );
  for (const v of [-9, 9])
    part(
      9 * scale,
      3.8 + 47 * scale,
      station + v * scale,
      3.1,
      1.4,
      1.9,
      0xffedbf,
      0,
      20,
    );
  part(13 * scale, 3.8 + 94 * scale, station, 1.6, 1.4, 1.6, 0xff5634, 0, 20);
  frame(end, top, 0, 3.4, 3.4, 18);
  // Lacing across the boom, service walkway, winch and lift ropes.
  for (let i = 1; i < 6; i++) {
    frame(
      7 + ((end - 7) * i) / 6,
      49 + ((top - 49) * i) / 6,
      0,
      1.16,
      0.86,
      16,
      color,
      -lift,
    );
  }
  if (scale < 1) {
    for (const v of [-6, 6]) {
      bar(6, 51, end, top + 1.7, v, 0.56, cream);
      bar(13, 90, 54, 51, v, 0.47, coal);
      frame(39, 51, v, 64, 0.6, 1.8, cream);
      frame(35, 28, v, 2.3, 40, 2.3, 0x6e6960);
      for (let j = 0; j < 5; j++) frame(35, 13 + j * 7, v, 5, 0.7, 5, cream);
    }
    frame(13, 84, 0, 4, 1.6, 17);
    frame(10, 62, 0, 4, 2, 18);
    frame(17, 22, 0, 17, 1.7, 18);
    frame(13, 90, 0, 5, 1, 22, cream);
  }
  const trolley = lift ? 17 : -28;
  for (const v of [-5, 5]) frame(trolley, 41, v, 0.54, 13, 0.54, coal);
  frame(trolley, 34, 0, 4, 1.6, 12, 0xc18a31);
  frame(53, 54, 0, 19, 8, 15, cream);
  frame(54, 59, 0, 21, 1.5, 16, 0x787978);
  frame(51, 55, -7.6, 13, 2, 0.4, coal);
  frame(trolley, 46, 0, 12, 3, 16, coal);
  frame(trolley - 2, 42, -6, 5, 5, 5, cream);
  frame(trolley - 2, 42.5, -8.6, 4, 2, 0.45, coal);
}

function freighter(part: Part, at: number, rand: () => number) {
  const hull = 0x223947;
  // Narrow the forward stations down to a raised stem.
  for (const [pos, beam, len] of [
    [-142, 9, 12],
    [-130, 24, 13],
    [-115, 38, 18],
    [19, 46, 251],
  ] as const) {
    part(-29, 5.8, at + pos, beam, 16, len, hull);
    part(-29, 1, at + pos, beam + 0.3, 4, len, 0x923f32);
    part(-29, 14, at + pos, beam + 0.4, 1, len, 0x777375);
  }
  for (let row = 0; row < 18; row++) {
    if (row === 13) continue;
    const z = at - 97 + row * 13;
    for (let i = 0; i < 4; i++) {
      const h = 2.6 * (3 + Math.floor(rand() * 4));
      part(
        -45.5 + i * 11,
        14.5 + h / 2,
        z,
        10.86,
        h,
        12.3,
        paint[Math.floor(rand() * paint.length)]!,
        0,
        19,
      );
    }
  }
  part(-29, 26, at + 72, 28, 23, 12, cream);
  for (let i = 0; i < 5; i++)
    part(-29, 22 + i * 3, at + 65.8, 24, 0.94, 0.6, coal);
  part(-29, 38, at + 72, 45, 4, 13, cream);
  part(-29, 38, at + 71, 45.4, 1.85, 13, 0x172e39);
  part(-29, 40.4, at + 72, 46, 0.9, 14, cream);
  part(-29, 46, at + 72, 1.4, 12, 1.4, cream);
  part(-29, 49, at + 72, 9, 1, 2, cream);
  part(-29, 25, at + 134, 12, 22, 10, rust);
  part(-29, 36, at + 134, 13, 5, 11, coal);
  part(-29, 21, at - 134, 1.2, 15, 1.2, cream);
}

export function workingPort(add: Add) {
  const rand = random(461805);
  // Mapped quay endpoints in the same metre grid as the ferries.
  const t46 = berth(add, 21441, -4119, Math.atan2(223, 865));
  // Cranes on opposite sides of the waterways face east. Their
  // stations run north from the southern ends of the quays.
  const t18 = berth(add, 20993, -1716, Math.PI);
  const t5 = berth(add, 19834, -1298, Math.PI);
  function quay(part: Part, length: number, depth: number) {
    part(depth / 2, 2, length / 2, depth, 3.6, length, 0x686963);
    part(0.2, 1, length / 2, 3, 6, length, 0x49453e);
    part(-1.35, 3.48, length / 2, 0.6, 1.05, length, 0xada79a);
    for (let i = 7; i < length; i += 18) {
      part(-2, 1, i, 1.7, 5.8, 3, 0x232529);
      part(0.4, 4.32, i, 1.4, 1.15, 1.65, 0xb47829);
    }
    for (let i = 38; i < length; i += 117) {
      const h = 32 + rand() * 6;
      part(94, 3.8 + h / 2, i, 0.93, h, 0.93, 0x525658);
      part(94, 4 + h, i, 4, 1.8, 5, 0xffedc2, 0, 20);
    }
  }
  quay(t46, 893, 148);
  quay(t18, 1350, 136);
  quay(t5, 882, 218);
  // Raise the parked booms. Keep the working ones over the ship.
  for (const z of [493, 602, 796])
    gantry(t46, z, 0.96, z === 796 ? 0.86 : 1.29, 0xbd5033);
  for (const z of [128, 340, 468, 574, 779, 942, 1049, 1130, 1240, 1320])
    gantry(
      t18,
      z,
      z > 1200 ? 0.98 : 1.08,
      z >= 942 && z <= 1130 ? 0 : 1.24,
      z > 850 ? rust : cream,
    );
  for (const z of [83, 186, 277, 380, 548, 642, 732, 829])
    gantry(t5, z, 1.21, z < 400 ? 1.36 : 1.13, cream);
  freighter(t18, 1042, rand);
  harborIsland(add);
  // Stacks are grouped into blocks with clear tractor aisles.
  for (const [part, length] of [
    [t18, 1350],
    [t5, 882],
    [t46, 893],
  ] as const) {
    for (let i = 0; i + 69 <= length; i += 98) {
      if (part === t46 && i < 380) continue;
      for (let j = 0; j < 6; j++) {
        const h = 2.6 * (1 + Math.floor(rand() * (part === t46 ? 2 : 5)));
        part(
          66 + Math.floor(j / 3) * 46,
          3.8 + h / 2,
          i + 12 + (j % 3) * 23,
          14.6,
          h,
          22,
          paint[Math.floor(rand() * paint.length)]!,
          0,
          19,
        );
      }
    }
  }
  // Continue the stack lanes into the inland part of the west yard.
  for (let i = 0; i < 9; i++) {
    for (let j = 0; j < 8; j++) {
      const h = 2.6 * (2 + Math.floor(rand() * 4));
      const u = 173 + i * 39,
        v = 797 - j * 83;
      t5(
        u,
        (u < 218 ? 3.8 : 2.8) + h / 2,
        v,
        23,
        h,
        62,
        paint[Math.floor(rand() * paint.length)]!,
        0,
        19,
      );
    }
    t5(173 + i * 39, 19, 850, 1.36, 33, 1.36, coal);
    t5(173 + i * 39, 36, 850, 4.6, 1.9, 5, 0xffebbd, 0, 20);
  }
  // Open breakbulk storage at the north end of Terminal 46.
  for (let i = 0; i < 9; i++) {
    const z = 38 + i * 39;
    const w = 7 + rand() * 9,
      len = 12 + rand() * 18;
    if (i === 2 || i === 6) continue;
    const u = 48 + rand() * 29;
    t46(u, 4.4, z, w, 1.2, len, 0x373c40);
    t46(u, 6, z, w * 0.97, 2, len - 0.5, i % 3 === 0 ? 0x87664e : 0xb1ac9d);
    for (let j = 0; j < len - 2; j += 4)
      t46(u, 6.22, z - len / 2 + 1 + j, w + 0.1, 2.1, 0.34, 0x64594c);
    if (i % 2 === 0) t46(u, 8.3, z, w * 0.76, 2.58, len * 0.8, 0xc9c6b9);
  }
  for (let i = 0; i < 12; i++) {
    const v = 55 + i * 5.6;
    t46(119, 5.96, v, 12, 3.2, 2.6, i % 4 === 0 ? 0x7c4238 : cream);
    t46(119, 4.2, v, 11, 1.1, 2.8, coal);
  }
  // Parked yellow terminal tractors with glazing, tyres and chassis.
  for (const v of [44, 50, 56, 137, 143, 262, 269, 275, 281, 334, 345]) {
    const u = 21 + rand() * 6;
    t46(u, 4.92, v, 6.7, 1.28, 3.4, 0xd69327);
    t46(u - 1.7, 6.52, v, 2.6, 2, 2.57, 0x34464c);
    t46(u - 1.7, 7.62, v, 2.92, 0.4, 2.9, 0xeaa736);
    for (const a of [-2, 2]) t46(u + a, 4.5, v, 1.5, 1.4, 3.63, coal);
  }
  // Stagger warehouse rooflines behind the wharf. Leave the stadium arches clear.
  for (const [u, v, w, d, h] of [
    [118, 219, 46, 117, 12],
    [125, 334, 34, 61, 9],
    [133, 574, 24, 84, 11],
  ] as const) {
    t46(u, 3.8 + h / 2, v, w, h, d, 0x8b9291);
    t46(u, 4 + h, v, w + 2, 1.1, d + 2, 0xb1b2ab);
    for (let j = -d / 2 + 7; j < d / 2; j += 12) {
      t46(u - w / 2, 7.1, v + j, 0.51, 6, 7, 0x424647);
      t46(u - w / 2, 10.6, v + j, 3, 0.56, 9, cream);
      t46(u - w / 2 - 1, 10.1, v + j, 1, 1.1, 4, 0xffc98c, 0, 20);
    }
    for (let j = -d / 2 + 13; j < d / 2; j += 24)
      t46(u, 5 + h, v + j, 8, 2.2, 6, 0x797d7c);
  }
}
