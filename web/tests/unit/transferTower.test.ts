import { expect, test } from "vitest";
import { boxes } from "@/app/crossing/boxes";
import { transferTower } from "@/app/crossing/transferTower";

test("both cable runs on each side clear the overhead platform", () => {
  const { data, add } = boxes();
  transferTower(add, 0, 1);
  let runs = 0;
  for (let i = 0; i < data.length; i += 14) {
    if (data[i + 4]! < 11) continue;
    runs++;
    const x = data[i]!,
      z = data[i + 2]!;
    for (let j = 0; j < data.length; j += 14) {
      if (data[j + 10] !== 0 || data[j + 1]! < 14 || data[j + 1]! > 15.1)
        continue;
      if (Math.abs(x - data[j]!) < data[j + 3]! / 2 + 0.035)
        expect(Math.abs(z - data[j + 2]!)).toBeGreaterThan(
          data[j + 5]! / 2 + 0.035,
        );
    }
  }
  expect(runs).toBe(8);
});

test("the lift leaves the two vehicle lanes clear", () => {
  const { data, add } = boxes();
  transferTower(add, 0, 1);
  for (let i = 0; i < data.length; i += 14) {
    const y = data[i + 1]!,
      h = data[i + 4]!,
      d = data[i + 5]!;
    const angle = data[i + 10] === -1 ? data[i + 9]! : 0;
    const halfHeight =
      (Math.abs(Math.cos(angle)) * h + Math.abs(Math.sin(angle)) * d) / 2;
    if (y - halfHeight > 9 || y + halfHeight < 3.65) continue;
    const halfWidth =
      (Math.abs(Math.cos(angle)) * d + Math.abs(Math.sin(angle)) * h) / 2;
    expect(Math.abs(data[i + 2]!) - halfWidth).toBeGreaterThan(6.9);
  }
});
