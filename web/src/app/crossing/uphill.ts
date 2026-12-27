import type { boxes } from "./boxes";

// Distances along the uphill street beside Columbia Center, measured
// at the centers of the seven wide cross streets in streets.gz.
export const junctions = [53, 148, 249, 346, 444, 540, 646];
const angle = -Math.atan(0.62);
const c = Math.cos(angle),
  s = Math.sin(angle);
export function uphillPoint(u: number, v: number) {
  const offset = Math.min(2, 0.022 * u - 2) + v;
  return [21700 + c * u - s * offset, -4510 + s * u + c * offset] as const;
}

export const uphillMarkings = `
vec3 uphillStreet(vec2 p,vec3 surface){
 vec2 axis=normalize(vec2(1.,-.62));
 vec2 delta=p-vec2(21700.,-4510.);
 float u=dot(delta,axis);
 float v=dot(delta,vec2(-axis.y,axis.x))-min(2.,.022*u-2.);
 if(u<1.||u>648.||abs(v)>10.)return surface;
 float junction=999.;
 ${junctions.map((at) => "junction=min(junction,abs(u-" + at + ".));").join("\n ")}
 float clear=smoothstep(6.9,9.,junction);
 float outside=abs(v);
 float paving=smoothstep(5.57,6.12,outside)*clear;
 float gutter=1.-smoothstep(.04,.47,abs(outside-5.58));
 float curb=1.-smoothstep(.09,.39,abs(outside-5.99));
 float walk=1.-smoothstep(1.46,2.19,abs(junction-10.4));
 float dash=1.-smoothstep(.24,.47,abs(fract(u*.103)-.5));
 float line=1.-smoothstep(.05,.28,abs(v));
 vec3 asphalt=vec3(.147,.164,.178)*(.87+.29*n(p*.42));
 vec3 street=mix(asphalt,vec3(.457,.447,.419),paving);
 street*=1.-clear*gutter*.34;
 float bars=.33+.67*smoothstep(.16,.4,abs(fract(v*.64)-.5));
 float crossing=walk*bars*(1.-smoothstep(5.2,5.68,outside));
 float paint=max(crossing,max(.57*curb*clear,.62*line*dash*smoothstep(13.,15.,junction)));
 street=mix(street,vec3(.77,.755,.68),paint);
 float edge=(1.-smoothstep(8.1,10.,outside))*smoothstep(1.,14.,u)*(1.-smoothstep(641.,648.,u));
 return mix(surface,street,edge*.95);
}
`;

export function uphillBlocks(
  { anchored }: ReturnType<typeof boxes>,
  plantings: number[],
) {
  const colors = [0xa4b1b6, 0x4a5564, 0x82432e, 0xd9d6ca];
  for (const [block, start] of junctions.entries()) {
    for (const side of [-1, 1]) {
      const [x, z] = uphillPoint(start - 8.4 * side, 7.1 * side);
      const pole = anchored(x, z);
      pole(x, 2.81, z, 0.18, 6.39, 0.18, 0x56534e);
      pole(x, 5.39, z, 0.44, 1.33, 0.47, 0x282927, angle);
      if (block === junctions.length - 1) continue;
      for (let j = 0; j < 4; j++) {
        const seed = block * 31 + side * 3 + j * 7.8;
        const [tx, tz] = uphillPoint(
          start + 20 + j * 18 + 3 * Math.sin(seed),
          side * 7.35,
        );
        if (Math.cos(seed * 0.86) > 0.68) continue;
        plantings.push(tx, tz, -0.27, 5.1 + 4.1 * Math.sin(seed * 1.27) ** 2);
      }
      const u = start + 27 + 32 * (0.5 + 0.5 * Math.cos(block * 4 + side * 17));
      const [cx, cz] = uphillPoint(u, side * 4.38);
      const car = anchored(cx, cz);
      const paint = colors[(block + (side === 1 ? 1 : 0)) % colors.length]!;
      car(cx, 0.28, cz, 4.36, 1.05, 1.83, paint, angle);
      car(cx, 1.09, cz, 3.09, 0.66, 1.69, 0x35414b, angle, 0, 0.24);
      car(cx, 1.46, cz, 2.37, 0.13, 1.34, paint, angle);
    }
  }
}
