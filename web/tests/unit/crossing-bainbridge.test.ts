import { expect, test } from "vitest";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { course, type Point } from "@/app/crossing/course";
import { bainbridge } from "@/app/crossing/routes";
import { sailings } from "@/app/crossing/live";
import { fleet } from "@/app/crossing/fleet";
import route from "@/app/crossing/bainbridge/course.json";
import type { VesselFix } from "@/lib/data/types";

const line = () =>
  course(route as Point[], bainbridge.seconds, bainbridge.westbound);
const west: VesselFix = {
  id: 37,
  name: "Wenatchee",
  lat: 47.600767,
  lon: -122.445712,
  heading: 265,
  speed: 13.1,
  state: "underway",
  insvc: true,
  age_s: 5,
  dep: 7,
  arr: 3,
  routes: ["sea-bi"],
  pos: 1,
  left: null,
  eta: null,
  eta_basis: null,
  sched: null,
};
const east: VesselFix = {
  ...west,
  id: 32,
  name: "Tacoma",
  dep: 3,
  arr: 7,
  lat: 47.622478,
  lon: -122.509103,
  state: "docked",
};
const now = Date.parse("2026-12-27T23:24:49Z");
function read(...vessels: VesselFix[]) {
  return sailings(
    line(),
    {
      snapshot: { v: 1, generated_at: new Date(now).toISOString(), vessels },
      lastGoodAt: now,
      feedState: "live",
    },
    now,
    3,
  );
}
test("Bainbridge selects the underway westbound sailing and keeps its open-water position", () => {
  const list = read(
    east,
    { ...west, arr: 4 },
    west,
    { ...east, arr: null, routes: ["sea-br"] },
    { ...west, age_s: 310 },
  );
  expect(list.map((v) => v.id)).toEqual([37, 32]);
  const track = line(),
    fix = list[0]!;
  track.orient(fix);
  const time = track.secondsAt(fix.distance),
    b = track.at(time);
  expect(b.dx).toBeLessThan(0);
  expect(b.x).toBeCloseTo((west.lon + 122.625) * 75250, 1);
  expect(b.z).toBeCloseTo((47.562 - west.lat) * 111180, 1);
  expect(track.past(time, 5).x).toBeGreaterThan(b.x);
  track.orient(list[1]!);
  expect(track.at(0).dx).toBeGreaterThan(0);
  expect(track.at(0).speed).toBe(0);
  expect(read({ ...east, arr: null })).toHaveLength(1);
  expect(read({ ...west, dep: 7, arr: null })).toHaveLength(0);
});
test("the Jumbo Mark II stays in water on the simulated route from Colman to Eagle Harbor", () => {
  const track = line();
  track.orient(undefined, fleet["jumbo-mark-ii"].longitudinal);
  const land = gunzipSync(readFileSync("public/crossing/sound.gz"));
  let gap = Infinity;
  for (let t = 0; t <= 2100; t += 2) {
    const b = track.at(t);
    for (const u of [-63, 0, 63]) {
      const i = Math.floor((4000 + b.x + u * b.dx) / 5),
        j = Math.floor((14000 + b.z + u * b.dz) / 5);
      gap = Math.min(gap, (64 - land[j * 6400 + i]!) * 5);
    }
    expect(track.secondsAt(b.s)).toBeCloseTo(t);
  }
  expect(gap).toBeGreaterThanOrEqual(15);
  expect(track.at(0).x).toBeGreaterThan(21380);
  expect(track.at(2100).x).toBeLessThan(8770);
});
