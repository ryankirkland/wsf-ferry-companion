import { common } from "./ocean";
import type { Gpu } from "./gpu";
import type { Apply } from "./forest";

// A displaced surface around the stem keeps the breaking wave visible
// even at grazing angles where a plane intersection misses its crest.
const vertex =
  common +
  `
out vec3 surface;
void main(){
 float across=float(gl_VertexID/2)*.2-19.;
 float station=54.-float(gl_InstanceID+gl_VertexID%2)*.21;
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
 surface=vec3(p.x,height,p.y);
 gl_Position=project(surface);
}`;
const fragment =
  common +
  `
in vec3 surface;
out vec4 color;
void main(){
 float height=surface.y;
 if(height<.01)discard;
 vec2 p=surface.xz;
 float bubble=n(p*1.93-time)*.44+n(p*6.8+time)*.35+n(p*13.7)*.21;
 float air=smoothstep(.38,.8,bubble+height*.54);
 vec3 foam=mix(vec3(.125,.34,.372),vec3(.96,.996,.97),air);
 foam*=.78+.37*bubble;
 foam*=mix(vec3(.74,.82,.89),vec3(1.),sunshine(surface));
 color=vec4(fog(foam,length(surface-eye)),smoothstep(.01,.29,height)*(.24+.74*bubble));
}`;
export function breaker(gl: WebGL2RenderingContext, device: Gpu) {
  const use = device.program(vertex, fragment);
  return (apply: Apply) => {
    apply(use);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 382, 124);
    gl.disable(gl.BLEND);
  };
}
