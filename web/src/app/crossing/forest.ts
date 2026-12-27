import { common } from "./ocean";
import type { Gpu } from "./gpu";

export const relief =
  common +
  `
uniform vec2 origin;
uniform float stepSize;
uniform float qualityStep;
float elevation(vec2 p,float d){
 float rise=.11+.23*n(p*.002)+.085*n(p*.018);
 float city=smoothstep(20200.,21400.,p.x)+1.-smoothstep(200.,1200.,length(p));
 float hills=(1.-exp(-max(0.,d-10.)*.003))*rise*360.;
 return min(d*.14,1.4)+hills*mix(1.,.39,city);
}
out vec3 world;
centroid out vec3 detail;
`;
const bank =
  relief +
  `
void main(){
 int i=gl_VertexID/2;
 int span=1+int(256./qualityStep);
 vec2 grid=vec2(i%span,i/span+gl_VertexID%2);
 vec2 p=origin+grid*stepSize;
 float d=shore(p);
 world=vec3(p.x,elevation(p,d)+max(0.,n(p*.16)-.39)*4.*smoothstep(-6.,2.,d),p.y);
 detail=vec3(d,stepSize/qualityStep,0.);
 gl_Position=project(world);
}`;
const ground =
  common +
  `
in vec3 world;
centroid in vec3 detail;
out vec4 color;
void main(){
 vec2 p=world.xz;
 if(world.y<0.)discard;
 float range=max(abs(p.x-eye.x),abs(p.y-eye.z));
 if((detail.y>20.&&range<1250.)||(detail.y>60.&&range<5000.))discard;
 float d=shore(p);
 float rocky=n(p*.45)*.35+n(p*.13)*.4+n(p*2.)*.25;
 vec3 beach=mix(vec3(.135,.149,.135),vec3(.63,.577,.477),rocky);
 vec3 trees=vec3(.082,.151,.116)*(.34+rocky);
 vec3 c=mix(beach,trees,smoothstep(5.,18.,d+rocky*6.));
 if(length(p)<390.||p.x>21200.){
  vec3 quay=mix(vec3(.2,.195,.184),vec3(.46,.438,.39),rocky);
  vec2 path=mat2(.72,.694,-.694,.72)*p;
  float paving=1.-smoothstep(1.5,2.,min(abs(path.x+64.),abs(path.y-5.)));
  vec3 turf=trees*vec3(1.53,1.22,.82)*(.69+.68*n(p*.083));
  c=mix(beach*.64,mix(turf,quay,paving),smoothstep(0.,6.,d+rocky*4.));
 }
 c*=.84+.16*n(p*.62);
 c*=.66+.37*n(p*.004+time*.01);
 color=vec4(fog(c,length(world-eye)),1.);
}`;
const conifer =
  relief +
  `
uniform int side;
void main(){
 vec2 tile=origin+vec2(gl_InstanceID%side,gl_InstanceID/side)*stepSize;
 vec2 p=tile+stepSize*vec2(n(tile*.75),n(tile*.72+7.));
 float d=shore(p),seed=n(p*.77),dist=length(eye.xz-p);
 float city=max(smoothstep(20400.,21300.,p.x),1.-smoothstep(370.,1100.,length(p)));
 float density=n(p*.009);
 if(d<9.+seed*9.||dist>4400.||seed<city*.61||density<.13||
 (stepSize>10.*qualityStep&&dist<1420.)||(stepSize<10.*qualityStep&&dist>1500.)){
 gl_Position=vec4(2,2,2,1);return;
 }
 vec2 uv=vec2(gl_VertexID%2,gl_VertexID/2);
 float h=(7.+seed*23.+density*14.)*(.76+.53*n(p*.006))*smoothstep(6.,28.,d)*(1.-smoothstep(3650.,4400.,dist));
 bool urban=city>.72;
 if(urban)h*=.37;
 float width=h*(urban?.94:(.185+.23*n(p*.27))) + max(0.,stepSize-9.);
 world=vec3(p.x,elevation(p,d)-3.+h*uv.y,p.y)+right*(uv.x-.5)*width;
 detail=vec3(uv,urban?-seed:seed);
 gl_Position=project(world);
}`;
const needles =
  common +
  `
in vec3 world;
centroid in vec3 detail;
out vec4 color;
void main(){
 float x=detail.x*2.-1.,y=detail.y,seed=abs(detail.z);
 float dist=length(world-eye);
 float b=n(vec2(seed*500.+abs(x)*2.,y*28.+abs(x)*2.));
 float fine=dist<1700.?n(detail.xy*vec2(36.,121.)):0.5;
 float whorl=fract(y*(15.+seed*10.)+abs(x)*.84+b*.4);
 float w=pow(max(0.,1.-y),.57+seed*.8)*(.2+b*.67+fine*.32+.27*whorl);
 if(seed<.19)w*=smoothstep(.1,.34,y)*1.7;

 if(detail.z<0.){
   float crown=length(vec2(x*.78,(y-.68)*2.33));
   w=crown<.51+.28*b+.19*fine?1.:.031;
 }
 if(abs(x)>w&&abs(x)>.015)discard;
 vec3 pine=mix(vec3(.043,.099,.095),vec3(.178,.246,.156),seed);
 if(detail.z<0.)pine*=vec3(1.22,1.06,.73);
 float shadow=.39+.91*n(world.xz*.003+time*.01);
 float canopy=pow(max(0.,dot(sun.xz,right.xz)*x),2.);
 pine+=vec3(.11,.09,.034)*canopy*y;
 vec3 c=pine*shadow*(.36+1.03*y)*(.35+.58*b+.52*fine+.29*x+.16*whorl);
 color=vec4(fog(c,dist),1.);
}`;

