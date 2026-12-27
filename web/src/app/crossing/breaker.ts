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
void main(){
 // Spread the outer strips laterally along the diverging crest.
 float across=float(gl_VertexID/2)*.2-19.;
 float station=54.-float(gl_InstanceID+gl_VertexID%2)*.21;
 float run=48.-station;
 float flank=sign(across);
 float drift=.21*max(0.,run-7.);
 across+=flank*drift*smoothstep(0.,8.,abs(across));
 vec2 p=boat.xy+boat.zw*station+vec2(-boat.w,boat.z)*across;
 float lateral=max(0.,abs(across)-6.3);
 float radius=length(vec2(lateral,max(station-48.,0.)));
 float edge=radius-1.6-min(4.47,max(0.,48.-station)*.386);
 float chop=n(p*1.14-time*.6)*.64+n(p*3.9+time)*.36;
 float force=smoothstep(.45,5.6,speed)*smoothstep(28.,45.,station);
 float surge=n(p*.42+time*.12);
 // Compress the leading face of the sheet, let it collapse
 // progressively on the outboard side into broken streaks.
 float lip=edge+.46-.42*chop-.54*surge;
 float lift=exp(-abs(lip)*(lip<0.?1.32:.67))*force*(.51+.52*surge);
 float height=(.53+chop*.43)*lift-.043;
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
 surface=vec3(p.x,height,p.y);
 gl_Position=project(surface);
}`;
const fragment =
  common +
  `
in vec3 surface;
in vec2 spill;
out vec4 color;
void main(){
 float height=surface.y;
 if(height<.01)discard;
 vec2 p=surface.xz;
 float bubble=n(p*1.93-time)*.44+n(p*6.8+time)*.35+n(p*13.7)*.21;
 float air=smoothstep(.38,.8,bubble+height*.54);
 vec3 foam=mix(vec3(.125,.34,.372),vec3(.96,.996,.97),air);
 if(spill.x>0.){
   float breakage=.55*n(p*.81+time*.19)+.45*bubble;
   float crest=smoothstep(.32,.76,height+1.23*(breakage-.5)+.24*spill.y);
   float fleck=smoothstep(.48,.74,bubble+.14*n(p*4.3));
   vec3 green=mix(vec3(.048,.136,.144),vec3(.23,.39,.376),breakage);
   vec3 cap=mix(green,vec3(.92,.977,.94),clamp(crest+.47*fleck,0.,1.));
   foam=mix(foam,cap,smoothstep(0.,.41,spill.x));
 }
 foam*=.78+.37*bubble;
 foam*=mix(vec3(.74,.82,.89),vec3(1.),sunshine(surface));
 color=vec4(fog(foam,length(surface-eye)),smoothstep(.01,.29,height)*(.24+.74*bubble));
}`;
export function breaker(gl: WebGL2RenderingContext, device: Gpu) {
  const use = device.program(vertex, fragment);
  return (apply: Apply, speed: number) => {
    apply(use);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    // The aft extension has zero amplitude when berthing.
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 382, speed > 2 ? 329 : 124);
    gl.disable(gl.BLEND);
  };
}
