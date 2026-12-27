import { harbor, promenade } from "./harbor";
import { depthOnly } from "./sunlight";
import { relief, type Apply } from "./forest";
import { boxes, upload } from "./boxes";
import { random, type Gpu } from "./gpu";
import { common } from "./ocean";

const vertex =
  relief +
  `
layout(location=0) in vec3 center;
layout(location=1) in vec3 size;
layout(location=2) in vec3 paint;
layout(location=3) in vec3 shape;
out vec3 pigment;
flat out vec3 facade;
const int order[6]=int[6](0,1,2,2,1,3);
void main(){
 int face=gl_VertexID/6;
 int i=order[gl_VertexID%6];
 float side=face%2==0?1.:-1.;
 vec3 corner=vec3(float(i%2)*2.-1.,float(i/2)*2.-1.,side);
 if(face>=4)corner=corner.zxy;
 else if(face>=2)corner=corner.yzx;
 vec3 p=corner*.5*size;
 p.xz*=1.-shape.z*max(0.,corner.y);
 detail=vec3(face>=4?p.z:p.x,p.y,face>=2&&face<4?0.:shape.y);
 float c=cos(shape.x),s=sin(shape.x);
 if(shape.y<0.)p.zy=mat2(c,s,-s,c)*p.zy;
 else p.xz=mat2(c,s,-s,c)*p.xz;
 float y=max(0.,elevation(center.xz,shore(center.xz)));
 world=p+center+vec3(0.,y,0.);
 float facing=face<2?-s*side:c*side;
 float slope=face<2?c*side:s*side;
 float light=max(0.,dot(sun.xz,vec2(facing,slope)));
 facade=vec3(fract(center.x*.371+center.z*.179),size.y,light);
 pigment=paint*(face>=2&&face<4?.86:.6+.42*light);

 gl_Position=project(world);
}`;
const fragment =
  common +
  `
centroid in vec3 detail;
in vec3 world;
in vec3 pigment;
flat in vec3 facade;
out vec4 color;
void main(){
 vec3 c=pigment;
 float wear=n(world.xz*.19+world.y*.58)*.35+n(world.xz*1.86)*.65;
 c*=.82+.31*wear;
 c*=.52+.48*smoothstep(0.,3.2,world.y);
 if(detail.z>.5){
 float glassTower=step(45.,facade.y)*step(.26,facade.x);
 vec2 grid=detail.xy/vec2(2.+facade.x*1.8,3.35+facade.x*.42);
 vec2 cell=fract(grid);
 vec2 aa=min(vec2(.47),.5*fwidth(grid)+.01);
 vec2 frame=mix(vec2(.15,.18),vec2(.044,.075),glassTower);
 vec2 panes=smoothstep(frame-aa,frame+aa,.5-abs(cell-.5));
 float pane=panes.x*panes.y;
 float variation=n(floor(grid)+facade.x*87.);
 float floorLight=n(vec2(floor(grid.y),facade.x*92.));
 float reflection=smoothstep(12.,124.,world.y)*(.42+.58*facade.x);
 vec3 glass=mix(vec3(.053,.092,.11),vec3(.5,.64,.715),reflection);
 glass+=vec3(.18,.169,.134)*variation+.077*floorLight;
 glass+=vec3(.57,.4,.19)*smoothstep(.92,1.,variation);
 float far=smoothstep(670.,2150.,length(world-eye));
 c=mix(c,glass,mix(pane,.46+.27*glassTower,far));
 c*=.7+.3*smoothstep(2.,32.,world.y);
 c+=vec3(.15,.105,.04)*facade.z;
 }
 color=vec4(fog(daylight(c,world),length(world-eye)),1.);
}`;
export function city(
  gl: WebGL2RenderingContext,
  device: Gpu,
  blocks: [number, number, number, number, number, number, number][],
) {
  const use = device.program(vertex, fragment);
  const depth = device.program(vertex, depthOnly);
  const { add, data } = boxes(),
    rand = random(417);
  for (const [x, z, w, d, h, pier, angle] of blocks) {
    if (pier && x < 300 && z < 120 && x > 0) {
      harbor(add, x, z, w, d, angle);
      continue;
    }
    if (!w || !d || w > 380 || d > 380) continue;
    if (pier) {
      if (w * d > 410) add(x, 3.08, z, w, 0.55, d, 0x575d5b, angle);
      add(x, 2, z, w, 1.6, d, 0x918b7f, angle);
      for (const i of [-1, 1])
        for (const j of [-1, 1]) {
          const a = i * w * 0.44,
            b = j * d * 0.44;
          add(
            x + a * Math.cos(angle) - b * Math.sin(angle),
            0.8,
            z + b * Math.cos(angle) + a * Math.sin(angle),
            1.6,
            5,
            1.6,
            0x393635,
          );
        }
      continue;
    }
    if (x === 20746 && z === -6505) continue;
    const home = x > 800 && x < 12500;
    const height =
      h || (home ? 5 + rand() * 3 : 6 + rand() * Math.min(27, w * 0.55));
    const palette = home
      ? [0xe5dacc, 0xbab3a7, 0x9a9386]
      : [0xa4afb3, 0x8f9598, 0xc2b29c, 0x8a7470, 0xb7b9b3];
    const shade = palette[Math.floor(rand() * palette.length)]!;
    add(x, height * 0.5 - 2, z, w, height + 4, d, shade, angle, 1);
    add(
      x,
      height + 0.6,
      z,
      w + 1,
      home ? 3 : 1.2,
      d + 1,
      home ? 0x524c45 : 0x686f72,
      angle,
      0,
      home ? 0.83 : 0,
    );
    if (height > 48) {
      for (let j = 1; j * 14 < height; j++)
        add(x, j * 14, z, w + 0.7, 0.52, d + 0.7, 0x586168, angle);
      for (let j = -1; j <= 1; j++)
        add(
          x + Math.cos(angle) * w * 0.18 * j,
          height + 6,
          z + Math.sin(angle) * w * 0.18 * j,
          4,
          3,
          6,
          0xa4a5a1,
          angle,
        );
      if (height > 110) add(x, height + 10, z, 0.7, 18, 0.7, 0x818887);
    }
    if (height > 40) add(x, height + 2, z, w * 0.45, 6, d * 0.62, shade, angle);
  }
  // Columbia Center's stepped dark volumes and the Space Needle's flared saucer.
  for (let j = 0; j < 3; j++)
    add(
      22138 + j * 14,
      137 - j * 9,
      -4749 + j * 12,
      39,
      279 - j * 18,
      38,
      0x253441,
      0.97,
      1,
    );
  for (const [y, w, h, taper] of [
    [63, 24, 126, 0.7],
    [133, 10, 25, -1.7],
    [145, 39, 7, -0.15],
    [151, 43, 6, 0.28],
    [164, 4, 40, 0.84],
  ] as const) {
    for (let j = 0; j < 4; j++)
      add(
        20746,
        y,
        -6505,
        w,
        h,
        w,
        y === 145 ? 0x444b50 : 0xd8d6cd,
        (j * Math.PI) / 8,
        0,
        taper,
      );
  }
  // Smith Tower lantern and the Great Wheel on Pier 57. Negative facade
  // values rotate a strut in the vertical plane instead of in plan.
  add(22068, 84, -4450, 19, 45, 19, 0xe1d7c4, 0.97, 1);
  add(22068, 122, -4450, 21, 32, 21, 0xe1d7c4, 0.97, 0, 0.95);
  const steel = 0xe3e4e0;
  for (let j = 0; j < 42; j++) {
    const angle = (j * Math.PI) / 21;
    const dy = Math.sin(angle),
      dz = Math.cos(angle);
    add(21258, 30 + 25 * dy, -4910 + 25 * dz, 2.2, 2.2, 2.2, steel);
    add(21258, 30 + 25 * dy, -4910 + 25 * dz, 0.72, 4.1, 0.7, steel, angle, -1);
    if (j % 2 === 0)
      add(
        21258,
        30 + 12.5 * dy,
        -4910 + 12.5 * dz,
        0.36,
        0.36,
        25,
        steel,
        angle,
        -1,
      );
  }
  for (const side of [-1, 1])
    add(21258, 15, -4910 + side * 6, 2, 32, 1.8, steel, side * 0.38, -1);
  // Terminal sheds, aprons, transfer spans and timber dolphins.
  for (const [x, z, a] of [
    [21531, -4466, 0],
    [-49, -26, 0.8],
  ] as const) {
    add(x, 2, z, 120, 2, 112, 0x736e67, a);
    add(x, 8, z, 85, 10, 32, 0xc1bdb1, a, 1);
    add(x, 14, z, 92, 2, 39, 0x42616a, a);
  }
  for (const z of [-4480, -4433, -4518, -4561]) {
    for (let j = 0; j < 5; j++) add(21441 + j * 8, 4, z, 2, 10, 2, 0x555046);
    add(21457, 8, z, 36, 0.8, 2.3, 0xe4b458);
  }
  for (const z of [-4450, -4506, -4547]) {
    add(21487, 3, z, 60, 1.1, 15, 0x63696a);
    for (const sign of [-1, 1]) {
      add(21472, 8.5, z + sign * 8.3, 2.4, 15, 1.9, 0x809d9b);
      add(21476, 4.1, z + sign * 7.7, 40, 0.46, 0.36, 0xf3ba56);
      for (let j = 0; j < 6; j++)
        add(21473, 3.6 + j * 2, z + sign * 8.3, 0.7, 0.17, 2.4, 0xc6cccd);
    }
    add(21472, 15, z, 2, 1.9, 19, 0x85a9a9);
    add(21472, 16.4, z, 3, 0.35, 22, 0x425f64);
  }
  promenade(add);
  const draw = upload(gl, device, data);
  return (apply: Apply, shadow = false) => {
    apply(shadow ? depth : use);
    draw();
  };
}
