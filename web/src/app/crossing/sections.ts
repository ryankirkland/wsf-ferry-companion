import { relief } from "./forest";
import { roofProjection } from "./skyline";

type Point = [number, number];
type Part = [number, number, number, string, Point[], number[]];
export type Sections = Record<number, Part[]>;

// All sections of a tower share one terrain sample. Coordinates in the
// file are decimetre offsets from that anchor. Walls follow the ring
// counterclockwise. Only the roof and soffit need triangulation offline.
export function extrude(
  mesh: number[],
  x: number,
  z: number,
  parts: Part[],
  fallback: number,
) {
  for (const [low, top, tint, material, ring, triangles] of parts) {
    const glass = material === "glass" || material === "mirror";
    const paint =
      tint ||
      (glass
        ? 0x648492
        : material === "brick"
          ? 0xa16552
          : material === "stone"
            ? 0xcfc4a7
            : fallback);
    const r = (paint >> 16) / 255,
      g = ((paint >> 8) & 255) / 255,
      b = (paint & 255) / 255;
    const base = low || -6;
    const type = material === "deck" ? 0 : glass ? 3 : material ? 4 : 1;
    function vertex(
      p: Point,
      h: number,
      nx: number,
      nz: number,
      u: number,
      kind: number,
    ) {
      mesh.push(
        x + p[0] * 0.1,
        h,
        z + p[1] * 0.1,
        r,
        g,
        b,
        nx,
        nz,
        u,
        kind,
        top,
        base,
        x,
        z,
      );
    }
    for (let i = 0; i < ring.length; i++) {
      const a = ring[i]!,
        b = ring[(i + 1) % ring.length]!;
      const dx = b[0] - a[0],
        dz = b[1] - a[1],
        l = Math.hypot(dx, dz);
      const wall = (p: Point, h: number) =>
        vertex(p, h, dz / l, -dx / l, p === a ? 0 : l * 0.1, type);
      wall(a, base);
      wall(b, base);
      wall(a, top);
      wall(a, top);
      wall(b, base);
      wall(b, top);
    }
    for (const index of triangles) vertex(ring[index]!, top, 0, 0, 0, 0);
    if (low > 0)
      for (const index of triangles) vertex(ring[index]!, base, 0, 0, 0, 0);
  }
}
export const sectionVertex =
  relief +
  roofProjection +
  `
layout(location=0) in vec3 position;
layout(location=1) in vec3 paint;
layout(location=2) in vec3 face;
layout(location=3) in vec3 section;
layout(location=4) in vec2 foundation;
out vec3 pigment;
flat out vec3 facade;
flat out vec2 wall;
flat out float tangentSign;
flat out int pavement;
void main(){
 world=position+vec3(0.,max(0.,elevation(foundation,shore(foundation))),0.);
 wall=face.xy;
 tangentSign=-1.;
 float light=max(0.,dot(sun.xz,wall));
 facade=vec3(fract(dot(foundation,vec2(.371,.179))),section.y-section.z,light);
 detail=vec3(face.z,position.y-section.z,section.x);
 pigment=section.x==0.?mix(paint,vec3(.32,.34,.345),.71):paint*(.6+.42*light);
 pavement=0;
 gl_Position=overhead?vec4(overheadUV(world.xz)*2.-1.,1.-world.y/200.,1.):project(world);
}`;
