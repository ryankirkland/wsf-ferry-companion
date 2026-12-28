import { expect, test } from "vitest";
import { boxes } from "@/app/crossing/boxes";
import { guides } from "@/app/crossing/guides";
import { southworth } from "@/app/crossing/southworth";
import { frame } from "@/app/crossing/slip";

test("guide piles reach below the water and leave both slip mouths clear", () => {
  const yard = boxes();
  guides(yard.add, 1, true);
  guides(frame(yard.add, 0, 41, 0), 2, true);
  const lines = new Set<number>();
  for (let i = 0; i < yard.data.length; i += 14) {
    const [x, y, z, w, h, d] = yard.data.slice(i, i + 6) as [
      number,
      number,
      number,
      number,
      number,
      number,
    ];
    if (x - w / 2 < 0) continue;
    for (const center of [0, 41])
      expect(Math.abs(z - center) - d / 2).toBeGreaterThan(16);
    if (y - h / 2 < 0 && y + h / 2 > 3) lines.add(Math.round((z + 20.5) / 41));
  }
  expect([...lines]).toEqual([0, 1, 2]);
});

test("Southworth keeps walk-ons and waiting cars clear of the unloading lanes", () => {
  const yard = boxes();
  const plaza = boxes();
  southworth(yard.add, plaza.add, 57, 8);
  expect(plaza.data.length).toBeGreaterThan(0);
  let wheels = 0;
  for (let i = 0; i < yard.data.length; i += 14) {
    const z = yard.data[i + 2]!,
      d = yard.data[i + 5]!;
    expect(z - d / 2).toBeGreaterThan(0);
    if (yard.data[i + 1] === 3.86) {
      expect(z + d / 2).toBeLessThan(7);
      wheels++;
    }
  }
  expect(wheels).toBe(38);
});
