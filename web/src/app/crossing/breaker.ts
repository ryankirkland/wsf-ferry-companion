import { common } from "./ocean";
import type { Gpu } from "./gpu";
import type { Apply } from "./forest";

// A displaced surface around the stem keeps the breaking wave visible
// even at grazing angles where a plane intersection misses its crest.
const vertex =
  common +
  `
out vec3 surface;
out vec2 spill;
out vec3 face;
void main(){
 // Spread the outer strips laterally along the diverging crest.
 float across=float(gl_VertexID/2)*.2-19.;
 float station=54.-float(gl_InstanceID+gl_VertexID%2)*.21;
 float run=48.-station;
 float flank=sign(across);
 float drift=.21*max(0.,run-7.);
 across+=flank*drift*smoothstep(0.,8.,abs(across));
 vec2 p=boat.xy+boat.zw*station*hullScale.y+vec2(-boat.w,boat.z)*across*hullScale.x;
 // The wet end plate is 47.85 m from amidships with a half
 // breadth of 6.5 m. Follow the flare to the first two chines.
 float beam=abs(across);
 float aft=max(0.,47.85-station);
 float over=max(0.,station-47.85);
 float chine=6.52+.648*min(aft,2.87)+.356*clamp(aft-2.87,0.,4.79)+.132*max(0.,aft-7.66);
 float gap=length(vec2(over,max(0.,beam-chine)));
 float corner=smoothstep(2.1,7.4,beam);
 float force=smoothstep(.7,6.6,speed)*smoothstep(30.,44.,station);
 // Encounter successive patches of chop in world space. The bow
 // splits these into two outward streams with separate release times.
 float chop=n(p*1.14-time*.6)*.64+n(p*3.9+time)*.36;
 float surge=n(p*.42+time*.12);
 float pulse=.57*n(p*.225)+.43*surge;
 float lip=gap-.28-corner*(.39+.18*aft+.88*(pulse-.5))-.35*(chop-.5);
 float thickness=.74+.17*corner+.086*aft;
 float slope=lip/thickness;
 float lift=exp(-slope*slope*(slope<0.?.57:1.26))*force;
 float height=lift*(.38+.48*corner)*(.35+.99*pulse+.56*(chop-.5))-.036;
 // The pressure front peels away from the turn of the bilge.
 // Incoming chop travels through it. Each side samples its own
 // offshore water instead of pulsing at a shared time frequency.
 float peel=smoothstep(8.,18.,run)*(1.-smoothstep(27.,63.,run))*smoothstep(2.,7.6,speed);
 float packet=n(p*.108+vec2(.12,-.035)*time);
 float scour=n(p*.32-time*.17);
 float energy=.34+.66*smoothstep(.22,.76,.65*packet+.35*scour);
 float width=1.04+.022*run;
 float q=(abs(across)-11.87-drift+1.84*(packet-.5)+1.09*(scour-.5)+.64*(chop-.5))/width;
 float shoulder=peel*energy*exp(-q*q*(q>0.?1.36:.58));
 height=max(height,shoulder*(.47+.33*chop+.24*surge)-.036);
 spill=vec2(peel,q);
 face=vec3(across,station,corner);
 surface=vec3(p.x,height,p.y);
 gl_Position=project(surface);
}`;
const fragment =
  common +
  `
uniform float sailed;
in vec3 surface;
in vec2 spill;
in vec3 face;
out vec4 color;
void main(){
 float height=surface.y;
 if(height<.01)discard;
 vec2 p=surface.xz;
 // Trace foam back along the moving water. At the end plate
 // it runs outward, then turns aft and stretches alongside the hull.
 float aft=max(0.,47.85-face.y);
 float side=clamp(face.x*.35,-1.,1.);
 // Use integrated distance so the film does not reverse on deceleration.
 float outward=min(abs(face.x),6.5);
 vec2 flow=vec2((abs(face.x)-outward)-.43*aft+side*1.73,
   outward+aft-.69*sailed);
 flow.x+=face.y-47.85+aft;
 vec2 eddy=vec2(n(flow*.63),n(flow*.39+7.))-.5;
 flow+=.58*eddy;
 float field=.55*n(flow*1.26)+.45*n(flow*3.57);
 float grain=n(flow*7.3);
 float bubble=.7*field+.3*grain;
 float lace=1.-smoothstep(.015,.092,abs(field-.53));
 float cap=smoothstep(.13,.65,height+.48*(field-.5));
 float air=smoothstep(.35,.93,bubble+.32*cap+.18*lace-.13*(1.-face.z));
 vec3 foam=mix(vec3(.083,.185,.199),vec3(.84,.908,.895),air);
 if(spill.x>0.){
   float breakage=.55*n(p*.81+time*.19)+.45*bubble;
   float crest=smoothstep(.32,.76,height+1.23*(breakage-.5)+.24*spill.y);
   float fleck=smoothstep(.48,.74,bubble+.14*n(p*4.3));
   vec3 green=mix(vec3(.048,.136,.144),vec3(.23,.39,.376),breakage);
   vec3 capColor=mix(green,vec3(.92,.977,.94),clamp(crest+.47*fleck,0.,1.));
   foam=mix(foam,capColor,smoothstep(0.,.41,spill.x));
 }
 foam*=.78+.37*bubble;
 foam*=mix(vec3(.74,.82,.89),vec3(1.),sunshine(surface));
 color=vec4(fog(foam,length(surface-eye)),smoothstep(.01,.32,height)*(.28+.42*bubble+.29*cap));
}`;
export function breaker(gl: WebGL2RenderingContext, device: Gpu) {
  const use = device.program(vertex, fragment);
  return (apply: Apply, speed: number, distance: number) => {
    gl.uniform1f(apply(use).sailed!, distance);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    // The aft extension has zero amplitude when berthing.
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 382, speed > 2 ? 329 : 124);
    gl.disable(gl.BLEND);
  };
}
