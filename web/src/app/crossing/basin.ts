// Outer floats form the exposed edge of Bremerton Marina. World
// space is east and south in metres, with the basin to the left.
export const breakwaterPath = [
  [202.5, 29.5],
  [316, -39.5],
  [348, -114],
  [376, -180.5],
  [358, -287.5],
  [334, -308],
] as const;

// Intersect the inside half planes. Leave the two open ends porous
// by fading the lee effect toward the fairways and the shore.
export const basinShelter = `
float basinShelter(vec2 p){
 if(p.x<70.||p.x>400.||p.y>30.||p.y< -310.)return 0.;
 float inside=min(p.x-70.,p.y+310.);
 ${breakwaterPath
   .slice(1)
   .map(([x, z], i) => {
     const [px, pz] = breakwaterPath[i]!;
     const dx = x - px,
       dz = z - pz;
     const span = Math.hypot(dx, dz);
     return `inside=min(inside,dot(p-vec2(${px.toFixed(1)},${pz.toFixed(1)}),vec2(${(dz / span).toFixed(6)},${(-dx / span).toFixed(6)})));`;
   })
   .join("\n")}
 return smoothstep(1.5,26.,inside)*smoothstep(-310.,-241.,p.y)*smoothstep(70.,174.,p.x)*(1.-smoothstep(-64.,24.,p.y));
}
`;
