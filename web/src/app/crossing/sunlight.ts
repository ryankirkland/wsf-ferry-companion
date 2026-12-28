import type { Gpu } from "./gpu";

// Share the same projection between the depth-only pass and its receivers.
// Snap the origin to shadow texels to keep dock edges still as the vessel moves.
export const sunProjection = `
uniform vec3 sun;
uniform bool dusk,night;
uniform bool lightCamera;
vec3 lightPosition(vec3 p){
 vec3 across=normalize(vec3(-sun.z,0.,sun.x));
 vec3 vertical=cross(across,sun);
 vec3 origin=vec3(boat.x,0.,boat.y);
 vec2 center=vec2(dot(origin,across),dot(origin,vertical));
 vec2 plane=vec2(dot(p,across),dot(p,vertical))-round(center*8.)*.125;
 return vec3(plane/128.,-dot(p-origin,sun)/460.);
}
`;
export const lighting = `
uniform highp sampler2DShadow sunDepth;
float sunshine(vec3 world,bool horizontal){
 vec3 p=.5+.5*lightPosition(world);
 float border=max(abs(p.x-.5),abs(p.y-.5));
 // At grazing sun angles a water receiver can be inside the map
 // in XY but beyond the far plane. A failed comparison there casts
 // a rectangular shadow over the open bay even on empty texels.
 border=max(border,abs(p.z-.5));
 if(border>.5)return 1.;
 // On a level apron the exact change in receiver depth is known.
 // A single filtered texel covers 12.5 cm, or 25.2 cm of depth
 // at this sun angle. Keep a small margin for interpolation.
 p.z-=horizontal?.00032:.00072;
 float gradient=horizontal?256./920.*length(sun.xz)/sun.y:0.;
 float visibility=0.;
 for(int i=0;i<4;i++){
  vec2 offset=vec2(i&1,i>>1)-.5;
  vec2 uv=offset/(horizontal?1640.:1120.);
  visibility+=texture(sunDepth,p+vec3(uv,uv.y*gradient))*.25;
 }
 return mix(visibility,1.,smoothstep(.41,.5,border));
}
float sunshine(vec3 world){return sunshine(world,false);}
vec3 daylight(vec3 color,vec3 world,bool horizontal){
 return color*mix((dusk?vec3(.41,.49,.66):vec3(.58,.69,.8)), (dusk?vec3(1.24,.814,.53):vec3(1.065,1.046,1.)),sunshine(world,horizontal));
}
vec3 daylight(vec3 color,vec3 world){return daylight(color,world,false);}
`;
export const depthOnly = `#version 300 es
precision highp float;
void main() {}
`;

export function shadows(gl: WebGL2RenderingContext, device: Gpu) {
  const map = gl.createTexture(),
    target = gl.createFramebuffer();
  gl.activeTexture(gl.TEXTURE3);
  gl.bindTexture(gl.TEXTURE_2D, map);
  gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, 2048, 2048);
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
  device.cleanup.push(() => {
    gl.deleteTexture(map);
    gl.deleteFramebuffer(target);
  });
  return () => {
    gl.bindFramebuffer(gl.FRAMEBUFFER, target);
    gl.viewport(0, 0, 2048, 2048);
    gl.clear(gl.DEPTH_BUFFER_BIT);
  };
}
