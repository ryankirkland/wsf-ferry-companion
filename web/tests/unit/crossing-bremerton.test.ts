import { expect, test } from "vitest";
import { boxes } from "@/app/crossing/boxes";
import { navalYard, navyPiers } from "@/app/crossing/navalYard";
import { navalShips } from "@/app/crossing/navalShips";
import { narrows } from "@/app/crossing/narrows";
import { olympicRidges } from "@/app/crossing/olympicRidges";

test("both Narrows decks join their mapped banks on a common sea datum", () => {
  const yard = boxes();
  narrows(yard.anchored(340, 270));
  const members = Array.from({ length: yard.data.length / 14 }, (_, i) =>
    yard.data.slice(i * 14, i * 14 + 14),
  );
  expect(members.length).toBeLessThan(300);
  expect(members.every((m) => m[12] === 340 && m[13] === 270)).toBe(true);
  const decks = members.filter((m) => m[3]! > 400 && m[4] === 1);
  expect(
    decks.map((m) => {
      const half = (m[3]! * Math.cos(m[11]!)) / 2;
      return [-1, 1].map((sign) => [
        Math.round(m[0]! + sign * half * Math.cos(m[9]!)),
        Math.round(m[2]! + sign * half * Math.sin(m[9]!)),
      ]);
    }),
  ).toEqual([
    [
      [147, -808],
      [580, -960],
    ],
    [
      [-589, -1765],
      [-477, -2282],
    ],
  ]);
});

test("The Brothers and Constance clear the foreground hills west of Bremerton", () => {
  const bytes = Buffer.from(olympicRidges, "base64");
  expect(bytes.length).toBe(5 * 1536);
  for (const bearing of [285, 300]) {
    const column = Math.round(
      ((((bearing - 270) * Math.PI) / 180 + 0.8) * 1535) / 2,
    );
    const crest = (row: number) =>
      Math.max(
        ...bytes.subarray(row * 1536 + column - 32, row * 1536 + column + 33),
      );
    expect(crest(2)).toBeGreaterThan(180);
    expect(crest(2)).toBeGreaterThan(Math.max(crest(3), crest(4)));
  }
});

test("naval scenery fits one static district batch and the tower reaches the skyline", () => {
  const yard = boxes();
  navalYard(yard.anchored(340, 270));
  expect(yard.data.length / 14).toBeLessThan(2000);
  expect(yard.data.every(Number.isFinite)).toBe(true);
  const members = Array.from({ length: yard.data.length / 14 }, (_, i) =>
    yard.data.slice(14 * i, 14 * i + 14),
  );
  expect(members.every((m) => m[12] === 340 && m[13] === 270)).toBe(true);
  const hammer = members.filter(
    (m) => Math.abs(m[0]! + 404) < 30 && Math.abs(m[2]! - 501) < 75,
  );
  expect(Math.max(...hammer.map((m) => m[1]! + m[4]! / 2))).toBeCloseTo(76, 0);
});

test("moored hulls leave clear water alongside each Navy pier", () => {
  const yard = boxes();
  navalShips(yard.anchored(340, 270));
  let waterline = 0;
  for (let i = 0; i < yard.data.length; i += 14) {
    const [x, y, z, length, height, beam] = yard.data.slice(i, i + 6) as [
      number,
      number,
      number,
      number,
      number,
      number,
    ];
    if (y - height / 2 > 0) continue;
    waterline++;
    for (const [cx, start, end, width] of navyPiers) {
      if (z + length / 2 < start || z - length / 2 > end) continue;
      expect(Math.abs(x - cx) - (beam + width) / 2).toBeGreaterThan(2);
    }
  }
  expect(waterline).toBeGreaterThanOrEqual(8);
});
