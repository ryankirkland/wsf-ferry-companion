import { plane } from "./ocean";
import type { Gpu } from "./gpu";

const fragment = `#version 300 es
precision highp float;
in vec2 uv;
uniform sampler2D frame;
uniform bool grade,dusk;
out vec4 color;
void main(){
 if(!grade){
   color=vec4(textureLod(frame,uv,0.).rgb,1.);
   return;
 }
 // A subpixel reconstruction along the dominant edge takes the
 // staircase off diagonal rails without blurring a whole window row.
 vec2 px=1./vec2(textureSize(frame,0));
 vec3 c=textureLod(frame,uv,0.).rgb;
 vec3 luma=vec3(.2126,.7152,.0722);
 vec3 nw=textureLod(frame,uv+px*vec2(-.65,.65),0.).rgb;
 vec3 ne=textureLod(frame,uv+px*.65,0.).rgb;
 vec3 sw=textureLod(frame,uv-px*.65,0.).rgb;
 vec3 se=textureLod(frame,uv+px*vec2(.65,-.65),0.).rgb;
 vec2 slope=vec2(dot(nw+ne-sw-se,luma),dot(nw+sw-ne-se,luma));
 float span=length(slope);
 vec2 stepUV=.78*px*slope/max(span,.001);
 vec3 along=.5*(textureLod(frame,uv+stepUV,0.).rgb+textureLod(frame,uv-stepUV,0.).rgb);
 // A thin strut or isolated pane can be much brighter than both
 // sides. Reconstruct its coverage from the same four samples.
 // On a straight step the difference from the mean equals a
 // quarter of the axial slope. Discount most of it so a sharp
 // silhouette stays sharp and only the narrow ridge is filtered.
 vec3 mean=.25*(nw+ne+sw+se);
 float curvature=abs(dot(c-mean,luma));
 float edge=.25*max(abs(slope.x),abs(slope.y));
 float isolated=smoothstep(.002,.066,max(0.,curvature-.95*edge));
 c=mix(c,along,.46*smoothstep(.08,.36,span));
 // Keep a small continuous contribution as a ridge crosses a
 // pixel and its classification switches between edge and line.
 c=mix(c,mean,.17+.53*isolated);
 // Two scales of veiling light, plus a restrained local contrast curve.
 vec3 near=textureLod(frame,uv,2.4).rgb;
 vec3 wide=textureLod(frame,uv,5.7).rgb;
 vec3 haze=max(near-.64,0.)*.11+max(wide-.54,0.)*.14;
 c+=.042*(c-near)+.071*(c-wide);
 c=mix(c,c*c*(3.-2.*c),.155);
 c+=vec3(.012,.022,.031)*(1.-c)*(1.-c);
 if(dusk){c+=haze*vec3(1.,.84,.61)*1.4;
 c=mix(c*vec3(.765,.824,.986)+vec3(.017,.003,.014),c*vec3(1.115,.946,.85),smoothstep(.08,.67,dot(c,luma)));
 c+=vec3(.096,.023,.005)*smoothstep(.44,.88,c.r);}else{c+=haze*vec3(1.,.93,.84);}
 c*=1.-.24*dot(uv-.5,uv-.5);
 float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));
 color=vec4(c+(grain-.5)*.013,1.);
}`;

// Read the resolved canvas so geometry, sky and reflections share one
// exposure. The lowest tier only needs a bilinear upscale.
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
  return (w: number, h: number, grade: boolean) => {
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
    gl.texParameteri(
      gl.TEXTURE_2D,
      gl.TEXTURE_MIN_FILTER,
      grade ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR,
    );
    if (grade) gl.generateMipmap(gl.TEXTURE_2D);
    gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
    gl.disable(gl.DEPTH_TEST);
    const u = use();
    gl.uniform1i(u.grade!, grade ? 1 : 0);
    gl.uniform1i(u.frame!, 7);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.enable(gl.DEPTH_TEST);
  };
}
