import { common } from "./ocean";
import type { Gpu } from "./gpu";
import type { Apply } from "./forest";
import type { course } from "./course";
const vertex =
  common +
  `
uniform vec4 trail[100];
uniform vec2 heading[100];
out vec4 wave;
out vec2 point;
void main(){
 int i=gl_VertexID/2;
 vec4 a=trail[i];
 // Use the historical heading at the stern. Differencing its positions
 // across a turn folds the foam where the hull meets the denser trail.
 vec2 dir=heading[i];
 float w=34.+max(0.,a.z)*.32;
 float u=float(gl_InstanceID+gl_VertexID%2)/48.-1.;
 float x=u*w*(.38+.62*abs(u));
 point=a.xy+vec2(-dir.y,dir.x)*x;
 float age=max(0.,a.z-96.);
 float energy=smoothstep(92.,100.,a.z)*exp(-age*.026-abs(x)*.12);
 float billow=n(point*.89-time*.52)*.66+n(point*2.04+time*.69)*.34;
 float lift=.14+a.w*(.39*exp(-a.z*.034)+energy*(.035+.88*billow));
 wave=vec4(x,a.z,a.w,lift);
 gl_Position=project(vec3(point.x,lift,point.y));
}`;
const fragment =
  common +
  `
in vec4 wave;
in vec2 point;
out vec4 color;
// Use the full-resolution field for large eddies and filter fine bubbles
// across the pixel footprint, including at grazing angles.
float froth(vec2 p){
 return texture(noiseMap,p/256.).r;
}
void main(){
 float d=wave.y, aft=max(0.,d-96.), side=wave.x;
 float age=aft/8.;

 float load=clamp(wave.z,0.,1.);

 // Water carries freshly entrained air aft. Its forward velocity decays
 // with distance from the screw. Anchor older foam in world coordinates.
 vec2 flow=point+boat.zw*(3.7*exp(-aft*.028));

 vec2 curl=vec2(froth(flow*.113+time*.078),froth(flow*.157-time*.096+63.))-.5;
 // Counter-rotating eddies trail the transom. Shear the bubble
 // texture around local cores in the accelerated flow.
 vec2 q=flow+curl*1.71+vec2(.87,-1.19)*smoothstep(-6.,6.,side);
 vec2 core=mod(q+vec2(2.35,3.65),vec2(4.7,7.3))-vec2(2.35,3.65);
 float handed=2.*smoothstep(-2.,2.,side)-1.;
 float angle=handed*exp(-dot(core,core)*(.55+.84*n((q-core)*.87)))*2.23*smoothstep(.24,.72,n((q-core)*.73))*(1.-smoothstep(1.67,2.35,length(core)));
 vec2 spin=mat2(cos(angle),sin(angle),-sin(angle),cos(angle))*core-core;
 vec2 p=flow+curl*(3.6+min(age*.24,5.))+spin*smoothstep(93.,102.,d)*exp(-aft*.022);
 vec2 roll=vec2(froth(p*.42-time*.24),froth(p*.57+time*.16+23.))-.5;
 p+=roll*.92;
 // Compress along the track in texture space to pull long, torn streaks.
 vec2 along=boat.zw;
 p-=along*dot(p-boat.xy,along)*.36*exp(-aft*.014)*smoothstep(92.,103.,d);
 float field=froth(p*.41-time*.19)*.42+froth(p*1.23+time*.18)*.29+
             froth(p*3.36-time*.27)*.19+froth(p*8.5)*.1;
 // Warp narrow filaments over the underlying billows. Nested ridges
 // leave pockets of undisturbed water even inside the propeller jet.
 vec2 fibre=p+roll*.24+vec2(froth(p*2.19+time*.37),froth(p*2.74-time*.51))*.22;
 float cells=froth(fibre*2.16-time*.33)*.6+froth(fibre*6.04+time*.46)*.27+froth(fibre*16.)*.13;
 float lace=1.-smoothstep(.008,.069,abs(field-.51));
 float threads=1.-smoothstep(.006,.061,abs(cells-.49));
 float speck=froth(p*11.37+time*.37);
 float tuft=clamp(.51+2.56*(field-.5)+.32*roll.y+.28*(speck-.5),0.,1.);
 float distorted=side+curl.x*(3.4+min(age*.65,11.))+roll.y;
 float crossWake=abs(distorted);
 float width=5.6+.084*aft;
 float pulse=sin(aft*.36+curl.y*2.6+side*.22);
 float arm=abs(crossWake-(3.44+1.17*pulse+aft*.052+.54*handed));
 float prop=exp(-arm/(1.85+aft*.027));
 float jet=exp(-pow(crossWake/width,2.));
 float stern=smoothstep(92.,100.,d);
 float wash=stern*(.17*jet+1.07*prop)*exp(-aft*.009);
 float vortices=exp(-abs(crossWake-10.5-aft*.073)/(1.53+aft*.019));
 // The two shoulders of the hull shed aerated streaks. They sweep
 // outward through secondary wave trains after passing the transom.
 float shoulder=exp(-abs(crossWake-11.91)/1.94)*(1.-smoothstep(87.,138.,d));
 float bow=crossWake-7.-min(4.,d*.36)-d*.19;
 float crest=exp(-abs(bow)/(2.67+d*.022))*(.43+.87*tuft);
 float ridge=cos(bow*.97+.047*d+roll.x+curl.y);
 float kelvin=pow(max(0.,ridge),5.)*exp(-abs(bow)*.094);
 float edge=(crest*.62+kelvin*.47+shoulder*.76)*exp(-d*.0047);
 float white=wash+edge+stern*vortices*.56*exp(-aft*.008);
 float drift=exp(-crossWake/(9.+aft*.095))*stern*exp(-aft*.005);
 float density=smoothstep(.035,.68,white+.21*drift);
 vec2 fizz=flow+.32*curl+.087*roll;
 float micro=froth(fizz*24.+.61*time)*.53+froth(fizz*43.-time)*.47;
 float spray=smoothstep(.65,.88,micro)*density;
 float filaments=(lace*.67+threads*.65)*(.34+speck*.75+.38*micro);
 float mass=clamp(white*(.38+tuft*.51)+.21*(cells-.5),0.,.91);
 float breaks=smoothstep(.31,.74,cells*.6+field*.4);
 float foam=clamp(mass*(.21+.84*breaks)+density*filaments*.81,0.,1.);
 foam=foam*(.46+.89*micro+.13*speck)+.55*spray;
 float suspended=(drift*.46+white*.39)*(.39+tuft*.68);
 float strength=smoothstep(0.,6.,d)*(1.-smoothstep(610.,780.,d))*load;
 float alpha=clamp(foam*.89+suspended,0.,.96)*strength;
 vec3 oxygen=mix(vec3(.048,.182,.192),vec3(.264,.509,.475),tuft);
 vec3 caps=vec3(.681,.772,.796)+.155*speck+.119*micro+.074*tuft;
 vec3 c=mix(oxygen,caps,smoothstep(.084,.79,foam+.16*breaks));
 c*=.8+.2*sunshine(vec3(point.x,wave.w,point.y));
 color=vec4(fog(c,length(eye-vec3(point.x,.1,point.y))),alpha);
}`;
export function wake(
  gl: WebGL2RenderingContext,
  device: Gpu,
  track: ReturnType<typeof course>,
) {
  const use = device.program(vertex, fragment),
    samples = new Float32Array(400),
    headings = new Float32Array(200);
  return (apply: Apply, seconds: number) => {
    const u = apply(use),
      b = track.at(seconds);
    for (let i = 0; i < 100; i++) {
      const p = track.at(
          seconds - (i < 12 ? 0 : 0.12 * (i - 12) + 0.0147 * (i - 12) ** 2),
        ),
        ahead = 48 - Math.min(i, 12) * 8;
      headings[2 * i] = p.dx;
      headings[2 * i + 1] = p.dz;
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
    gl.uniform2fv(u["heading[0]"]!, headings);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.depthMask(false);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 200, 96);
    gl.depthMask(true);
    gl.disable(gl.BLEND);
  };
}
