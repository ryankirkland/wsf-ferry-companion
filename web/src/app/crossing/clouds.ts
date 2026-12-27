import type { Gpu } from "./gpu";
import { plane, common } from "./ocean";

// Integrate a marine cloud bank once per change of light. Store premultiplied scattered light and optical coverage.
// Each azimuth sees the same 3D density field, including across north.
const fragment =
  common +
  `
in vec2 uv;
out vec4 color;
float volume(vec3 p){
  float slice=floor(p.y);
  vec2 shift=vec2(37.,71.);
  vec2 q=p.xz+slice*shift;
  float t=fract(p.y);
  return mix(n(q),n(q+shift),t*t*(3.-2.*t));
}
float bulk(vec3 p){
  return .62*volume(p)+.24*volume(p*2.17+7.3)+.14*volume(p*4.41);
}
void main(){
  float azimuth=uv.x*6.2831853;
  float altitude=uv.y*1.5707963;
  vec3 ray=vec3(cos(azimuth)*cos(altitude),sin(altitude),sin(azimuth)*cos(altitude));
  color=vec4(0.);
  if(ray.y<.035)return;
  float stride=.84/24.;
  float offset=.34+.32*n(gl_FragCoord.xy);
  for(int i=0;i<24;i++){
    float h=(float(i)+offset)*stride;
    vec3 p=ray*((1.+h)/(ray.y+.034));
    p.y=h*1.48;
    p+=vec3(14.,37.,7.);
    float base=bulk(p);
    float limit=.536+.34*h*h+.1*(1.-smoothstep(0.,.12,h));
    if(base<limit-.126)continue;
    float curl=.62*volume(p*10.31)+.26*volume(p*21.4)+.12*volume(p*47.);
    float density=smoothstep(limit-.03,limit+.096,base+.19*(curl-.5));
    float shadow=bulk(p+.23*sun);
    float scatter=clamp(.59+2.8*(base-shadow)+.44*h-.29*density,0.,1.);
    vec3 vapor=mix((dusk?vec3(.245,.209,.324):vec3(.39,.47,.579)), (dusk?vec3(1.15,.596,.36):vec3(1.,.974,.901)),scatter);
    float opacity=1.-exp(-density*.36/(ray.y+.21));
    color+=vec4(vapor,1.)*opacity*(1.-color.a);
    if(color.a>.995)break;
  }
}`;

export function clouds(gl: WebGL2RenderingContext, device: Gpu) {
  const draw = device.program(plane, fragment);
  const map = device.texture(11, 2048, 512, null);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
  const target = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, target);
  gl.framebufferTexture2D(
    gl.FRAMEBUFFER,
    gl.COLOR_ATTACHMENT0,
    gl.TEXTURE_2D,
    map,
    0,
  );
  device.cleanup.push(() => gl.deleteFramebuffer(target));
  return () => {
    gl.bindFramebuffer(gl.FRAMEBUFFER, target);
    gl.viewport(0, 0, 2048, 512);
    gl.disable(gl.DEPTH_TEST);
    gl.uniform1i(draw().noiseMap!, 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.enable(gl.DEPTH_TEST);
  };
}
