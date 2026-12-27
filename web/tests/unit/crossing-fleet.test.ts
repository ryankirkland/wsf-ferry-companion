import { expect, test } from "vitest";
import { fleet } from "@/app/crossing/fleet";
import { models, modelFor } from "@/lib/data/ferry-models";
import { course, type Point } from "@/app/crossing/course";
import { buildFerry } from "@/app/crossing/kitsap";
import { surface } from "@/app/crossing/shipyard";
import { wakeTrail } from "@/app/crossing/wake";
import route from "../../public/crossing/course.json";
test("the WSF roster maps all 21 vessels to eight profiles by stable ID", () => {
  expect(models).toHaveLength(21);
  expect(new Set(models.map((m) => m.id)).size).toBe(21);
  expect(new Set(models.map((m) => m.slug))).toEqual(
    new Set(Object.keys(fleet)),
  );
  expect(modelFor(74)?.slug).toBe("olympic");
  expect(modelFor(17)?.slug).toBe("super");
  expect(modelFor(28)?.slug).toBe("issaquah");
  expect(modelFor(18)?.slug).toBe("issaquah-130");
  expect(modelFor(0)).toBeUndefined();
});
for (const [slug, profile] of Object.entries(fleet)) {
  test(
    slug + " retains detailed equipment, decks, windows, people and lettering",
    () => {
      const people: number[] = [];
      const mesh = buildFerry(people, profile);
      expect(mesh.length % 30).toBe(0);
      expect(people.length).toBeGreaterThan(0);
      const materials = new Set<number>();
      let highest = 0;
      for (let i = 0; i < mesh.length; i += 10) {
        if (!Number.isFinite(mesh[i]! + mesh[i + 1]! + mesh[i + 2]!))
          throw Error("Invalid point");
        highest = Math.max(highest, mesh[i + 1]!);
        materials.add(Math.floor(mesh[i + 9]!));
      }
      expect(highest).toBeGreaterThan(22);
      for (const key of [
        "mesh",
        "port",
        "name",
        "flag",
        "funnel",
        "glass",
        "shell",
        "windshield",
        "leftLeg",
        "rightLeg",
        "operator",
      ] as const)
        expect(materials.has(surface[key]), key).toBe(true);
    },
  );
  test(
    slug +
      " lands at the same transfer span and keeps foam at the waterline in both directions",
    () => {
      const track = course(route.points as Point[]);
      const sample = wakeTrail(track);
      for (const reverse of [false, true]) {
        const t = reverse ? 0 : 3600;
        track.orient({ reverse, speed: 0 }, profile.longitudinal);
        const b = track.at(t);
        expect(
          b.x + b.dx * (reverse ? -50 : 50) * profile.longitudinal,
        ).toBeCloseTo(21456.48, 1);
        const { samples } = sample(t, profile.longitudinal);
        expect(Math.hypot(samples[0]! - b.x, samples[1]! - b.z)).toBeCloseTo(
          48 * profile.longitudinal,
          2,
        );
      }
    },
  );
}
