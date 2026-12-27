import { plane } from "./ocean";
import type { Gpu } from "./gpu";

const fragment = `#version 300 es
precision highp float;
in vec2 uv;
uniform sampler2D frame;
out vec4 color;
void main(){
 vec3 c=textureLod(frame,uv,0.).rgb;
 // Two scales of veiling light, plus a restrained local contrast curve.
 vec3 near=textureLod(frame,uv,2.4).rgb;
 vec3 wide=textureLod(frame,uv,5.7).rgb;
 vec3 haze=max(near-.64,0.)*.11+max(wide-.54,0.)*.14;
 c+=.094*(c-near)+.064*(c-wide);
 c=mix(c,c*c*(3.-2.*c),.155);
 c+=vec3(.012,.022,.031)*(1.-c)*(1.-c);
 c+=haze*vec3(1.,.93,.84);
 c*=1.-.24*dot(uv-.5,uv-.5);
 float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));
 color=vec4(c+(grain-.5)*.013,1.);
}`;

// Read the resolved canvas so geometry, sky and reflections share one
// exposure. Omit the extra copy when the adaptive renderer is under load.
export function lens(gl: WebGL2RenderingContext, device: Gpu) {
  const use = device.program(plane, fragment);
  const texture = gl.createTexture();
  device.cleanup.push(() => gl.deleteTexture(texture));
  gl.activeTexture(gl.TEXTURE7);
  gl.bindTexture(gl.TEXTURE_2D, texture);
  for (const axis of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T])
    gl.texParameteri(gl.TEXTURE_2D, axis, gl.CLAMP_TO_EDGE);
  gl.texParameteri(
    gl.TEXTURE_2D,
    gl.TEXTURE_MIN_FILTER,
    gl.LINEAR_MIPMAP_LINEAR,
  );
  let width = 0,
    height = 0;
  return (w: number, h: number) => {
    gl.activeTexture(gl.TEXTURE7);
    if (w !== width || h !== height) {
      gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        gl.RGB8,
        w,
        h,
        0,
        gl.RGB,
        gl.UNSIGNED_BYTE,
        null,
      );
      width = w;
      height = h;
    }
    gl.copyTexSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 0, 0, w, h);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.disable(gl.DEPTH_TEST);
    gl.uniform1i(use().frame!, 7);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.enable(gl.DEPTH_TEST);
  };
}
