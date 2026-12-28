import { expect, test } from "vitest";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { passengerRoutes } from "@/app/crossing/passengerRoutes";
import { fastFerries } from "@/lib/data/fast-ferries";
import { fastPositions } from "@/lib/data/fast-positions";
import { catamaran } from "@/app/crossing/catamaran";
import { passengerSailings } from "@/app/crossing/passengerLive";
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
      passengerSailings(track, fixes(route, s), now, line.terminal);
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
