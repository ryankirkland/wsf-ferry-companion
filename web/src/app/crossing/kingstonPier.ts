import type { boxes } from "./boxes";
import type { berth } from "./regionalPorts";
import { frame } from "./slip";

type Place = ReturnType<typeof frame>;
const zinc = 0xc7cecc,
  iron = 0x36444a,
  timber = 0x735e48,
  yellow = 0xf3b737;

// Kingston's enclosed waiting room stands on piles inland of the sloping
// aluminum gangway. The boarding float itself is open to the sky.
// https://jayray.com/work/kitsap-transit/
export function kingstonPier(
  district: ReturnType<typeof boxes>,
  dock: ReturnType<typeof berth>,
) {
  const { x, z, angle, c, s } = dock;
  const add = district.anchored(x, z);
  const pier = frame(add, x, z, angle);
  // The track starts at the stern. Put the 40 m float between stations
  // 0 and 40, with its landward end at local u = -19.
  const place: Place = (u, ...rest) => pier(u + 19, ...rest);
  // Turn at the head of the waiting room to follow the south side of
  // the WSF queue toward shore. Keep the whole pier on one elevation.
  function approach(u: number, v: number, run: number, offset: number) {
    const walk = frame(
      add,
      x + u * c - v * s,
      z + u * s + v * c,
      angle - Math.atan2(offset, run),
    );
    walkway(walk, Math.hypot(run, offset));
  }
  approach(-95, 12, 106, 79);
  pier(-201, 3.61, 91, 5.3, 0.64, 5.3, 0x8a725a);
  approach(-201, 91, 66, 9);
  waitingRoom(place);
  gangway(place);
  boardingFloat(place);
}

function walkway(walk: Place, length: number) {
  walk(-length / 2, 3.63, 0, length, 0.52, 3.8, 0x8a725a);
  for (const side of [-1, 1]) {
    for (const height of [4.28, 4.66, 5.03])
      walk(-length / 2, height, side * 1.78, length, 0.115, 0.15, timber);
    for (let u = -2; u >= -length; u -= 4) {
      walk(u, 4.42, side * 1.78, 0.15, 1.22, 0.15, 0xa08a6e);
      if (u % 8 === -2) walk(u, 1.2, side * 1.48, 0.46, 5, 0.46, 0x544638);
    }
  }
  for (let u = -6; u >= -length; u -= 24) {
    walk(u, 5.93, 1.7, 0.16, 4.15, 0.16, iron);
    walk(u, 7.94, 1.07, 0.35, 0.26, 1.45, iron);
    walk(u, 7.8, 0.66, 0.32, 0.05, 0.59, 0xffefc8);
  }
}

