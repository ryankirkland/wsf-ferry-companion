import { fleet, standard } from "./fleet";
import { type shipyard, surface } from "./shipyard";

export const galleryLevels = [2.92, 5.34 + 0.27 / 2] as const;
const face = 11.815;
const depth = 0.093;

const radius = 0.213;
// Lower apertures end a handspan above the car deck. The upper row
// has a deeper sill. Both faces and their returns share these dimensions.
const lowerCenter = 3.96,
  upperCenter = 6.53;
const lowerY = 0.723,
  upperY = 0.473;

// Keep the end of the cutting field in the solid web between bays.
// Stopping on a bay centre leaves the end opening sliced in half.
export const galleryCut = `
uniform vec4 ports;
bool galleryBay(float station,float y){
 float run=y<5.37?ports.x:ports.y;
 return station<(run+.5)*ports.z && !(ports.w>0.&&y>5.4&&abs(station-ports.w*ports.z)<.49*ports.z);
}
float bayCenter(float y){return y<5.37?${lowerCenter}:${upperCenter};}
float bayHalfHeight(float y){return y<5.37?${lowerY}:${upperY};}
float reveal(float station,float y){
 // Olympic upper windows taper down at the outside corners.
 float lift=ports.w==${fleet.olympic.gap}.&&y>5.37?.39*max(0.,station-ports.y*ports.z):0.;
 vec2 q=abs(vec2(mod(station+.5*ports.z,ports.z)-.5*ports.z,y+lift-bayCenter(y)))-vec2(.5*ports.z-.364,bayHalfHeight(y));
 return length(max(q,0.))-${radius};
}
`;

type Point = [number, number, number];

// Join the two cut faces of the shell. Sunlight can reach the sill
// and the far jamb while the deckhead shades the top return.
export function galleryShell(
  yard: ReturnType<typeof shipyard>,
  side: number,
  profile = standard,
) {
  const { pitch } = profile,
    halfRun = Math.max(profile.lower, profile.upper);
  const span = (halfRun + 0.5) * pitch;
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
  for (const end of [-1, 1]) {
    if (
      end === side &&
      profile.launch &&
      profile.launch + 2.79 / profile.longitudinal > span
    )
      continue;
    plate(
      side * 11.47,
      5.36,
      (end * (36 + span)) / 2,
      0.54,
      5.19,
      35.98 - span,
      0xbec3c0,
    );
  }
  // The guard rails attach to tabs in the web between openings.
  for (const y of [3.7, 6.27]) {
    const run = y < 5 ? profile.lower : profile.upper;
    if (run < 0) continue;
    const extent = (run + 0.5) * pitch + 0.16;
    plate(side * 11.22, y, 0, 0.082, 0.068, extent * 2, 0xdde3df);
    for (let i = -run; i < run; i++)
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
  galleryReturns(yard, side, profile);
}
export function galleryReturns(
  { quad }: ReturnType<typeof shipyard>,
  side: number,
  profile = standard,
) {
  const { pitch } = profile,
    straightZ = pitch / 2 - 0.364;
  for (const level of [lowerCenter, upperCenter]) {
    const halfRun = level === lowerCenter ? profile.lower : profile.upper;
    const straightY = level === lowerCenter ? lowerY : upperY;
    const contour: [number, number][] = [];
    for (let corner = 0; corner < 4; corner++) {
      const y = corner === 0 || corner === 3 ? straightY : -straightY;
      const z = corner < 2 ? straightZ : -straightZ;
      for (let i = 0; i <= 4; i++) {
        const a = ((corner + i / 4) * Math.PI) / 2;
        contour.push([y + radius * Math.cos(a), z + radius * Math.sin(a)]);
      }
    }
    for (let bay = -halfRun; bay <= halfRun; bay++) {
      if (level > 5 && profile.gap && Math.abs(bay) === profile.gap) continue;
      const edge = (i: number, offset: number): Point => {
        const [y, z] = contour[i % contour.length]!;
        const station = bay * pitch + z;
        const lift =
          profile === fleet.olympic && level === upperCenter
            ? 0.39 * Math.max(0, Math.abs(station) - halfRun * pitch)
            : 0;
        return [side * (face - depth / 2) + offset, level + y - lift, station];
      };
      for (let i = 0; i < contour.length; i++)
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
