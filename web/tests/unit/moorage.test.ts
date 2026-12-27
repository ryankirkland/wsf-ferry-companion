import { expect, test } from "vitest";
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
