import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { test, expect } from "vitest";
import { PAIRS } from "@/lib/trip/pairs";
import { regionalLegs, regionalLeg, matchesLeg } from "@/lib/data/scenic";
import type { VesselFix } from "@/lib/data/types";
import { course } from "@/app/crossing/course";
import charts from "@/app/crossing/charts.json";
import { regionalRoute } from "@/app/crossing/routes";
import { sailings } from "@/app/crossing/live";
import { fleet } from "@/app/crossing/fleet";
import { readChart } from "@/app/crossing/readChart";

test("all scheduled WSF directions have one modelled crossing", () => {
  const pairs = regionalLegs.flatMap((l) => [l.slug, l.mate]);
  expect(
    [
      ...pairs,
      ...Object.keys(PAIRS).filter((k) => k.includes("seattle")),
    ].sort(),
  ).toEqual(Object.keys(PAIRS).sort());
});
const now = Date.parse("2026-12-27T23:31:05Z");
const fix: VesselFix = {
  id: 69,
  name: "Samish",
  lat: 48.507351,
  lon: -122.677,
  speed: 0,
  heading: 0,
  state: "docked",
  insvc: true,
  age_s: 10,
  dep: 1,
  arr: null,
  routes: ["ana-sj"],
  pos: null,
  left: null,
  eta: null,
  eta_basis: null,
  sched: null,
};
test("an ambiguous dock can be shown but a destination is never guessed underway", () => {
  const leg = regionalLeg(fix)!;
  expect(leg.region).toBe("ana-sj");
  expect(regionalLeg({ ...fix, state: "underway" })).toBeUndefined();
  expect(regionalLeg({ ...fix, routes: ["sea-bi"] })).toBeUndefined();
  expect(regionalLeg({ ...fix, state: "stale" })).toBeUndefined();
  expect(regionalLeg({ ...fix, insvc: false })).toBeUndefined();
  expect(regionalLeg({ ...fix, dep: 122 })).toBeUndefined();
  expect(
    regionalLeg({ ...fix, dep: 18, arr: 13, state: "underway" })?.slug,
  ).toBe("lopez-island-shaw-island");
  const { region, points } = readChart(leg);
  expect(
    sailings(
      course(points),
      {
        snapshot: {
          v: 1,
          generated_at: new Date(now).toISOString(),
          vessels: [fix],
        },
        lastGoodAt: now,
        feedState: "live",
      },
      now,
      regionalRoute(region),
    )[0],
  ).toMatchObject({ docked: true, awaitingDestination: true });
});

for (const code of Object.keys(charts)) {
  test(
    code +
      " both directions project to the same water and the longest hull clears the coast",
    () => {
      const land = gunzipSync(readFileSync("public/crossing/" + code + ".gz"));
      expect(land.length).toBe(6400 * 4800);
      for (const leg of regionalLegs.filter((l) => l.region === code)) {
        const { region, points } = readChart(leg);
        const line = regionalRoute(region);
        const track = course(points, line.seconds, false, land);
        for (const [x, z] of [points[0]!, points.at(-1)!]) {
          const asset =
            "public/crossing/roads-" +
            Math.round(x) +
            "-" +
            Math.round(z) +
            ".gz";
          expect(gunzipSync(readFileSync(asset)).length).toBe(1024 * 1024);
        }
        track.orient(undefined, fleet["jumbo-mark-ii"].longitudinal);
        let minimum = Infinity;
        for (let t = 0; t <= line.seconds; t += 2) {
          const b = track.at(t);
          for (const u of [-63, 0, 63]) {
            const i = Math.floor((4000 + b.x + u * b.dx) / 5),
              j = Math.floor((14000 + b.z + u * b.dz) / 5);
            minimum = Math.min(minimum, (64 - land[j * 6400 + i]!) * 5);
          }
        }
        expect(minimum, leg.slug).toBeGreaterThanOrEqual(15);
        expect(track.secondsAt(track.at(line.seconds).s)).toBeCloseTo(
          line.seconds,
        );
        const mid = track.at(line.seconds * 0.48);
        const boat = {
          ...fix,
          lon: region.lon + (mid.x - 12000) / region.mx,
          lat: region.lat - (mid.z + 2000) / 111180,
          state: "underway" as const,
          speed: 12,
          routes: [leg.region],
        };
        for (const reverse of [false, true]) {
          const vessel = {
            ...boat,
            dep: reverse ? leg.arr : leg.dep,
            arr: reverse ? leg.dep : leg.arr,
          };
          expect(regionalLegs.filter((l) => matchesLeg(vessel, l))).toEqual([
            leg,
          ]);
          const [report] = sailings(
            track,
            {
              snapshot: {
                v: 1,
                generated_at: new Date(now).toISOString(),
                vessels: [vessel],
              },
              lastGoodAt: now,
              feedState: "live",
            },
            now,
            line,
          );
          expect(report?.reverse).toBe(reverse);
          track.orient(report);
          const b = track.at(track.secondsAt(report!.distance));
          expect(Math.hypot(mid.x - b.x, mid.z - b.z)).toBeLessThan(12);
          expect(mid.dx * b.dx + mid.dz * b.dz).toBeCloseTo(
            reverse ? -1 : 1,
            1,
          );
        }
      }
    },
  );
}
