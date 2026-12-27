import { fleet, type Profile } from "./fleet";
import { type shipyard, surface } from "./shipyard";

type Yard = ReturnType<typeof shipyard>;
const ivory = 0xf4f3ea,
  steel = 0xb5bebd,
  green = 0x005b42,
  rubber = 0x20272b;

// Build a second enclosed promenade or a short raised machinery house.
// The slab, reveals and brows are separate so the frames cast shadows.
export function promenade(yard: Yard, p: Profile) {
  const { plate, rod } = yard;
  const high = p === fleet.super;
  const olympic = p === fleet.olympic;
  const mark = p === fleet["jumbo-mark-ii"];
  const island = p === fleet["kwa-di-tabil"];
  if (!high && !olympic && !mark && !island) return;
  const width = high ? 8.36 : olympic ? 6.57 : mark ? 5.87 : 4.62;
  const run = high ? 26.82 : olympic ? 11.95 : mark ? 9.38 : 8.15;
  const rise = p.roof - 0.14;
  const roof = 12.47 + rise;
  plate(0, 12.46 + rise / 2, 0, width * 2, rise, run * 2, ivory);
  plate(0, roof, 0, width * 2 + 0.54, 0.18, run * 2 + 0.49, green);
  plate(
    0,
    roof + 0.11,
    0,
    width * 2 + 0.36,
    0.066,
    run * 2 + 0.33,
    0xa4aca8,
    surface.roof,
  );
  const count = Math.round((run * p.longitudinal) / 1.91);
  const pitch = (run - 0.24) / count;
  for (const side of [-1, 1]) {
    const x = side * (width + 0.038);
    for (let i = -count; i < count; i++) {
      const station = (i + 0.5) * pitch;
      if (high && Math.abs(station) < 5.66) continue;
      if (Math.abs(station) < 4.1 || island) {
        for (let j = 0; j < 5; j++)
          plate(
            x,
            roof - 0.47 - j * 0.113,
            station,
            0.09,
            0.061,
            pitch - 0.28,
            0x657173,
          );
        continue;
      }
      const height = rise * 0.46;
      plate(
        x,
        roof - 0.36 - height / 2,
        station,
        0.082,
        height + 0.127,
        pitch - 0.121,
        0x394847,
      );
      plate(
        x + side * 0.05,
        roof - 0.36 - height / 2,
        station,
        0.028,
        height,
        pitch - 0.21,
        0x34515c,
        surface.tinted,
      );
      plate(
        x + side * 0.08,
        roof - 0.413 - height,
        station,
        0.138,
        0.065,
        pitch - 0.07,
        steel,
      );
      if (i % 3 === 0)
        plate(
          x + side * 0.067,
          roof - 0.36 - height / 2,
          station,
          0.042,
          height,
          0.04,
          steel,
        );
    }
    rod([x, roof - 0.184, -run], [x, roof - 0.184, run], 0.056, ivory, 8);
    for (let i = -count; i <= count; i++) {
      const z = i * pitch;
      rod([x, roof + 0.13, z], [x, roof + 0.99, z], 0.026, steel, 5);
    }
    for (let j = 0; j < 3; j++)
      rod(
        [x, roof + 0.38 + 0.302 * j, -run],
        [x, roof + 0.38 + 0.302 * j, run],
        0.032,
        steel,
        6,
      );
    if (high) {
      // Roof equipment displaced by the full-length upper saloon.
      for (const z of [-20, -11, 11, 20]) {
        const box = side * 3.54;
        plate(box, roof + 0.25, z, 3.43, 0.22, 4.39, 0x485552);
        plate(box, roof + 0.53, z, 3.32, 0.38, 4.27, ivory, 0, 3.09, 4.06);
        for (let j = -2; j <= 2; j++)
          plate(box, roof + 0.74, z + j * 0.68, 2.91, 0.082, 0.42, steel);
        rod(
          [side * 6.06, roof + 0.27, z - 2.3],
          [side * 6.06, roof + 0.27, z + 2.3],
          0.121,
          steel,
          10,
        );
      }
    }
    // Service access and handrails at the ends of the raised deck.
    const end = side * (run + 0.05);
    plate(0, 12.48 + rise * 0.42, end, 1.26, rise * 0.84, 0.094, steel);
    plate(0, 12.48 + rise * 0.6, end + side * 0.06, 0.75, 0.47, 0.04, rubber);
    for (const k of [-1, 1])
      rod(
        [k * 0.78, 12.56, end],
        [k * 0.78, roof - 0.13, end],
        0.038,
        green,
        8,
      );
  }
  return roof + 0.14;
}

