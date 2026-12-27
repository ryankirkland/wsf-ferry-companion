import type { VesselFix } from "./types";
// WSF VesselID is stable across changes of route. Keep the two Issaquah
// drawings distinct even though both share a public class name.
export const roster = [
  [1, "Cathlamet", "issaquah-130"],
  [2, "Chelan", "issaquah-130"],
  [65, "Chetzemoka", "kwa-di-tabil"],
  [74, "Chimacum", "olympic"],
  [15, "Issaquah", "issaquah-130"],
  [17, "Kaleetan", "super"],
  [52, "Kennewick", "kwa-di-tabil"],
  [18, "Kitsap", "issaquah-130"],
  [19, "Kittitas", "issaquah-130"],
  [25, "Puyallup", "jumbo-mark-ii"],
  [66, "Salish", "kwa-di-tabil"],
  [69, "Samish", "olympic"],
  [28, "Sealth", "issaquah"],
  [30, "Spokane", "jumbo"],
  [75, "Suquamish", "olympic"],
  [32, "Tacoma", "jumbo-mark-ii"],
  [33, "Tillikum", "evergreen-state"],
  [68, "Tokitae", "olympic"],
  [36, "Walla Walla", "jumbo"],
  [37, "Wenatchee", "jumbo-mark-ii"],
  [38, "Yakima", "super"],
] as const;
export type FerryClass = (typeof roster)[number][2];
export const models = roster.map(([id, name, slug]) => ({ id, name, slug }));
export type Model = (typeof models)[number];
export function modelFor(id: number) {
  return models.find((m) => m.id === id);
}
export const kitsapModel = modelFor(18)!;

// Map entry points and the renderer share the route eligibility check.
export function onScenicRoute(fix: VesselFix, west: 3 | 4 = 4) {
  const { dep, arr, state, routes } = fix;
  if (
    !fix.insvc ||
    (state !== "docked" && state !== "underway") ||
    (dep !== west && dep !== 7)
  )
    return false;
  return (
    arr === (dep === west ? 7 : west) ||
    (state === "docked" &&
      arr === null &&
      Array.isArray(routes) &&
      routes.includes(west === 3 ? "sea-bi" : "sea-br"))
  );
}
