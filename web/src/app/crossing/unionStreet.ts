import type { boxes } from "./boxes";
type District = ReturnType<typeof boxes>;

// Local distance uphill from Western Avenue, positive lateral toward
// University Street. Western, First through Sixth are about 98 m apart.
const angle = -Math.atan(0.62);
const c = Math.cos(angle),
  s = Math.sin(angle);
function point(u: number, v: number) {
  return [21430 + c * u - s * v, -5045 + s * u + c * v] as const;
}

// Paint the terrain itself so the stripes follow the grade at every LOD.
export const unionMarkings = `
vec3 unionStreet(vec2 p, vec3 surface){
 vec2 delta=p-vec2(21430.,-5045.);
 vec2 axis=normalize(vec2(1.,-.62));
 vec2 uv=vec2(dot(delta,axis),dot(delta,vec2(-axis.y,axis.x)));
 if(uv.x< -81.||uv.x>611.||abs(uv.y)>11.)return surface;
 float junction=abs(mod(uv.x+49.,98.)-49.);
 float side=abs(uv.y);
 if(uv.x< -35.)junction=abs(uv.x+70.);
 float edge=uv.x< -10.?3.9:6.3;
 if(uv.x<98.){
   float clear=smoothstep(7.,10.,junction);
   float walkway=smoothstep(edge-.2,edge+.25,side)*(1.-smoothstep(9.,11.,side));
   surface=mix(surface,vec3(.52,.51,.47),walkway*clear*.88);
 }
 float crossing=1.-smoothstep(1.6,2.2,abs(junction-10.7));
 float bars=.28+.72*smoothstep(.24,.37,abs(fract(uv.y*.68)-.5));
 float curb=(1.-smoothstep(.12,.44,abs(side-edge)))*smoothstep(8.,11.,junction);
 float paint=crossing*bars*(1.-smoothstep(edge-.2,edge+.2,side));
 float stripe=(1.-smoothstep(.04,.24,abs(side-2.3)))*smoothstep(13.,15.,junction);
 return mix(surface,vec3(.76,.75,.68),max(curb*.66,max(stripe*.65,paint*.81)));
}
`;

export function unionStreet({ anchored }: District, plantings: number[]) {
  const add = anchored(20700, -4500);
  function part(
    u: number,
    v: number,
    y: number,
    w: number,
    d: number,
    h: number,
    tint: number,
  ) {
    const [x, z] = point(u, v);
    add(x, y, z, w, h, d, tint, angle);
  }
  // OSM 62412693 and 1120881010. A glazed lift stands beside the
  // stair, with a screened walk on piers to the upper landing.
  part(-26, 5.1, 9.25, 37, 5.1, 1.15, 0xaca899);
  // Step down to the sloped Western Avenue sidewalk. Extend the
  // risers through the terrain so the last one meets the grade.
  for (let i = 0; i < 9; i++) {
    const top = 9.825 - (i + 1) * 0.158;
    part(-7.5 + (i + 0.5) * 0.32, 5.1, top - 2, 0.322, 5.1, 4, 0xaca899);
  }
  for (const u of [-42, -27, -10]) {
    part(u, 5.1, 6.16, 1.42, 3.74, 5.23, 0x858782);
  }
  for (const side of [-1, 1]) {
    part(-26, 5.1 + side * 2.43, 10.48, 37, 0.19, 1.34, 0x637375);
    part(-26, 5.1 + side * 2.43, 11.21, 37, 0.23, 0.16, 0xd6d1bd);
  }
  for (let i = 0; i < 36; i++) {
    part(
      -56 + (i + 0.5) * 0.32,
      5.1,
      3.44 + (i + 1) * 0.0875,
      0.322,
      4.35,
      (i + 1) * 0.175 + 0.17,
      0xb9b9b0,
    );
  }
  part(-44.6, 9.64, 8.85, 5.2, 4.72, 11.43, 0x475d62);
  part(-44.6, 9.64, 14.67, 5.73, 5.25, 0.5, 0xd4d2c4);
  for (let j = -2; j <= 2; j++)
    part(-47.25, 9.64 + j * 1.1, 8.85, 0.23, 0.17, 11.5, 0xbab7aa);
  for (let j = 0; j < 13; j++)
    part(
      -43 + j * 2.84,
      2.67,
      11.26,
      1.71,
      0.32,
      2.9 + 0.67 * Math.sin(j * 0.79),
      0x9c7853,
    );

  for (const [u, v, h] of [
    [-74, -16, 8],
    [-60, -11, 6],
    [-51, -8, 7.3],
    [-29, -6.6, 5.3],
    [-18, -6.5, 6.7],
    [-16, 10.4, 5.2],
    [-62, 13, 9.7],
    [-61, 23, 6.3],
  ] as const) {
    const [x, z] = point(u, v);
    plantings.push(x, z, -1, h);
  }
  // Negative base selects a terrain-relative tree and trunk. Keep the
  // crosswalks clear and vary the curbside parking between blocks.
  const paint = [0xeae8df, 0x364a59, 0x7d3131, 0xc2c6c5, 0x282e33];
  for (let block = 0; block <= 5; block++) {
    for (const side of [-1, 1]) {
      const start = 98 * block;
      for (let j = 0; j < 4; j++) {
        const phase = block * 31 + side * 13 + j * 7.6;
        const [x, z] = point(
          start + 18 + 19 * j + 4 * Math.sin(phase),
          side * 7.28,
        );
        plantings.push(x, z, -1, 4.8 + 5.9 * Math.sin(phase * 2.37) ** 2);
      }
      const [lx, lz] = point(start + side * 8.7, side * 7.1);
      const pole = anchored(lx, lz);
      pole(lx, 3.1, lz, 0.22, 6.4, 0.22, 0x4b5053);
      pole(lx, 5.7, lz, 0.62, 1.32, 0.53, 0x242a2f, angle);
      for (let j = 0; j < 3; j++) {
        const seed = block * 17 + j * 3 + side + 100;
        const [x, z] = point(
          start + 21 + j * 21 + 8 * Math.sin(seed),
          side * 4.88,
        );
        const vehicle = anchored(x, z);
        const van = seed % 4 === 0;
        vehicle(x, 0.38, z, 4.35, 0.84, 1.83, paint[seed % 5]!, angle);
        vehicle(
          x,
          van ? 1.38 : 1.04,
          z,
          van ? 4.12 : 2.96,
          van ? 1.24 : 0.73,
          1.77,
          0x36424b,
          angle,
          0,
          0.12,
        );
        vehicle(
          x,
          van ? 2.02 : 1.43,
          z,
          van ? 3.71 : 2.42,
          0.14,
          1.6,
          paint[seed % 5]!,
          angle,
        );
      }
    }
  }
}
