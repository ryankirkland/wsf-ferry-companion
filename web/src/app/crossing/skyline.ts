import type { Gpu } from "./gpu";

// Adjacent overhead views cover both waterfronts at 2 m per texel.
// A top-down projection also lets us test reflected rays against nearby roofs.
export const roofProjection = `
uniform bool overhead;
uniform bool westernMap;
#ifdef REGIONAL
const vec2 westOrigin=PORT_A;
#elif defined(WESTERN_RAMP)
// Passenger routes keep the Seattle half of the atlas. The western
// half must follow the selected pier across chart projections.
const vec2 westOrigin=WESTERN_RAMP;
#elif defined(EAGLE_HARBOR)
const vec2 westOrigin=vec2(8550.,-6700.);
#else
const vec2 westOrigin=vec2(0.);
#endif
vec2 overheadUV(vec2 p){
 #ifdef REGIONAL
 return westernMap?(p-PORT_A)/vec2(2048.,4096.)+.5:(p-PORT_B)/4096.+.5;
 #else
 return westernMap?(p-westOrigin)/vec2(2048.,4096.)+.5:(p-vec2(21500.,-4950.))/4096.+.5;
 #endif
}
vec2 district(vec2 p){
 #ifdef REGIONAL
 vec2 texel=distance(p,PORT_A)<distance(p,PORT_B)?p-PORT_A+vec2(1024.,2048.):p-PORT_B+vec2(4096.,2048.);
 #else
 vec2 texel=p.x<max(10000.,westOrigin.x+1024.)?p-westOrigin+vec2(1024.,2048.):p-vec2(17404.,-6998.);
 #endif
 return texel/vec2(6144.,4096.);
}
`;

export const canyonLight = `
uniform highp sampler2D roofDepth;
float rooftop(vec2 uv){
 return 400.*(1.-textureLod(roofDepth,uv,0.).r);
}
// Filter the visibility of a surface, not its height. A single pile
// should only affect its fraction of the wave footprint. This keeps
// the distortion continuous as a ray crosses a roof texel boundary.
vec2 roofSample(vec2 at, float low, float high){
 vec2 dims=vec2(textureSize(roofDepth,0));
 vec2 local=at*dims-.5;
 vec2 f=fract(local);
 vec2 q=(floor(local)+.5)/dims;
 vec4 heights=vec4(rooftop(q),rooftop(q+vec2(1.,0.)/dims),
   rooftop(q+vec2(0.,1.)/dims),rooftop(q+1./dims));
 vec4 masks=smoothstep(vec4(low),vec4(high),heights);
 vec4 weights=vec4(1.-f.x,f.x,1.-f.x,f.x)*vec4(1.-f.y,1.-f.y,f.y,f.y);
 vec4 covered=weights*masks;
 float fraction=dot(covered,vec4(1.));
 float brightness=dot(covered,smoothstep(vec4(18.),vec4(123.),heights));
 return vec2(fraction,brightness/max(.0001,fraction));
}
float roofCoverage(vec2 at,float low,float high){
 return roofSample(at,low,high).x;
}
// Return the fraction of open sky and a proxy for the brightness of
// the nearest reflecting wall. Reuse the same roof samples for both.
vec2 sightline(vec3 p,vec3 ray){
 float result=1.;
 float distance=5.;
 float wallLight=0.;
 for(int i=0;i<10;i++){
   vec3 q=p+ray*distance;
   vec2 hit=roofSample(district(q.xz),q.y+.65,q.y+2.5+distance*.059);
   float visible=1.-hit.x;
   float occlusion=max(0.,result-visible);
   wallLight+=occlusion*(.35+.42*hit.y+.23*smoothstep(12.,61.,q.y));
   result=min(result,visible);
   distance*=1.63;
 }
 return vec2(result,wallLight);
}
float visibility(vec3 p,vec3 ray){
 return sightline(p,ray).x;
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
