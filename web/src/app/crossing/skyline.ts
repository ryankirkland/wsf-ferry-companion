import type { Gpu } from "./gpu";

// One overhead depth capture covers the Seattle waterfront at 2 m per texel.
// A top-down projection also lets us test reflected rays against nearby roofs.
export const roofProjection = `
uniform bool overhead;
vec2 district(vec2 p){return (p-vec2(21500.,-4950.))/4096.+.5;}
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
  draw: () => void,
) {
  const map = gl.createTexture(),
    target = gl.createFramebuffer();
  gl.activeTexture(gl.TEXTURE8);
  gl.bindTexture(gl.TEXTURE_2D, map);
  gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT16, 2048, 2048);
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
  gl.viewport(0, 0, 2048, 2048);
  gl.clear(gl.DEPTH_BUFFER_BIT);
  draw();
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  gl.deleteFramebuffer(target);
  device.cleanup.push(() => gl.deleteTexture(map));
}
