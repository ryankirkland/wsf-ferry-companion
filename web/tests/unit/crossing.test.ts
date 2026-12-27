import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { expect, test } from "vitest";
import { camera, shot, views } from "@/app/crossing/camera";
import { course, duration, type Point } from "@/app/crossing/course";
import geography from "../../public/crossing/course.json";

const track = course(geography.points as Point[]);
const land = gunzipSync(readFileSync("public/crossing/sound.gz"));
test("Kitsap clears the coast throughout the eastbound sailing", () => {
  expect(track.length).toBeCloseTo(25270, -1);
  expect(land.length).toBe(6400 * 4800);
  let closest = Infinity;
  let last = -1;
  for (let t = 0; t <= duration; t += 1) {
    const { x, z, s, dx, dz, speed } = track.at(t);
    if (!(s > last && speed <= 8.24 && Math.abs(Math.hypot(dx, dz) - 1) < 1e-6))
      throw Error("Invalid motion at " + t);
    last = s;
    const index =
      Math.floor((z + 14000) / 5) * 6400 + Math.floor((x + 4000) / 5);
    closest = Math.min(closest, (64 - land[index]!) * 5);
  }
  expect(closest).toBeGreaterThan(12);
  expect(track.at(0).speed).toBe(0);
  expect(track.at(duration).speed).toBe(0);
  expect(track.at(duration).x).toBeGreaterThan(21300);
});
test("all five cameras remain finite and shore shots retain a fixed eye", () => {
  for (let t = 0; t < duration; t += 120) {
    for (let i = 0; i < views.length; i++) {
      const eye = camera(track, land, t, 0, i);
      expect(Object.values(eye).every(Number.isFinite)).toBe(true);
      if (i === 4) {
        const later = camera(track, land, t + 119, 1, i);
        expect([eye.x, eye.z]).toEqual([later.x, later.z]);
      }
    }
    expect(shot(t, -1).fade).toBe(0);
    expect(shot(t + 60, -1).fade).toBe(1);
  }
});