function waitingRoom(place: Place) {
  place(-83, 3.59, 12, 62, 0.64, 5.3, 0x848785);
  // Set the glazed doors back inside the gables, leaving a sheltered
  // landing at each end and a continuous threshold onto the ramp.
  place(-83, 5.69, 12, 59, 3.56, 4.65, 0x566270);
  for (const end of [-1, 1]) {
    const face = -83 + end * 31;
    const door = face - end * 1.46;
    place(face - end * 0.75, 7.03, 12, 1.5, 0.88, 4.65, 0x566270);
    place(door, 5.25, 12, 0.12, 2.68, 2.8, zinc);
    place(door + end * 0.09, 5.37, 12, 0.09, 2.17, 2.56, 0x73949c);
    place(door + end * 0.15, 5.37, 12, 0.08, 2.2, 0.12, zinc);
    place(door + end * 0.16, 4.96, 12, 0.1, 0.13, 2.62, zinc);
    place(face - end * 0.45, 6.54, 12, 0.28, 0.1, 1.45, 0xffebbe);
    place(face + end * 0.06, 6.72, 12, 0.16, 0.19, 3.2, zinc);
    for (const side of [-1, 1]) {
      place(
        face - end * 0.75,
        5.25,
        12 + side * 1.91,
        1.5,
        2.68,
        0.83,
        0x566270,
      );
      place(face + end * 0.05, 5.25, 12 + side * 1.51, 0.16, 2.68, 0.16, zinc);
    }
  }
  place(-83, 7.85, 12, 63, 0.17, 0.26, zinc);
  for (const side of [-1, 1]) {
    place(
      -83,
      7.62,
      12 + side * 1.34,
      63,
      0.16,
      2.72,
      0x9baeb6,
      -side * 0.16,
      -1,
    );
    place(-83, 7.38, 12 + side * 2.63, 63, 0.18, 0.16, zinc);
    for (let u = -113; u <= -53; u += 2)
      place(
        u,
        7.72,
        12 + side * 1.34,
        0.065,
        0.07,
        2.72,
        zinc,
        -side * 0.16,
        -1,
      );
    const v = 12 + side * 2.34;
    place(-83, 4.12, v, 62, 0.4, 0.11, iron);
    // Picture windows in the seating bays, narrower pairs at the doors.
    // Vary the reflected shore and sky across the bank of glass.
    const glass = [0x425c67, 0x65818a, 0x57717a, 0x344957, 0x4c6572];
    let pane = side + 1;
    for (const u of [-110, -103, -95, -87, -79, -71, -63, -56]) {
      const count = u === -110 || u === -56 ? 2 : 4;
      const width = 1.48 * count;
      place(u, 5.95, v, width + 0.14, 1.85, 0.13, zinc);
      place(u, 5.04, v + side * 0.08, width + 0.28, 0.12, 0.24, zinc);
      for (let i = 0; i < count; i++) {
        const center = u - width / 2 + 1.48 * i + 0.74;
        place(
          center,
          5.95,
          v + side * 0.07,
          1.38,
          1.63,
          0.08,
          glass[pane++ % glass.length]!,
        );
      }
    }
    for (let u = -113; u <= -53; u += 12) {
      place(u, 1.17, 12 + side * 1.98, 0.65, 5.1, 0.65, timber);
      place(u, 3.18, 12 + side * 1.98, 0.94, 0.36, 1.02, 0x504a40);
    }
    for (let u = -107; u <= -59; u += 8) {
      place(u, 5.6, v, 0.15, 3.4, 0.15, 0x899495);
    }
  }
  for (const u of [-105, -84, -61]) {
    place(u, 8.02, 12, 1.22, 0.34, 0.84, iron);
    place(u, 8.23, 12, 1.46, 0.12, 1.08, zinc);
  }
}

function gangway(place: Place) {
  // From the 3.91 m pier deck to the 1.61 m float over eleven bays.
  const slope = -2.3 / 33;
  const pitch = Math.atan(slope);
  const span = Math.hypot(33, 2.3);
  place(-35.5, 2.63, 12, span, 0.26, 3.1, 0x9d9f98, pitch, -3);
  for (const v of [10.53, 13.47]) {
    for (const y of [2.8, 3.49, 4.23])
      place(-35.5, y, v, span, 0.11, 0.14, zinc, pitch, -3);
    for (let i = 0; i < 22; i++) {
      const rise = (i % 2 === 0 ? 1.43 : -1.43) + 1.5 * slope;
      const offset = 1.5 * i + 0.75;
      place(
        -52 + offset,
        4.665 + offset * slope,
        v,
        Math.hypot(1.5, rise),
        0.105,
        0.12,
        zinc,
        Math.atan2(rise, 1.5),
        -3,
      );
    }
  }
}

