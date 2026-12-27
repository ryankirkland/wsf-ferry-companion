import { common } from "./ocean";
import type { Gpu } from "./gpu";
import type { Apply } from "./forest";
import type { course } from "./course";
const vertex =
  common +
  `
uniform vec4 trail[100];
out vec4 wave;
out vec2 point;
void main(){
 int i=gl_VertexID/2;
 vec4 a=trail[i];
 vec2 dir=normalize(trail[max(0,i-1)].xy-trail[min(99,i+1)].xy+vec2(.00001));
 float w=34.+max(0.,a.z)*.32;
 float x=float(gl_VertexID%2*2-1)*w;
 point=a.xy+vec2(-dir.y,dir.x)*x;
 wave=vec4(x,a.z,a.w,w);
 gl_Position=project(vec3(point.x,.161+.36*exp(-a.z*.034)*a.w,point.y));
}`;
const fragment =
  common +
  `
in vec4 wave;
in vec2 point;
out vec4 color;
void main(){
 float d=wave.y,x=abs(wave.x);
 float turb=n(point*.31+time*.42)*.48+n(point*1.3-time*.55)*.32+n(point*3.3)*.2;
 float bow=x-7.-min(4.,d*.36)-d*.19+(turb-.5)*(4.+d*.067);
 float crest=exp(-abs(bow)/(2.8+d*.016))*(.53+turb);
 float kelvin=pow(max(0.,cos(bow*.86+.6*turb)),5.)*exp(-abs(bow)*.062)*.24;
 float prop=smoothstep(93.,107.,d)*exp(-x/(6.+d*.059));
 float churn=exp(-abs(x-12.)/2.8)*(1.-smoothstep(88.,142.,d));
 float fade=exp(-d*.0038)*smoothstep(0.,6.,d)*(1.-smoothstep(600.,780.,d));
 float seam=exp(-abs(x-5.-.062*d)/(2.3+d*.013));
 float foam=(crest*.87+kelvin+prop*1.35+seam*smoothstep(96.,108.,d)*.84+churn)*fade*wave.z;
 float wash=smoothstep(90.,116.,d)*(1.-smoothstep(9.+d*.035,14.+d*.065,x))*fade*wave.z;
 foam+=wash*.34;
 color=vec4(mix(vec3(.19,.48,.49),vec3(.99,1.,1.),smoothstep(.17,.72,turb)),min(.95,foam*(.33+smoothstep(.24,.76,turb))));
}`;
export function wake(
  gl: WebGL2RenderingContext,
  device: Gpu,
  track: ReturnType<typeof course>,
) {
  const use = device.program(vertex, fragment),
    samples = new Float32Array(400);
  return (apply: Apply, seconds: number) => {
    const u = apply(use),
      b = track.at(seconds);
    for (let i = 0; i < 100; i++) {
      const p = track.at(seconds - Math.max(0, i - 12) * 1.4),
        ahead = 48 - Math.min(i, 12) * 8;
      samples.set(
        [
          p.x + ahead * p.dx,
          p.z + ahead * p.dz,
          b.s - p.s + 48 - ahead,
          p.speed / 7.5,
        ],
        i * 4,
      );
    }
    gl.uniform4fv(u["trail[0]"]!, samples);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 200);
    gl.disable(gl.BLEND);
  };
}
