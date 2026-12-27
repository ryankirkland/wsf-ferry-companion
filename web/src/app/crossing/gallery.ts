import { type shipyard, surface } from "./shipyard";

export const galleryLevels = [2.92, 5.34 + 0.27 / 2] as const;
const face = 11.815;
const depth = 0.093;
const pitch = 2.18;
const halfRun = 13;
const radius = 0.213;
// Lower apertures end a handspan above the car deck. The upper row
// has a deeper sill. Both faces and their returns share these dimensions.
const lowerCenter = 3.96,
  upperCenter = 6.53;
const lowerY = 0.723,
  upperY = 0.473;
const straightZ = 0.726;

// Keep the end of the cutting field in the solid web between bays.
// Stopping on a bay centre leaves the end opening sliced in half.
export const galleryCut = `
bool galleryBay(float station,float y){
 return station<${(halfRun + 0.5) * pitch} && !(y>5.4&&abs(station-${3 * pitch})<1.03);
}
float bayCenter(float y){return y<5.37?${lowerCenter}:${upperCenter};}
float bayHalfHeight(float y){return y<5.37?${lowerY}:${upperY};}
float reveal(float station,float y){
 vec2 q=abs(vec2(mod(station+${pitch / 2},${pitch})-${pitch / 2},y-bayCenter(y)))-vec2(${straightZ},bayHalfHeight(y));
 return length(max(q,0.))-${radius};
}
`;

type Point = [number, number, number];

// Join the two cut faces of the shell. Sunlight can reach the sill
// and the far jamb while the deckhead shades the top return.
export function galleryShell(yard: ReturnType<typeof shipyard>, side: number) {
  const { plate } = yard;
  plate(
    side * (face - depth / 2),
    5.36,
    0,
    depth,
    5.24,
    72,
    0xf7f5ed,
    surface.shell,
  );
  // The rolled lip is much shallower than the deck edge beams.
  // Bridge the inboard gap only at the solid deck levels and ends.
  for (const [y, h] of [
    [2.875, 0.27],
    [5.36, 0.41],
    [7.61, 0.72],
  ] as const)
    plate(side * 11.47, y, 0, 0.54, h, 71.98, 0xbec3c0);
  for (const end of [-1, 1])
    plate(side * 11.47, 5.36, end * 32.72, 0.54, 5.19, 6.53, 0xbec3c0);
  // The guard rails attach to tabs in the web between openings.
  for (const y of [3.7, 6.27])
    plate(side * 11.22, y, 0, 0.082, 0.068, 59.18, 0xdde3df);
  for (let i = -halfRun; i < halfRun; i++) {
    for (const y of [3.7, 6.27])
      plate(
        side * 11.47,
        y - 0.029,
        (i + 0.5) * pitch,
        0.54,
        0.034,
        0.046,
        0xdde3df,
      );
  }
  galleryReturns(yard, side);
}
export function galleryReturns(
  { quad }: ReturnType<typeof shipyard>,
  side: number,
) {
  for (const level of [lowerCenter, upperCenter]) {
    const straightY = level === lowerCenter ? lowerY : upperY;
    const profile: [number, number][] = [];
    for (let corner = 0; corner < 4; corner++) {
      const y = corner === 0 || corner === 3 ? straightY : -straightY;
      const z = corner < 2 ? straightZ : -straightZ;
      for (let i = 0; i <= 4; i++) {
        const a = ((corner + i / 4) * Math.PI) / 2;
        profile.push([y + radius * Math.cos(a), z + radius * Math.sin(a)]);
      }
    }
    for (let bay = -halfRun; bay <= halfRun; bay++) {
      if (level > 5 && Math.abs(bay) === 3) continue;
      const edge = (i: number, offset: number): Point => {
        const [y, z] = profile[i % profile.length]!;
        return [side * (face - depth / 2) + offset, level + y, bay * pitch + z];
      };
      for (let i = 0; i < profile.length; i++)
        quad(
          edge(i, -depth / 2),
          edge(i, depth / 2),
          edge(i + 1, depth / 2),
          edge(i + 1, -depth / 2),
          0xc1c4bb,
        );
    }
  }
}
