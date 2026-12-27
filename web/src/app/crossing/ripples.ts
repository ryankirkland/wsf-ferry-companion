import { plane } from "./ocean";
import { random, type Gpu } from "./gpu";

// Evolve two periodic height gradients on a small grid. Integer modes
// keep the tile seamless, with deep-water dispersion per wavelength.
// The patches have no common repeat within the visible near field.
const count = 32;
export function waveModes() {
  const rand = random(25281);
  const modes = new Float32Array(count * 4);
  for (let i = 0; i < count; i++) {
    const span = i < 16 ? 57 : 8.6;
    const frequency = 7 + Math.pow(rand(), 1.5) * 42;
    // Cross swell cuts the locally wind-driven crests into short runs.
    const direction = i % 4 === 1 ? 0.46 : -0.82;
    const angle = direction + (rand() + rand() - 1) * 1.16;
    const x = Math.round(frequency * Math.cos(angle)),
      z = Math.round(frequency * Math.sin(angle));
    const k = (2 * Math.PI * Math.hypot(x, z)) / span;
    modes.set([x, z, Math.sqrt(9.81 * k), rand() * 2 * Math.PI], 4 * i);
  }
  return modes;
}
const fragment = `#version 300 es
precision highp float;
in vec2 uv;
uniform float time;
uniform vec4 modes[32];
out vec4 color;
vec2 band(int start){
 vec2 gradient=vec2(0.);
 for(int j=0;j<16;j++){
   vec4 m=modes[start+j];
   float phase=6.2831853*dot(uv,m.xy)-time*m.z+m.w;
   gradient+=normalize(m.xy)*sin(phase);
 }
 return gradient;
}
void main(){
 color=.5+.0625*vec4(band(0),band(16));
}`;

export function ripples(gl: WebGL2RenderingContext, device: Gpu) {
  const activate = device.program(plane, fragment);
  gl.uniform4fv(activate()["modes[0]"]!, waveModes());
  const waves = device.texture(10, 256, 256, null);
  for (const axis of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T])
    gl.texParameteri(gl.TEXTURE_2D, axis, gl.REPEAT);
  gl.texParameteri(
    gl.TEXTURE_2D,
    gl.TEXTURE_MIN_FILTER,
    gl.LINEAR_MIPMAP_LINEAR,
  );
  const target = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, target);
  gl.framebufferTexture2D(
    gl.FRAMEBUFFER,
    gl.COLOR_ATTACHMENT0,
    gl.TEXTURE_2D,
    waves,
    0,
  );
  device.cleanup.push(() => gl.deleteFramebuffer(target));
  let previous = -1;
  return (time: number) => {
    if (previous === time) return;
    previous = time;
    gl.bindFramebuffer(gl.FRAMEBUFFER, target);
    gl.viewport(0, 0, 256, 256);
    gl.disable(gl.DEPTH_TEST);
    gl.uniform1f(activate().time!, time);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.enable(gl.DEPTH_TEST);
    gl.activeTexture(gl.TEXTURE10);
    gl.generateMipmap(gl.TEXTURE_2D);
  };
}
