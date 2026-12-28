import { expect, test } from "vitest";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { passengerRoutes } from "@/app/crossing/passengerRoutes";
import { fastFerries } from "@/lib/data/fast-ferries";
import { fastPositions } from "@/lib/data/fast-positions";
import { catamaran } from "@/app/crossing/catamaran";
import {
  passengerScene,
  passengerSailings,
} from "@/app/crossing/passengerLive";
import { course, type Point } from "@/app/crossing/course";
import tracks from "@/app/crossing/fastTracks.json";

test("each passenger hull uses metre stations and fits its published length and beam", () => {
  for (const boat of fastFerries) {
    const mesh = catamaran(boat);
    expect(mesh.length % 30).toBe(0);
    expect(mesh.every(Number.isFinite)).toBe(true);
    let beam = 0,
      length = 0;
    for (let i = 0; i < mesh.length; i += 10) {
      beam = Math.max(beam, Math.abs(mesh[i]!));
      length = Math.max(length, Math.abs(mesh[i + 2]!));
    }
    expect(Math.abs(length * 2 - boat.lengthM)).toBeLessThan(0.15);
    expect(Math.abs(beam * 2 - boat.beamM)).toBeLessThan(0.2);
  }
});
for (const [i, line] of passengerRoutes.entries()) {
  const track = course(tracks[line.fast] as Point[], line.seconds);
  test(line.name + " to Pier 50 stays in navigable water", () => {
    const north = line.fast === "kingston";
    const land = gunzipSync(
      readFileSync("public/crossing/" + (north ? "north-" : "") + "sound.gz"),
    );
    let max = 0;
    for (let t = 0; t <= line.seconds; t++) {
      const { x, z } = track.at(t);
      const depth =
        land[
          Math.floor((z + (north ? 29000 : 14000)) / (north ? 6.25 : 5)) *
            6400 +
            Math.floor((x + 4000) / 5)
        ] ?? 255;
      max = Math.max(depth, max);
    }
    expect(max).toBeLessThan(63);
  });
  test(line.name + " requires fresh assigned GPS in either direction", () => {
    const now = 1800000000000,
      at = now / 1000;
    const { x, z } = track.at(line.seconds * 0.35);
    function fixes(route: string | null, s = at) {
      return fastPositions(
        {
          v: 1,
          asOf: at,
          positions: [
            {
              boat: line.simulation.slug,
              at: s,
              lat: 47.562 - z / 111180,
              lon: x / 75250 - 122.625,
              speed_kn: 36,
              route,
            },
          ],
        },
        now,
      )!;
    }
    const select = (route: string | null, s = at) =>
      passengerSailings(fixes(route, s), now, line.terminal);
    const out = select(String(400 + i)),
      back = select(String(403 + i));
    expect(out[0]).toMatchObject({ id: line.simulation.id, reverse: false });
    expect(back[0]?.reverse).toBe(true);
    expect(out[0]!.distance + back[0]!.distance).toBeCloseTo(track.length);
    expect(select(null)).toEqual([]);
    expect(select(String(400 + ((i + 1) % 3)))).toEqual([]);
    expect(select(String(400 + i), at - 151)).toEqual([]);
  });
}

test("every fast ferry stays parallel to the berth until its stern clears", () => {
  for (const line of passengerRoutes) {
    const points = tracks[line.fast] as Point[];
    const track = course(points, line.seconds);
    const [[x, z], [u, v]] = points as [Point, Point, ...Point[]];
    const angle = Math.atan2(v - z, u - x);
    for (const model of fastFerries) {
      const scale = model.lengthM / 100;
      track.orient(undefined, scale, model.beamM);
      for (const s of [0, 12, 31, 40]) {
        const b = track.at(track.secondsAt(s));
        expect(b.dx).toBeCloseTo(Math.cos(angle), 7);
        expect(b.dz).toBeCloseTo(Math.sin(angle), 7);
        expect((b.z - z) * b.dx - (b.x - x) * b.dz).toBeCloseTo(0, 6);
      }
      const arrival = track.at(line.seconds);
      expect(arrival.x + model.lengthM / 2).toBeCloseTo(points.at(-1)![0], 5);
      expect(arrival.z - model.beamM / 2).toBeCloseTo(-4337.23, 5);
      expect(arrival.z + model.beamM / 2).toBeLessThan(-4325);
      track.orient({ reverse: true, speed: 0 }, scale, model.beamM);
      expect(track.at(0).z).toBeCloseTo(arrival.z, 6);
    }
  }
});

test("Southworth backs clear, turns offshore and approaches bow first on the return leg", () => {
  const track = course(
    tracks.southworth as Point[],
    1560,
    false,
    undefined,
    false,
    true,
  );
  const scale = fastFerries.find((f) => f.design === "enetai")!.lengthM / 100;
  track.orient(undefined, scale);
  for (const distance of [0, 45, 110, 132, 170, 201, 235, 287, 420]) {
    const b = track.at(track.secondsAt(distance));
    const alignment = b.dx * b.headingX + b.dz * b.headingZ;
    expect(Math.hypot(b.headingX, b.headingZ)).toBeCloseTo(1);
    if (distance <= 132) {
      expect(alignment).toBeCloseTo(-1);
      expect(b.propulsion).toBe(0);
    } else if (distance >= 287) {
      expect(alignment).toBeCloseTo(1);
      expect(b.propulsion).toBeCloseTo(1);
    }
  }
  track.orient({ reverse: true, speed: 0 }, scale);
  const b = track.at(1560);
  expect(b.headingX).toBeCloseTo(b.dx);
  expect(b.headingZ).toBeCloseTo(b.dz);
  expect(b.x + b.headingX * scale * 50).toBeCloseTo(
    tracks.southworth[0]![0]!,
    5,
  );
  expect(b.z + b.headingZ * scale * 50).toBeCloseTo(
    tracks.southworth[0]![1]!,
    5,
  );
});

