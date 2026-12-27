import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { expect, it } from "vitest";
import { vesselProfile } from "@/lib/data/vessel-profile";

const publicRoot = path.resolve(import.meta.dirname, "../../public");
const roster: { vessels: { name: string; drawing: string }[] } = JSON.parse(readFileSync(path.join(publicRoot, "dev-fixtures/vessels.json"), "utf8"));
const drawings = new Set(roster.vessels.map((v) => v.drawing));
it("distinguishes sister classes with the same public name", () => {
  const profileFor = (name: string) =>
    vesselProfile(roster.vessels.find((v) => v.name === name)!.drawing)?.src;
  expect(profileFor("Sealth")).toBe("/fleet-art/issaquah.svg");
  for (const name of ["Cathlamet", "Chelan", "Issaquah", "Kitsap", "Kittitas"]) {
    expect(profileFor(name)).toBe("/fleet-art/issaquah-130.svg");
  }
});

it("covers the roster with standalone SVGs and reserves the correct aspect ratios", () => {
  const files = [...drawings].map((drawing) => {
    const profile = vesselProfile(drawing);
    expect(profile, drawing).toBeTruthy();
    const { src, width, height } = profile!;
    const svg = readFileSync(path.join(publicRoot, src), "utf8");
    expect(svg).toContain(`viewBox="0 0 ${width} ${height}"`);
    expect(svg).not.toMatch(/<image|<script|data:|href="[^#]/);
    return path.basename(src);
  });
  expect(files.sort()).toEqual(readdirSync(path.join(publicRoot, "fleet-art")).sort());
});

it("never substitutes a different class for an unknown vessel", () => {
  expect(vesselProfile(null)).toBeNull();
  expect(vesselProfile("/assets/vessels/new-class.png")).toBeNull();
  expect(vesselProfile("/assets/vessels/../olympic.png")).toBeNull();
});
