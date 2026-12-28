import { expect, test } from "vitest";
import { boxes } from "@/app/crossing/boxes";
import { floorRise, shoreHome } from "@/app/crossing/shoreHomes";

test("house walls, projecting bays and porches share their footing on sloping lots", () => {
  for (const [x, z, w, d] of [
    [5813, -4698, 38, 23],
    [5861, -4727, 33, 27],
    [5862, -4801, 22, 26],
  ] as const) {
    const yard = boxes();
    const h = floorRise + 6.8;
    shoreHome(yard.anchored(x, z), x, z, w, d, h, 0xbebcb8, 1.2);
    const a = yard.data;
    const roof = 14;
    expect(a[roof + 1]! - a[roof + 4]! / 2).toBeLessThanOrEqual(h);
    expect(a[roof + 1]! + a[roof + 4]! / 2).toBeGreaterThan(h);
    for (let j = 0; j < a.length; j += 14) {
      expect(a.slice(j + 12, j + 14)).toEqual([x, z]);
      if (a[j + 10] === 1) expect(a[j + 1]! - a[j + 4]! / 2).toBeCloseTo(-6);
      if (a[j + 4] === 0.14) {
        const rail = a[j + 1]!;
        let supports = 0;
        for (
          let post = j + 28;
          post < a.length && a[post + 3] === 0.25;
          post += 28
        ) {
          expect(a[post + 1]! + a[post + 4]! / 2).toBeCloseTo(rail + 0.06);
          supports++;
        }
        expect(supports).toBeGreaterThanOrEqual(3);
      }
    }
  }
});

test("the porch rail clears the deep projecting bay on the 6957 lot", () => {
  const yard = boxes();
  const x = 6957,
    z = -4678,
    angle = 1.592;
  shoreHome(yard.anchored(x, z), x, z, 23, 43, 8.1, 0xdcdcdc, angle);
  const a = yard.data;
  let wall = 0,
    rails = 0;
  for (let i = 0; i < a.length; i += 14) {
    const v = Math.abs(
      -(a[i]! - x) * Math.sin(angle) + (a[i + 2]! - z) * Math.cos(angle),
    );
    if (a[i + 10] === 1) wall = Math.max(wall, v + a[i + 5]! / 2);
    if (a[i + 4] === 0.14) {
      expect(v - a[i + 5]! / 2 - wall).toBeGreaterThan(0.8);
      rails++;
    }
  }
  expect(rails).toBe(2);
});

test("fractional shoreline coordinates select a valid roof finish", () => {
  const colors = new Set<string>();
  for (let i = 0; i < 16; i++) {
    const yard = boxes();
    const x = 5813.25 + i;
    const z = -4698.375;
    shoreHome(yard.anchored(x, z), x, z, 38, 23, 8.2, 0xbebcb8, 1.2);
    const rgb = yard.data.slice(20, 23);
    expect(rgb).not.toEqual([0, 0, 0]);
    colors.add(rgb.join(","));
  }
  expect(colors.size).toBeGreaterThan(1);
});
