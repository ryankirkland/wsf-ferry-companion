import { expect, it } from "vitest";
import { course, type Point } from "@/app/crossing/course";
import { fleet } from "@/app/crossing/fleet";
import geography from "../../public/crossing/course.json";
import island from "@/app/crossing/bainbridge/course.json";
import { boxes } from "@/app/crossing/boxes";
import { portOrchard } from "@/app/crossing/portOrchard";
import {
  walkOnBridges,
  colmanLandings,
  bremertonLanding,
  boardingPose,
} from "@/app/crossing/walkOn";

it("aligns the passenger apron with the side gate in both directions and retracts before sailing", () => {
  const out = new Float32Array(4);
  for (const [points, dock, west] of [
    [geography.points, bremertonLanding, true],
    [geography.points, colmanLandings[0], false],
    [island, colmanLandings[2], false],
  ] as const) {
    const track = course(points as Point[]);
    for (const profile of Object.values(fleet)) {
      for (const reverse of [false, true]) {
        track.orient({ reverse, speed: 0 }, profile.longitudinal);
        const { x, z, dx, dz } = track.at(reverse === west ? 3600 : 0);
        const place = (speed: number, remaining: number) =>
          boardingPose(
            out,
            dock!,
            x,
            z,
            dx,
            dz,
            profile.longitudinal,
            profile.transverse,
            speed,
            remaining,
            0.13,
          );
        place(0, 0);
        expect(out[2]).toBe(1);
        const east = out[0]! - x,
          south = out[1]! - z;
        expect(Math.abs(dx * east + dz * south)).toBeCloseTo(
          29.76 * profile.longitudinal,
          2,
        );
        expect(Math.abs(dx * south - dz * east)).toBeCloseTo(
          10.36 * profile.transverse,
          2,
        );
        place(0, 1);
        expect(out[2]).toBeGreaterThan(0);
        expect(out[2]).toBeLessThan(1);
        place(0, 2);
        expect(out[2]).toBe(0);
        place(1, 0);
        expect(out[2]).toBe(0);
      }
    }
  }
});
it("keeps waterfront and bridge geometry finite and batched", () => {
  const yard = boxes();
  portOrchard(yard);
  walkOnBridges(yard.add);
  expect(yard.data.every(Number.isFinite)).toBe(true);
  expect(yard.data.length / 14).toBeGreaterThan(500);
  expect(yard.data.length / 14).toBeLessThan(2500);
});
