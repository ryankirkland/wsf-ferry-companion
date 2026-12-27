import type { Gpu } from "./gpu";

// Adjacent overhead views cover both waterfronts at 2 m per texel.
// A top-down projection also lets us test reflected rays against nearby roofs.
export const roofProjection = `
uniform bool overhead;
uniform bool westernMap;
vec2 overheadUV(vec2 p){
 return westernMap?p/vec2(2048.,4096.)+.5:(p-vec2(21500.,-4950.))/4096.+.5;
}
vec2 district(vec2 p){
 vec2 texel=p.x<10000.?p+vec2(1024.,2048.):p-vec2(17404.,-6998.);
 return texel/vec2(6144.,4096.);
}
`;

export const canyonLight = `
uniform highp sampler2D roofDepth;
float rooftop(vec2 uv){
 return 400.*(1.-textureLod(roofDepth,uv,0.).r);
}
float visibility(vec3 p,vec3 ray){
 float result=1.;
 float distance=5.;
 for(int i=0;i<10;i++){
   vec3 q=p+ray*distance;
   float height=rooftop(district(q.xz))-q.y;
   result=min(result,1.-smoothstep(.65,2.5+distance*.059,height));
   distance*=1.63;
 }
 return result;
}
`;

export function skyline(
  gl: WebGL2RenderingContext,
  device: Gpu,
  draw: (western: boolean) => void,
) {
  const map = gl.createTexture(),
    target = gl.createFramebuffer();
  gl.activeTexture(gl.TEXTURE8);
  gl.bindTexture(gl.TEXTURE_2D, map);
  gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT16, 3072, 2048);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
  for (const axis of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T])
    gl.texParameteri(gl.TEXTURE_2D, axis, gl.CLAMP_TO_EDGE);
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
  gl.viewport(0, 0, 1024, 2048);
  draw(true);
  gl.viewport(1024, 0, 2048, 2048);
  draw(false);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  gl.deleteFramebuffer(target);
  device.cleanup.push(() => gl.deleteTexture(map));
}
