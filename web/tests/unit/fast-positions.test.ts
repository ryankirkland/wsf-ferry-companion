import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { fastFerries, fastFerryById } from "@/lib/data/fast-ferries";
import { fastPositions } from "@/lib/data/fast-positions";

const at = 1800000000;
const fix = { boat: "commander", lat: 47.56, lon: -122.62, at, route: "405", speed_kn: 30, bearing: 230 };
const doc = { v: 1, asOf: at, positions: [fix] };

test("seven local IDs, five designs, one profile and metric envelope per boat", () => {
  expect(fastFerryById.size).toBe(7);
  expect(new Set(fastFerries.map(b => b.profile)).size).toBe(5);
  expect(fastPositions({ ...doc, positions: fastFerries.map(b => ({ ...fix, boat: b.slug })) }, at * 1000)).toHaveLength(7);
  for (const b of fastFerries) {
    expect(b.id).toBeLessThan(0);
    expect(readFileSync("public" + b.profile, "utf8")).toContain("<svg");
    expect(b.lengthM).toBeCloseTo(b.lengthFt * 0.3048);
    expect(b.beamM).toBeCloseTo(b.beamFt * 0.3048);
  }
});

test("GPS time controls aging even when the feed keeps refreshing", () => {
  const read = (age: number) => fastPositions({ ...doc, asOf: at + age }, (at + age) * 1000);
  expect(read(150)?.[0]?.state).toBe("underway");
  expect(read(151)?.[0]?.state).toBe("stale");
  expect(read(301)).toEqual([]);
  expect(fastPositions(doc, (at + 301) * 1000)).toBeNull();
  expect(fastPositions(null, at * 1000)).toBeNull();
});

test("keep newest valid fix and never infer an unknown route or speed", () => {
  const positions = [null, { ...fix, boat: "unknown" }, { ...fix, lat: 0 }, { ...fix, at: at + 90 },
    { ...fix, route: "999", speed_kn: -1, bearing: 999 }, { ...fix, at: at - 10 }];
  expect(fastPositions({ ...doc, positions }, at * 1000)).toMatchObject([
    { name: "Commander", insvc: false, fast: { at, speed: null, heading: null, service: undefined } },
  ]);
  expect(fastPositions(doc, at * 1000)?.[0]?.fast?.service?.slug).toBe("seattle-southworth");
});

test("directional service IDs map to the same crossing without guessing a berth", () => {
  const crossing = (route: string | null) =>
    fastPositions({ ...doc, positions: [{ ...fix, route }] }, at * 1000)?.[0]?.routes;
  expect(crossing("400")).toEqual(["kt-seattle-bremerton"]);
  expect(crossing("403")).toEqual(crossing("400"));
  expect(crossing("401")).toEqual(["kt-seattle-kingston"]);
  expect(crossing("404")).toEqual(crossing("401"));
  expect(crossing("402")).toEqual(["kt-seattle-southworth"]);
  expect(crossing("405")).toEqual(crossing("402"));
  expect(crossing(null)).toEqual(["kt-unassigned"]);
  expect(crossing("999")).toEqual(crossing(null));
});

test("retain the fix without reusing an expired direction or inferring another trip", () => {
  const position = { ...fix, routeUntil: at + 1 };
  const snapshot = { ...doc, positions: [position] };
  expect(fastPositions(snapshot, at * 1000)?.[0]?.insvc).toBe(true);
  for (const p of [position, { ...fix, route: null, unverified: true }]) {
    expect(fastPositions({ ...doc, positions: [p] }, (at + 1) * 1000)).toMatchObject([
      { insvc: false, routes: ["kt-unassigned"], fast: { routeMissing: false, service: undefined } },
    ]);
  }
});