export function uptake({ plate, rod }: Yard, p: Profile, base: number) {
  const depth = p.stack * 9.4;
  const height = p.stackHeight;
  const crown = base + 0.68 + height;
  plate(0, base + 0.342, 0, 9.95, 0.69, depth, green);
  plate(
    0,
    base + 0.68 + height / 2,
    0,
    9.9,
    height,
    depth,
    ivory,
    surface.funnel,
    8,
    depth * 0.76,
  );
  plate(
    0,
    crown + 0.26,
    0,
    8.08,
    0.53,
    depth * 0.77,
    rubber,
    0,
    7.77,
    depth * 0.71,
  );
  for (let j = 0; j < p.vents; j++) {
    const z = ((j + 0.5) / p.vents - 0.5) * depth * 0.74;
    const r = Math.min(0.73, (0.29 * depth) / p.vents);
    const top =
      crown +
      (p === fleet.super ? 0.62 : p === fleet["jumbo-mark-ii"] ? 2.21 : 1.58);
    rod([0, crown + 0.51, z], [0, top, z], r, 0x282d30, 20);
    for (const y of [crown + 0.53, top])
      rod([0, y, z], [0, y + 0.081, z], r + 0.047, 0x44484b, 20);
    rod([0, top + 0.08, z], [0, top + 0.096, z], r * 0.87, 0x070a0b, 20);
  }
  for (const side of [-1, 1]) {
    for (let j = 0; j < 6; j++) {
      const f = 0.14 + j * 0.084;
      plate(
        side * (4.98 - 0.95 * f),
        base + 0.68 + height * f,
        -depth * 0.27,
        0.12,
        0.087,
        depth * 0.17,
        0x344043,
      );
    }
    for (const end of [-1, 1]) {
      const x = side * 3.26,
        z = end * depth * 0.3;
      rod([x, crown + 0.51, z], [x, crown + 1.35, z], 0.037, steel);
      if (side > 0)
        rod([x, crown + 1.35, z], [-x, crown + 1.35, z], 0.042, steel);
    }
    if (p === fleet["jumbo-mark-ii"]) {
      if (side > 0) plate(0, crown + 1.02, 0, 8.91, 0.13, depth * 0.86, rubber);
      for (let j = -2; j <= 2; j++)
        plate(side * 4.04, crown + 0.77, j * 1.1, 0.12, 0.53, 0.11, steel);
    }
  }
}

// Preserve rigid bridge details and the original mast step, stretching
// only the white pedestal below the windows.
export function raiseBridge(vertices: number[], start: number, rise: number) {
  if (!rise) return;
  for (let i = start; i < vertices.length; i += 10) {
    const y = vertices[i + 1]!;
    vertices[i + 1] = y + rise * Math.min(1, Math.max(0, (y - 12.48) / 1.61));
  }
}

// Outboard bridge walks, braces and lights. The walk stays above the
// observation deck so a rider can still look back underneath it.
export function bridgeWalk({ plate, rod }: Yard, p: Profile, end: number) {
  const olympic = p === fleet.olympic;
  const small = p === fleet["kwa-di-tabil"];
  const jumbo = p === fleet["jumbo-mark-ii"] || p === fleet.jumbo;
  if (!olympic && !small && !jumbo && p !== fleet.super) return;
  const span = olympic ? 7.17 : small ? 5.37 : jumbo ? 6.3 : 5.54;
  const y = 14.09 + p.bridge,
    z = end * 30;
  const reach = olympic ? 3.56 : 3.16;
  plate(0, y - 0.077, z, span * 2, 0.175, 2 * reach, ivory);
  for (const side of [-1, 1]) {
    const x = side * span;
    plate(x, y - 0.09, z, 0.083, 0.243, reach * 2, green);
    for (const k of [-1, 1]) {
      const edge = z + k * reach;
      rod(
        [side * 3.9, 12.36, z + k * 2.16],
        [x, y - 0.1, edge],
        0.108,
        ivory,
        10,
      );
      rod(
        [side * 3.93, 12.41, z + k * 2.17],
        [side * (span - 0.21), y - 0.14, z],
        0.084,
        steel,
        8,
      );
      plate(
        (side * (span + 4.34)) / 2,
        y - 0.091,
        edge,
        span - 4.34,
        0.17,
        0.088,
        green,
      );
      for (const h of [0.46, 0.73, 1.01])
        rod(
          [side * 4.43, y + h, edge],
          [x, y + h, edge],
          0.031,
          h === 1.01 ? green : ivory,
          8,
        );
    }
    for (let j = -3; j <= 3; j++)
      rod(
        [x, y, z + (j * reach) / 3],
        [x, y + 1.01, z + (j * reach) / 3],
        0.032,
        ivory,
        6,
      );
    for (const h of [0.46, 0.73, 1.01])
      rod(
        [x, y + h, z - reach],
        [x, y + h, z + reach],
        0.038,
        h === 1.01 ? green : ivory,
        8,
      );
    // Navigation repeater and glazed windscreen on the forward wing.
    const stand = side * (span - 0.6);
    plate(stand, y + 0.47, z + end * 1.8, 0.54, 0.94, 0.43, steel);
    plate(stand, y + 1, z + end * 1.8, 0.69, 0.16, 0.6, rubber);
    if (olympic) {
      plate(
        side * 5.68,
        y + 0.51,
        z + end * 3.46,
        2.25,
        0.94,
        0.085,
        0x31555d,
        surface.tinted,
      );
      for (let j = 0; j < 4; j++)
        rod(
          [side * (4.55 + j * 0.75), y, z + end * 3.51],
          [side * (4.55 + j * 0.75), y + 1.04, z + end * 3.51],
          0.046,
          ivory,
        );
      if (side > 0)
        plate(0, y + 2.23, z, 11.45, 0.169, 8.11, green, 0, 10.94, 7.74);
    }
  }
}
