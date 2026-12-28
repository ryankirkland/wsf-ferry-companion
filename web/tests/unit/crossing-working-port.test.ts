import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { expect, test } from "vitest";
import { boxes } from "@/app/crossing/boxes";
import { workingPort } from "@/app/crossing/workingPort";
import { ballpark } from "@/app/crossing/ballpark";

const yard = boxes();
workingPort(yard.anchored(20700, -4500));
ballpark(yard);
const parts = Array.from({ length: yard.data.length / 14 }, (_, i) =>
  yard.data.slice(14 * i, 14 * i + 14),
);

test("working waterfront fits the static instance budget", () => {
  expect(yard.data.every(Number.isFinite)).toBe(true);
  expect(parts.length).toBeLessThan(3000);
  expect(
    parts.filter((p) => p[9] !== 0 && p[10] === -6).length,
  ).toBeGreaterThan(0);
});

for (const [file, origin, scale] of [
  ["sound", 14000, 5],
  ["north-sound", 29000, 6.25],
] as const) {
  test(
    file + " places the freighter in water and stacks on the correct bank",
    () => {
      const land = gunzipSync(readFileSync("public/crossing/" + file + ".gz"));
      function dry(x: number, z: number) {
        const index =
          Math.floor((z + origin) / scale) * 6400 + Math.floor((x + 4000) / 5);
        return land[index]! > 63;
      }
      const containers = parts.filter((p) => p[10] === 19);
      const aboard = containers.filter((p) => p[1]! - p[4]! / 2 > 10);
      expect(aboard.length).toBeGreaterThan(60);
      for (const p of containers) {
        expect(dry(p[0]!, p[2]!), p.slice(0, 6).join(",")).toBe(
          !aboard.includes(p),
        );
      }
      const feet = parts.filter(
        (p) => p[6] === 0x49 / 255 && p[7] === 0x3e / 255 && p[8] === 0x37 / 255,
      );
      expect(feet.length).toBe(4 * (3 + 10 + 8));
      for (const p of feet)
        expect(dry(p[0]!, p[2]!), p.slice(0, 6).join(",")).toBe(true);
    },
  );
}
