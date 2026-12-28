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
 #ifdef PASSENGER
 // Work in metres on either side of the tunnel. The knuckles of the
 // slender hulls are well aft of the flared tips at deck height.
 float across=(float(gl_VertexID/2)-95.)*.125;
 float run=float(gl_InstanceID+gl_VertexID%2)*.125-1.;
 float stem=50.*hullScale.y-(hullScale.y<.26?.8:1.32);
 float station=stem-run;
 vec2 p=boat.xy+boat.zw*station+vec2(-boat.w,boat.z)*across;
 float side=sign(across);
 float axis=8.64*hullScale.x;
 float along=max(run,0.);
 float reach=along/hullScale.y;
 float beam=2.92*hullScale.x*(1.-exp(-reach*.168));
 float chop=n(p*1.24-time*.41);
 float crest=n(p*.51+time*.17);
 float pulse=.37*chop+.63*crest;
 float outward=abs(across)-axis;
 float spread=beam+along*(outward>0.?.29+.13*(crest-.5):.105);
 float gap=abs(outward)-spread-.18-.37*(pulse-.5);
 float width=.48+.132*along;
 float q=gap/width;
 float turn=exp(-q*q*(q>0.?1.48:.47));
 float peel=smoothstep(-.48,.67,run)*(1.-smoothstep(4.,16.,along));
 float power=smoothstep(1.1,11.,speed);
 // The pressure ridge peels away while a lower refilling sheet stays
 // against the hull. Break both at different phases of incoming chop.
 float seam=(abs(outward)-beam-.12)/(.28+.023*along);
 float refill=exp(-seam*seam)*smoothstep(.3,2.,run)*(1.-smoothstep(8.,16.,run));
 float fracture=smoothstep(.19,.79,chop+.46*(crest-.5));
 float tongue=n(p*vec2(2.9,2.1)-time*.74);
 float lift=power*((.24+.37*fracture+.21*(tongue-.5))*turn*peel+refill*(.19+.23*(1.-chop)));
 lift*=outward<0.?.64:1.;
 if(hullScale.y<.26){
   // At speed the foil boats trim clear of the forward quarter.
   // Only short pressure ripples survive beneath the bow lettering.
   lift*=mix(.16,.69,smoothstep(2.3,10.,run));
 }else{
   // Most pressure water stays submerged alongside the narrow bows.
   // Only exposed patches overtopping the wake sheet should turn white.
   lift*=.29+.42*crest;
 }
 surface=vec3(p.x,lift-.02,p.y);
 spill=vec2(peel,q);
 face=vec3(across,station,side);
 gl_Position=project(surface);
 #else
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
 #endif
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
 #ifdef PASSENGER
 float aft=50.*hullScale.y-face.y;
 vec2 flow=vec2(abs(face.x)-.23*aft+4.3*face.z,aft-.86*sailed);
 #else
 float aft=max(0.,47.85-face.y);
 float side=clamp(face.x*.35,-1.,1.);
 // Use integrated distance so the film does not reverse on deceleration.
 float outward=min(abs(face.x),6.5);
 vec2 flow=vec2((abs(face.x)-outward)-.43*aft+side*1.73,
   outward+aft-.69*sailed);
 flow.x+=face.y-47.85+aft;
 #endif
 vec2 eddy=vec2(n(flow*.63),n(flow*.39+7.))-.5;
 flow+=.58*eddy;
 float field=.55*n(flow*1.26)+.45*n(flow*3.57);
 float grain=n(flow*7.3);
 float bubble=.7*field+.3*grain;
 float lace=1.-smoothstep(.015,.092,abs(field-.53));
 float cap=smoothstep(.13,.65,height+.48*(field-.5));
 float air=smoothstep(.35,.93,bubble+.32*cap+.18*lace-.13*(1.-abs(face.z)));
 vec3 foam=mix(vec3(.083,.185,.199),vec3(.84,.908,.895),air);
 if(spill.x>0.){
   float breakage=.55*n(p*.81+time*.19)+.45*bubble;
   float crest=smoothstep(.32,.76,height+1.23*(breakage-.5)+.24*spill.y);
   float fleck=smoothstep(.48,.74,bubble+.14*n(p*4.3));
   vec3 green=mix(vec3(.048,.136,.144),vec3(.23,.39,.376),breakage);
   vec3 capColor=mix(green,vec3(.92,.977,.94),clamp(crest+.47*fleck,0.,1.));
   foam=mix(foam,capColor,smoothstep(0.,.41,spill.x));
 }
 #ifdef PASSENGER
 vec2 turbulence=flow+eddy*.73+vec2(height*.69,time*.26);
 // Filter subpixel bubbles as camera distance increases.
 float fine=1.-smoothstep(.03,.145,length(fwidth(turbulence)));
 float scales=.61*n(turbulence*4.8)+.39*mix(.5,n(turbulence*11.),fine);
 float tears=smoothstep(.32,.69,scales+.39*(field-.5));
 foam=mix(foam*(.46+.44*field),vec3(.85,.92,.905),tears*(.47+.49*smoothstep(.2,.56,height)));
 vec3 slopeNormal=normalize(cross(dFdx(surface),dFdy(surface)));
 foam=mix(foam,vec3(.92,.95,.925),.52*tears+.22*cap);
 foam*=.91+.25*abs(dot(slopeNormal,sun));
 cap*=.39+.61*tears;
 #endif
 foam*=.78+.37*bubble;
 foam*=mix(vec3(.74,.82,.89),vec3(1.),sunshine(surface));
 color=vec4(fog(foam,length(surface-eye)),smoothstep(.01,.32,height)*(.28+.42*bubble+.29*cap));
}`;
export function breaker(
  gl: WebGL2RenderingContext,
  device: Gpu,
  passenger = false,
) {
  const use = device.program(vertex, fragment);
  return (apply: Apply, speed: number, distance: number) => {
    gl.uniform1f(apply(use).sailed!, distance);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    // The aft extension has zero amplitude when berthing.
    gl.drawArraysInstanced(
      gl.TRIANGLE_STRIP,
      0,
      382,
      passenger ? 138 : speed > 2 ? 329 : 124,
    );
    gl.disable(gl.BLEND);
  };
}
