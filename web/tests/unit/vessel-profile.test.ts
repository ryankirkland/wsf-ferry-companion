import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { expect, it } from "vitest";
import { vesselProfile } from "@/lib/data/vessel-profile";

const publicRoot = path.resolve(import.meta.dirname, "../../public");
const roster = JSON.parse(readFileSync(path.join(publicRoot, "dev-fixtures/vessels.json"), "utf8"));
const drawings = new Set<string>(roster.vessels.map((v: { drawing: string }) => v.drawing));
// Both variants can be displayed as Issaquah. The fixture only includes one.
drawings.add("/assets/vessels/issaquah-130.png");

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
