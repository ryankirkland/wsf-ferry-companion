import type { Gpu } from "./gpu";
import { surface } from "./shipyard";

// Project the stationary ship along nine directions in its own frame.
// Shear parallel to the deck keeps the long axis horizontal in every
// tile. A single depth atlas survives turns, heave and camera changes.
const projection = `
vec2 skySlope(int i){
 return vec2(i%3-1,i/3-1)*1.22;
}
vec2 skyPlane(vec3 p,vec2 slope){
 #ifdef PASSENGER
 // The smaller fleet fits a tighter tile even at maximum shear.
 // Keep the same texture budget and the same projection for both passes.
 return (p.zx-(p.y-6.5)*slope)/vec2(64.,36.);
 #else
 return (p.zx-(p.y-11.)*slope)/vec2(136.,62.);
 #endif
}
`;

export const skyAccess =
  projection +
  `
uniform highp sampler2DShadow skyDepth;
float skyAccess(vec3 p,vec3 normal){
 mat2 basis=mat2(-boat.w,boat.z,boat.z,boat.w);
 normal.xz=basis*normal.xz;
 #ifdef PASSENGER
 p+=normal*.069;
 #else
 p+=normal*.122;
 #endif
 float openLight=0.,total=0.;
 for(int i=0;i<9;i++){
   vec2 slope=skySlope(i);
   vec3 dir=normalize(vec3(slope.y,1.,slope.x));
   float weight=max(.03,dot(dir,normal))*dir.y;
   vec2 at=(vec2(i%3,i/3)+.5+skyPlane(p,slope))/3.;
   float depth=.5-(p.y-11.)/32.;
   openLight+=weight*texture(skyDepth,vec3(at,depth-.002));
   total+=weight;
 }
 return openLight/total;
}
`;

export function bakeSkylight(
  gl: WebGL2RenderingContext,
  device: Gpu,
  shell: string,
) {
  const activate = device.program(
    `#version 300 es
 precision highp float;
 layout(location=0) in vec3 position;
 layout(location=3) in float kind;
 uniform int tile;
 out vec3 localPoint;
 flat out int material;
 ${projection}
 void main(){
   localPoint=position;
   material=int(kind);
   gl_Position=vec4(2.*skyPlane(position,skySlope(tile)),(11.-position.y)/16.,1.);
   if(material>=${surface.watch}||material==${surface.flag})gl_Position=vec4(2.,2.,2.,1.);
 }`,
    `#version 300 es
 precision highp float;
 ${shell}
 void main(){if(opening())discard;}`,
  );
  return (
    count: number,
    ports: Float32Array,
    launch: number,
    scaleZ: number,
  ) => {
    const map = gl.createTexture(),
      target = gl.createFramebuffer();
    const w = 1024,
      h = 448;
    gl.activeTexture(gl.TEXTURE12);
    gl.bindTexture(gl.TEXTURE_2D, map);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT16, w * 3, h * 3);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(
      gl.TEXTURE_2D,
      gl.TEXTURE_COMPARE_MODE,
      gl.COMPARE_REF_TO_TEXTURE,
    );
    gl.bindFramebuffer(gl.FRAMEBUFFER, target);
    gl.framebufferTexture2D(
      gl.FRAMEBUFFER,
      gl.DEPTH_ATTACHMENT,
      gl.TEXTURE_2D,
      map,
      0,
    );
    gl.drawBuffers([gl.NONE]);
    gl.readBuffer(gl.NONE);
    gl.enable(gl.DEPTH_TEST);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    const u = activate();
    gl.uniform4fv(u.ports!, ports);
    gl.uniform1f(u.launch!, launch);
    gl.uniform1f(u.scaleZ!, scaleZ);
    for (let i = 0; i < 9; i++) {
      gl.viewport((i % 3) * w, Math.floor(i / 3) * h, w, h);
      gl.uniform1i(u.tile ?? null, i);
      gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_INT, 0);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.deleteFramebuffer(target);
    return () => gl.deleteTexture(map);
  };
}
