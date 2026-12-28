import { expect, test } from "vitest";
import { fastFerryMesh } from "@/app/crossing/fastFleet";
import { fastFerries } from "@/lib/data/fast-ferries";

test.each(fastFerries)(
  "$name is centered, at published scale, with two submerged hulls",
  (boat) => {
    const vertices = fastFerryMesh(boat);
    expect(vertices.length % 30).toBe(0);
    expect(vertices.every(Number.isFinite)).toBe(true);
    const x: number[] = [],
      z: number[] = [],
      submerged: number[] = [];
    let normalError = 0;
    for (let i = 0; i < vertices.length; i += 10) {
      x.push(vertices[i]!);
      z.push(vertices[i + 2]!);
      if (vertices[i + 1]! < 0) submerged.push(vertices[i]!);
      const length = Math.hypot(vertices[i + 3]!, vertices[i + 4]!, vertices[i + 5]!);
      normalError = Math.max(normalError, Math.abs(length - 1));
    }
    expect(normalError).toBeLessThan(0.00001);
    expect(Math.min(...x)).toBeCloseTo(-boat.beamM / 2, 5);
    expect(Math.max(...x)).toBeCloseTo(boat.beamM / 2, 5);
    expect(Math.min(...z)).toBeCloseTo(-boat.lengthM / 2, 5);
    expect(Math.max(...z)).toBeCloseTo(boat.lengthM / 2, 5);
    expect(submerged.some((v) => v < 0)).toBe(true);
    expect(submerged.some((v) => v > 0)).toBe(true);
    expect(submerged.every((v) => Math.abs(v) > 1)).toBe(true);
  },
);
