import type { FerryClass } from "@/lib/data/ferry-models";

// WSF length and beam in inches. Shared parts are laid out at Kitsap
// stations before the yard converts them to each hull's dimensions.
// Gallery counts run from amidships to either end. -1 closes a row.
type Plan = {
  length: number;
  beam: number;
  lower: number;
  upper: number;
  pitch: number;
  gap?: number;
  bridge: number;
  stack: number;
  vents: number;
  panes: number;
  launch?: number;
  roof?: number;
  stackHeight?: number;
  // Distance to the end of the upper and lower gallery cheek.
  cap: number;
  toe: number;
};
function profile(plan: Plan) {
  const {
    length,
    beam,
    launch = 0,
    roof = 0,
    stackHeight = 2.72,
    gap = 0,
  } = plan;
  return {
    ...plan,
    launch,
    roof,
    gap,
    stackHeight,
    stackCenter: 12.47 + roof + 0.68 + stackHeight / 2,
    longitudinal: length / 3938,
    transverse: beam / 944,
  };
}
export type Profile = ReturnType<typeof profile>;
export const standard = profile({
  length: 3938,
  beam: 944,
  lower: 13,
  upper: 13,
  pitch: 2.18,
  gap: 3,
  bridge: 0,
  stack: 1,
  vents: 3,
  panes: 14,
  cap: 40.92,
  toe: 45.01,
});
export const fleet = {
  "issaquah-130": standard,
  issaquah: profile({ ...standard, lower: 15, upper: -1, pitch: 2.17, gap: 0 }),
  "evergreen-state": profile({
    length: 3722,
    beam: 878,
    lower: 12,
    upper: -1,
    pitch: 2.63,
    bridge: 0,
    stack: 0.67,
    stackHeight: 1.93,
    vents: 2,
    panes: 12,
    cap: 42.5,
    toe: 44.55,
  }),
  "kwa-di-tabil": profile({
    length: 3286,
    beam: 794,
    launch: 30.4,
    lower: -1,
    upper: 10,
    pitch: 2.25,
    bridge: 1.08,
    stack: 0.91,
    vents: 5,
    panes: 12,
    roof: 1.82,
    cap: 41.3,
    toe: 43.25,
  }),
  olympic: profile({
    length: 4349,
    beam: 1002,
    launch: 28.5,
    lower: 9,
    upper: 14,
    pitch: 2.12,
    gap: 10,
    bridge: 1.52,
    stack: 1.28,
    stackHeight: 3.38,
    vents: 6,
    panes: 15,
    roof: 2.22,
    cap: 43.45,
    toe: 45.12,
  }),
  super: profile({
    length: 4586,
    beam: 878,
    launch: 28.2,
    lower: 13,
    upper: 18,
    pitch: 1.79,
    bridge: 1.02,
    stack: 0.87,
    vents: 2,
    panes: 17,
    roof: 2.62,
    cap: 43.4,
    toe: 45.1,
  }),
  jumbo: profile({
    length: 5280,
    beam: 1044,
    launch: 29.8,
    lower: 14,
    upper: 19,
    pitch: 1.69,
    bridge: 0.42,
    stack: 1.13,
    vents: 3,
    panes: 19,
    cap: 44.14,
    toe: 46.02,
  }),
  "jumbo-mark-ii": profile({
    length: 5522,
    beam: 1080,
    launch: 30.2,
    lower: 15,
    upper: 20,
    pitch: 1.61,
    bridge: 1.45,
    stack: 1.06,
    vents: 5,
    panes: 20,
    roof: 1.82,
    cap: 43.18,
    toe: 45.66,
  }),
} satisfies Record<FerryClass, Profile>;