function boardingFloat(place: Place) {
  // Tidal staining on the pontoon and rubbing strips. Keep the
  // original fender clearance along the whole boarding face.
  place(1, 0.07, 11.4, 40.08, 0.56, 9.08, 0x333d34);
  // Fender face at 6.10 m clears the widest passenger boat (38 ft beam).
  place(1, 0.35, 11.4, 40, 1.84, 9, 0x484c4d);
  place(1, 1.44, 11.4, 40.1, 0.34, 9.2, 0xa39e90);
  for (const side of [-1, 1]) {
    const edge = 11.4 + side * 4.6;
    place(1, 1.62, edge - side * 0.27, 40, 0.04, 0.18, yellow);
    place(1, 1.17, edge, 40, 0.32, 0.28, timber);
    for (let i = -5; i <= 5; i++) {
      if (side < 0 && i === 0) continue;
      const u = 1 + 3.8 * i;
      place(u, 0.72, edge + side * 0.35, 0.48, 2.72, 0.7, 0x272c30);
      place(u, 0.08, edge + side * 0.33, 0.52, 0.59, 0.72, 0x363831);
      place(u, 2.09, edge + side * 0.35, 0.49, 0.06, 0.71, 0x514f4b);
    }
    for (const u of [-17, 19]) {
      const v = edge - side * 0.96;
      place(u, 2.42, v, 0.77, 7.92, 0.77, iron);
      place(u, 6.49, v, 0.82, 0.22, 0.82, zinc, 0, 0, 0.42);
      place(u, 1.72, v, 1.56, 0.22, 1.56, 0x657176);
      for (const direction of [-1, 1]) {
        place(u, 2, v + direction * 0.56, 1.42, 0.36, 0.31, 0x838c88);
        place(u + direction * 0.56, 2, v, 0.31, 0.36, 0.81, 0x575957);
      }
      place(u, 5.82, v, 0.8, 0.24, 0.8, 0xabb9b8);
    }
    for (const u of [-12, -5, 13]) {
      const v = edge - side * 0.71;
      place(u, 1.8, v, 0.32, 0.44, 0.32, iron);
      place(u, 2.03, v, 0.68, 0.12, 0.34, yellow);
    }
  }
  // Rescue ladder between two fenders on the open-water side.
  for (const u of [6.3, 7.1]) place(u, 1.05, 16.16, 0.12, 3.08, 0.36, yellow);
  for (let y = 0.25; y < 2.5; y += 0.39)
    place(6.7, y, 16.16, 0.8, 0.09, 0.15, zinc);
  // A red rescue equipment locker on the inside of the end rail.
  place(18.75, 2.44, 12.9, 0.48, 0.92, 1.03, 0xcb4b29);
  place(18.49, 2.47, 12.9, 0.05, 0.23, 0.66, 0xffecd3);
  // Utility cabinet on the marina edge, outside both queue rails.
  place(11, 2.38, 14.45, 3.2, 1.54, 1.06, 0x526368);
  place(11, 3.19, 14.45, 3.36, 0.11, 1.2, zinc);
  for (const side of [-1, 1]) {
    place(11 + side * 0.76, 2.39, 15, 1.45, 1.35, 0.08, 0x98a7a5);
    place(11 + side * 0.2, 2.38, 15.08, 0.08, 0.35, 0.09, iron);
  }
  // Turn the queue toward the side entry at track station 20.
  for (const v of [9.6, 13.2]) {
    const end = v === 9.6 ? -0.16 : 2.16;
    const span = end + 16;
    const bays = Math.ceil(span / 2);
    for (let i = 0; i <= bays; i++)
      place(end - (span * i) / bays, 2.17, v, 0.095, 1.13, 0.095, zinc);
    place(end, 2.17, 8.74, 0.18, 1.13, 0.18, yellow);
    for (const y of [2.12, 2.72]) {
      place(end - span / 2, y, v, span, 0.09, 0.09, zinc);
      place(end, y, (v + 8.74) / 2, 0.09, 0.09, v - 8.74, zinc);
    }
  }
  for (let v = 8.4; v <= 14.4; v += 2)
    place(19, 2.17, v, 0.095, 1.13, 0.095, zinc);
  for (const y of [2.12, 2.72]) place(19, y, 11.4, 0.09, 0.08, 7.3, zinc);
  boardingGate(place);
}

function boardingGate(place: Place) {
  // A short approach climbs toward the high cabin sill at station 20.
  // Its sliding tongue is housed below the tread while the boat is
  // moving. Even the rollers stay inboard of the fenders at v = 6.10.
  const heel = 8.74,
    toe = 6.37;
  const rise = 0.74,
    run = heel - toe;
  const pitch = -Math.atan2(rise, run);
  const length = Math.hypot(rise, run);
  const mid = (heel + toe) / 2,
    y = 1.61 + rise / 2;
  place(1, y - 0.06, mid, 2.28, 0.12, length, zinc, pitch, -1);
  place(1, y + 0.02, mid, 1.95, 0.045, length - 0.22, 0x596367, pitch, -1);
  place(1, y - 0.17, mid - 0.065, 1.97, 0.09, length, iron, pitch, -1);
  place(1, 2.2, toe - 0.08, 2.12, 0.14, 0.16, yellow);
  place(1, 1.64, heel + 0.08, 2.24, 0.06, 0.18, yellow);
  // Folding rails follow the ramp grade and meet the queue returns.
  for (const u of [-0.16, 2.16]) {
    place(u, y - 0.065, mid, 0.15, 0.24, length, iron, pitch, -1);
    for (const h of [0.52, 1.12])
      place(u, y + h, mid, 0.094, 0.09, length, zinc, pitch, -1);
    for (const t of [0.5, 1]) {
      const v = heel - run * t;
      place(u, 2.17 + rise * t, v, 0.1, 1.14, 0.1, zinc);
      place(u, 1.61 + rise * t, v, 0.18, 0.19, 0.18, yellow);
    }
    place(u, 1.89, 6.96, 0.23, 0.57, 0.26, iron);
    place(u, 2.83, heel, 0.15, 0.14, 0.15, 0xc64523);
  }
}
