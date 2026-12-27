import { expect, test } from "vitest";
import { course, type Point } from "@/app/crossing/course";
import { advance, sailings } from "@/app/crossing/live";
import type { VesselFix } from "@/lib/data/types";
import route from "../../public/crossing/course.json";

const now = Date.parse("2026-12-27T20:04:19Z");
const vessel: VesselFix = {
  id: 74,
  name: "Chimacum",
  dep: 4,
  arr: 7,
  lat: 47.600493,
  lon: -122.350705,
  speed: 12,
  heading: 90,
  state: "underway",
  insvc: true,
  age_s: 9,
  routes: ["sea-br"],
  pos: null,
  left: null,
  eta: null,
  eta_basis: null,
  sched: null,
};
const track = course(route.points as Point[]);
function fixes(overrides: Partial<VesselFix> = {}, age = 0) {
  return sailings(
    track,
    {
      feedState: "live",
      lastGoodAt: now,
      snapshot: {
        v: 1,
        generated_at: new Date(now - age).toISOString(),
        vessels: [{ ...vessel, ...overrides }],
      },
    },
    now,
  );
}
test("both directions share a physical position, opposite bearings and a trailing wake", () => {
  const east = fixes()[0]!,
    west = fixes({ dep: 7, arr: 4 })[0]!;
  expect(east.distance).toBeGreaterThan(track.length - 1500);
  const t = track.secondsAt(east.distance);
  const a = track.at(t);
  const reverse = course(route.points as Point[]);
  reverse.orient(west);
  const u = reverse.secondsAt(west.distance),
    b = reverse.at(u);
  expect(a.x).toBeCloseTo(b.x);
  expect(a.z).toBeCloseTo(b.z);
  expect(a.dx).toBeCloseTo(-b.dx);
  expect(b.s - reverse.past(u, 5).s).toBeCloseTo(5 * west.speed);
  for (const time of [0, 14, 239, 240, 1800, 3430, 3600])
    expect(track.secondsAt(track.at(time).s)).toBeCloseTo(time);
});
test("rejects stale, off-route and non-service fixes, including ambiguous Seattle dockings", () => {
  for (const fix of [
    { state: "yard" },
    { state: "stale" },
    { age_s: 300 },
    { insvc: false },
    { arr: 3 },
    { lat: 0 },
    { lon: NaN },
    { dep: 7, arr: null, state: "docked", routes: ["sea-bi"] },
  ] as Partial<VesselFix>[])
    expect(fixes(fix)).toEqual([]);
  expect(fixes({}, 91000)).toEqual([]);
  expect(fixes({ age_s: 271 }, 30000)).toEqual([]);
  const dock = fixes({
    state: "docked",
    dep: 7,
    arr: null,
    lat: 47.602,
    lon: -122.34,
  })[0]!;
  expect(dock).toMatchObject({ reverse: true, distance: 0, speed: 0 });
  expect(advance(dock, now, 1, 18).distance).toBe(0);
});
test("dead reckoning stops after thirty seconds and corrects without reversing", () => {
  const fix = fixes()[0]!;
  const start = advance(fix, now, 0);
  expect(start.distance).toBeCloseTo(fix.distance + 9 * fix.speed);
  const end = advance(fix, now + 60000, 1);
  expect(end.distance).toBeCloseTo(fix.distance + 30 * fix.speed);
  expect(end.speed).toBe(0);
  expect(
    advance(fix, now, 1, start.distance + 80).distance,
  ).toBeGreaterThanOrEqual(start.distance + 80);
});