test("alternate Fast Ferries clear the Bremerton fenders and Southworth apron in both directions", () => {
  for (const port of ["bremerton", "southworth"] as const) {
    const points = tracks[port] as Point[];
    const track = course(
      points,
      1560,
      false,
      undefined,
      false,
      port === "southworth",
    );
    const [[x, z], [u, v]] = points as [Point, Point, ...Point[]];
    const heading = Math.atan2(v - z, u - x),
      c = Math.cos(heading),
      s = Math.sin(heading);
    for (const boat of fastFerries)
      for (const reverse of [false, true]) {
        track.orient({ reverse, speed: 0 }, boat.lengthM / 100, boat.beamM, {
          port,
          design: boat.design,
        });
        const atPier50 = track.at(reverse ? 0 : 1560);
        expect(atPier50.z - boat.beamM / 2).toBeCloseTo(-4337.23, 5);
        expect(atPier50.x + boat.lengthM / 2).toBeCloseTo(points.at(-1)![0], 5);
        const b = track.at(reverse ? 1560 : 0);
        if (port === "bremerton") {
          const off = (b.z - 37) * c - (b.x - 145) * s;
          expect(off - boat.beamM / 2 - 0.073).toBeGreaterThan(22.635);
        } else {
          const gap = (b.x - x) * c + (b.z - z) * s - boat.lengthM / 2;
          if (boat.design === "enetai") expect(gap).toBeCloseTo(0);
          else expect(gap).toBeGreaterThan(1.05);
        }
      }
  }
});

test("the Kingston side ramp overlaps the Enetai-class sill and clears every hull when stowed", () => {
  const points = tracks.kingston as Point[];
  const track = course(points, 2340);
  const [[x, z], [u, v]] = points as [Point, Point, ...Point[]];
  const angle = Math.atan2(v - z, u - x);
  for (const boat of fastFerries) {
    track.orient({ reverse: false, speed: 0 }, boat.lengthM / 100, boat.beamM, {
      port: "kingston",
      design: boat.design,
    });
    const at = track.at(0);
    const along = (at.x - x) * Math.cos(angle) + (at.z - z) * Math.sin(angle);
    const across = (at.z - z) * Math.cos(angle) - (at.x - x) * Math.sin(angle);
    const mesh = catamaran(boat);
    let outerEdge = 0;
    let overlap = 0;
    for (let i = 0; i < mesh.length; i += 10) {
      const station = mesh[i + 2]! + along;
      const edge = mesh[i]! + across;
      outerEdge = Math.max(outerEdge, edge);
      if (
        Math.abs(station - 20) < 1.5 &&
        Math.abs(mesh[i + 1]! - 2.745) < 0.005
      ) {
        overlap = Math.max(overlap, edge - (6.37 - 1.28));
      }
    }
    expect(outerEdge).toBeLessThan(6.1);
    if (boat.design === "enetai") {
      expect(overlap).toBeGreaterThan(0.25);
      expect(Math.abs(along + 0.33 - 20)).toBeLessThan(0.17);
    }
  }
});

test("GPS-only scenery preserves map position, identity and report time without claiming service", () => {
  const at = 1798472460;
  const now = at * 1000;
  const position = {
    boat: "lady-swift",
    lat: 47.566299,
    lon: -122.516495,
    speed_kn: 22.6,
    bearing: 255,
    at,
    route: null,
  };
  const read = (patch: Record<string, unknown> = {}) =>
    fastPositions(
      { v: 1, asOf: at, positions: [{ ...position, ...patch }] },
      now,
    )![0]!;
  const fix = read();
  expect(fix.insvc).toBe(false);
  expect(fix.routes).toEqual(["kt-unassigned"]);
  const scene = passengerScene(fix, now)!;
  expect(scene.line.fast).toBe("bremerton");
  const [boat] = passengerSailings([fix], now, 4);
  expect(boat).toMatchObject({
    id: fix.id,
    reported: now,
    reverse: true,
    gpsOnly: true,
    east: scene.point.east,
    south: scene.point.south,
  });
  expect(boat!.distance).toBeCloseTo(scene.track.length - scene.point.distance);
  expect(passengerScene(fix, now + 150999)).toBeDefined();
  expect(passengerScene(fix, now + 151000)).toBeUndefined();
  expect(passengerSailings([fix], now + 151000, 4)).toEqual([]);
  expect(passengerSailings([fix], now, 20)).toEqual([]);
  expect(
    passengerScene(
      read({ boat: "commander", lat: 47.53418, lon: -122.46745, bearing: 40 }),
      now,
    ),
  ).toMatchObject({ line: { fast: "southworth" }, reverse: false });
  for (const patch of [
    { bearing: null },
    { speed_kn: 0 },
    { bearing: 10 },
    { route: "999" },
    { route: "401" },
    { lat: 47.5959, lon: -122.41233, bearing: 53 }, // overlapping approaches
    { lat: 47.55, lon: -122.405, route: "405" }, // outside assigned corridor
  ])
    expect(passengerScene(read(patch), now)).toBeUndefined();
});
