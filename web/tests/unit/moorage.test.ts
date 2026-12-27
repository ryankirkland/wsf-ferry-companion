import { expect, test } from "vitest";
import { mooring } from "@/app/crossing/marina";
import { boxes } from "@/app/crossing/boxes";
import { marinaRows } from "@/app/crossing/marinaRows";
import { districts, inView } from "@/app/crossing/districts";

test("the marina retains every instance in the overhead and waterline views", () => {
  const yard = boxes();
  marinaRows(yard);
  const groups = districts(yard.data);
  expect(groups.length).toBe(1);
  const bounds = groups[0]!;
  expect(bounds.instances).toEqual(yard.data);
  for (let j = 0; j < yard.data.length; j += 14) {
    const dx = yard.data[j]! - bounds.x,
      dz = yard.data[j + 2]! - bounds.z;
    const extent = Math.hypot(yard.data[j + 3]!, yard.data[j + 5]!) / 2;
    if (Math.hypot(dx, dz) + extent > bounds.radius)
      throw Error("marina outside bounds");
  }
  const view = {
    x: 2000,
    z: 0,
    height: 30,
    forwardX: -1,
    forwardZ: 0,
    lensX: 0.7,
    lensY: 0.4,
    tilt: 0,
  };
  expect(inView(bounds, view)).toBe(true);
  expect(inView(bounds, { ...view, forwardX: 1 })).toBe(false);
  expect(inView(bounds, { ...view, forwardX: 0, forwardZ: 1 })).toBe(false);
});

test("a cell remains visible when either the main or reflected camera can see its edge", () => {
  const b = { x: 0, z: 0, height: 100, radius: 10 };
  const view = {
    x: -40,
    z: -31,
    forwardX: 0.8,
    forwardZ: 0,
    height: 6,
    tilt: 0.6,
    lensX: 0.2,
    lensY: 0.15,
  };
  expect(inView(b, view)).toBe(true);
  expect(inView(b, { ...view, height: -6, tilt: -0.6 })).toBe(true);
  expect(inView(b, { ...view, z: 100 })).toBe(false);
});

import { harbor } from "@/app/crossing/harbor";
import geography from "../../public/crossing/course.json";

test("the four marina walks clear the promenade piles and fenders", () => {
  const mainland = boxes(),
    floats = boxes();
  for (const block of geography.blocks) {
    const [x, z, w, d, , pier, angle] = block as [
      number,
      number,
      number,
      number,
      number,
      number,
      number,
    ];
    if (pier && x > 0 && x < 300 && z < 120)
      harbor(mainland.add, x, z, w, d, angle);
  }
  marinaRows(floats);
  const rows = floats.data,
    solids = mainland.data;
  let walks = 0;
  for (let i = 0; i < rows.length; i += 14) {
    if (rows[i + 5] !== 2.85 || rows[i + 3]! <= 120) continue;
    walks++;
    const c = Math.cos(rows[i + 9]!),
      s = Math.sin(rows[i + 9]!);
    for (let j = 0; j < solids.length; j += 14) {
      const y = solids[j + 1]!,
        w = solids[j + 3]!,
        h = solids[j + 4]!,
        d = solids[j + 5]!;
      if (Math.max(w, d) > 2 || h < 1 || y + h / 2 < 0.885 || y - h / 2 > 1.4)
        continue;
      const dx = solids[j]! - rows[i]!,
        dz = solids[j + 2]! - rows[i + 2]!,
        radius = Math.hypot(w, d) / 2;
      if (Math.abs(dx * c + dz * s) < rows[i + 3]! / 2 + radius)
        expect(
          Math.abs(dz * c - dx * s),
          `obstruction at ${solids[j]}, ${solids[j + 2]}`,
        ).toBeGreaterThan(1.425 + radius);
    }
  }
  expect(walks).toBe(4);
});

test("marina hulls and boot stripes meet at continuous bow sections", () => {
  const { data, add } = boxes();
  mooring(add, 0, 0, 0, 71);
  // Three longitudinal sections, each with hull, waterline and deck.
  for (const offset of [0, 14, 28]) {
    let end = 0;
    for (let section = 0; section < 3; section++) {
      const i = offset + 42 * section;
      const width = data[i + 5]!;
      const taper = data[i + 11]!;
      if (section > 0) {
        expect(width).toBeCloseTo(end);
        expect(data[i]! - data[i + 3]! / 2).toBeCloseTo(
          data[i - 42]! + data[i - 39]! / 2,
        );
        expect(taper).toBeLessThan(-1);
        expect(taper).toBeGreaterThan(-2);
      }
      end = width * (taper < -1 ? 2 + taper : 1);
    }
    expect(end).toBeLessThan(0.1 * data[offset + 5]!);
  }
});

test("cockpit floors meet the deck on launches and fishing boats", () => {
  const cabins = new Set<number>();
  for (let seed = 0; seed < 100; seed++) {
    const yard = boxes();
    mooring(yard.add, 0, 0, 0, seed);
    const parts = yard.data;
    const floor = 9 * 14;
    if (parts[floor + 4] !== 0.057) continue;
    cabins.add(parts[floor + 14 + 4]!);
    const deckTop = parts[29]! + 0.5 * parts[32]!;
    expect(parts[floor + 1]! - 0.5 * parts[floor + 4]!).toBeLessThanOrEqual(
      deckTop,
    );
    expect(parts[floor + 1]! + 0.5 * parts[floor + 4]!).toBeGreaterThan(
      deckTop,
    );
  }
  expect(cabins).toEqual(new Set([0.46, 1.25]));
});