export type Apply = (
  use: () => Record<string, WebGLUniformLocation>,
) => Record<string, WebGLUniformLocation>;
export function forest(gl: WebGL2RenderingContext, device: Gpu) {
  const land = device.program(bank, ground),
    trees = device.program(conifer, needles);
  // Primitive restart joins strips without diagonal seams.
  function grid(resolution: number) {
    const index = gl.createBuffer();
    device.cleanup.push(() => gl.deleteBuffer(index));
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, index);
    const stride = (resolution + 1) * 2 + 1;
    const indices = new Uint32Array(stride * resolution);
    for (let i = 0; i < indices.length; i++) {
      indices[i] =
        i % stride === stride - 1 ? 0xffffffff : i - Math.floor(i / stride);
    }
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);
    return { index, count: indices.length };
  }
  const full = grid(256),
    light = grid(64);
  return (apply: Apply, x: number, z: number, reduced: boolean) => {
    const u = apply(land);
    const scale = reduced ? 4 : 1;
    const mesh = reduced ? light : full;
    gl.uniform1f(u.qualityStep ?? null, scale);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, mesh.index);
    for (const spacing of [10, 40, 120]) {
      const step = spacing * scale;
      gl.uniform2f(
        u.origin ?? null,
        (Math.floor(x / step) - 128 / scale) * step,
        (Math.floor(z / step) - 128 / scale) * step,
      );
      gl.uniform1f(u.stepSize ?? null, step);
      gl.drawElements(gl.TRIANGLE_STRIP, mesh.count, gl.UNSIGNED_INT, 0);
    }
    const v = apply(trees);
    gl.uniform1f(v.qualityStep ?? null, scale);
    for (const [spacing, width] of [
      [8, 380],
      [19, 466],
    ] as const) {
      const step = spacing * scale,
        side = 2 * Math.ceil(width / (2 * scale));
      gl.uniform2f(
        v.origin ?? null,
        (Math.floor(x / step) - side / 2) * step,
        (Math.floor(z / step) - side / 2) * step,
      );
      gl.uniform1f(v.stepSize ?? null, step);
      gl.uniform1i(v.side ?? null, side);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, side * side);
    }
  };
}
