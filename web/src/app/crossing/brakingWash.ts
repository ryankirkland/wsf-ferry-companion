import type { Apply } from "./forest";
import type { Gpu } from "./gpu";
import { canyonLight, roofProjection } from "./skyline";
import { common } from "./ocean";

// A small water mesh at the working screw. One strip spans both shear
// layers. The ordinary ocean remains visible through gaps in the rollers.
const vertex =
  common +
  `
out vec3 local;
out vec2 parcel;
out vec3 state;
void main(){
 #ifdef REGIONAL
 vec2 berth=distance(boat.xy,PORT_A)<distance(boat.xy,PORT_B)?PORT_A:PORT_B;
 float screw=dot(berth-boat.xy,boat.zw)>0.?1.:-1.;
 #else
 float screw=(boat.x>20000.)==(boat.z>0.)?1.:-1.;
 #endif
 float x=float(gl_VertexID/2)*.25-18.;
 float d=float(gl_InstanceID+gl_VertexID%2)*.25-1.;
 // The lip at Colman Dock is fixed in world space. Only the water
 // between hull and lip can carry a free jet. At departure in
 // Bremerton the working screw is at the opposite end.
 float room=boat.x>20000.?21457.-boat.x-48.*hullScale.y:48.;
 #ifdef REGIONAL
 room=distance(boat.xy,berth)-48.*hullScale.y;
 #elif defined(EAGLE_HARBOR)
 if(boat.x<9000.)room=dot(boat.xy-vec2(8698.49,-6726.92),vec2(.981,.195))-48.*hullScale.y;
 #endif
 float stop=1.-smoothstep(room-1.8,room+1.,d);
 float power=smoothstep(.025,.67,speed)*(1.-smoothstep(1.8,4.2,speed));
 float spread=1.+.042*d;
 float wall=smoothstep(-8.,0.,d-room);
 // Integrate travel time along a slowing centreline. The edges lag
 // behind the core and turn outward as the jet reaches the ramp.
 float lateral=x/(spread+.38*wall);
 float travel=d+.017*d*d+.105*lateral*lateral+.46*wall*abs(x);
 parcel=vec2(lateral,travel-time*3.45);
 vec2 roll=vec2(n(parcel*.29),n(parcel*.23+39.))-.5;
 float offset=1.26*(n(vec2(parcel.y*.097,27.))-.5);
 float flank=lateral-offset+.74*roll.x;
 float envelope=exp(-flank*flank*.059)*smoothstep(-.6,3.,d)*
   (1.-smoothstep(5.,43.,d))*(1.-smoothstep(13.,18.,abs(x)));
 float drive=stop*envelope*power;
 // Stagger the two rows of upwellings. Their outside edges fold
 // over, leaving troughs in between instead of one moving sheet.
 parcel+=roll*1.53;
 float curl=n(parcel*.97+.51*roll)-.5;
 float boil=.66*n(parcel*vec2(.53,.34))+.34*n(parcel*.89);
 float bank=abs(flank)-2.44+1.47*roll.y+1.9*(boil-.5);
 float ridge=exp(-bank*bank*(bank>0.?1.35:.42));
 float lip=1.-smoothstep(.02,.18,abs(boil+.31*curl-.56));
 float surge=.35+.85*n(parcel*.18+vec2(8.,.24*time));
 float height=drive*surge*(.085+.46*ridge+.24*lip+.23*curl+.24*boil)-.036;
 local=vec3(x,height,d);
 state=vec3(drive,ridge,boil);
 vec2 p=boat.xy+boat.zw*(screw*(48.*hullScale.y+d))+vec2(-boat.w,boat.z)*x;
 gl_Position=project(vec3(p.x,height,p.y));
}`;

const fragment =
  common +
  roofProjection +
  canyonLight +
  `
in vec3 local;
in vec2 parcel;
in vec3 state;
out vec4 color;
void main(){
 // Differentiate in metres near the screw, not at the city's
 // world-space coordinates where centimetre slopes lose precision.
 vec3 upwell=normalize(cross(dFdx(local),dFdy(local)));
 vec2 footprint=max(fwidth(parcel),vec2(.065));
 if(local.y<.001) discard;
 if(upwell.y<0.)upwell=-upwell;
 #ifdef REGIONAL
 vec2 berth=distance(boat.xy,PORT_A)<distance(boat.xy,PORT_B)?PORT_A:PORT_B;
 float screw=dot(berth-boat.xy,boat.zw)>0.?1.:-1.;
 #else
 float screw=(boat.x>20000.)==(boat.z>0.)?1.:-1.;
 #endif
 vec2 crossAxis=vec2(-boat.w,boat.z);
 vec2 axis=boat.zw*screw;
 vec2 p=boat.xy+axis*(48.*hullScale.y+local.z)+crossAxis*local.x;
 vec3 surface=vec3(p.x,local.y,p.y);
 vec3 light=vec3(dot(sun.xz,crossAxis),sun.y,dot(sun.xz,axis));
 float incidence=max(0.,dot(upwell,light));
 // Stretch film along the turbulent flow and tear holes in it. Mips
 // filter the fine threads as the camera pulls back.
 vec2 flow=parcel+vec2(.34,-.22)*local.y+.17*upwell.xz;
 vec2 twist=vec2(n(flow*1.43),n(flow*.82+19.))-.5;
 flow+=.41*twist;
 float pixel=max(footprint.x,footprint.y);
 float veins=textureLod(noiseMap,flow*vec2(4.6,2.2)/256.,log2(max(1.,pixel*3.2))).r;
 float fleck=textureLod(noiseMap,flow*9.7/256.,log2(max(1.,pixel*9.7))).r;
 float field=.49*state.z+.34*n(flow*1.71)+.17*veins;
 float lace=1.-smoothstep(.008,.059,abs(field+.08*(fleck-.5)-.53));
 float crest=smoothstep(.14,.59,local.y+.22*state.y+.24*(field-.5));
 float pockets=smoothstep(.33,.7,field+.29*twist.x);
 float film=clamp(.67*crest*pockets+.36*lace*(.38+veins)+
     .54*smoothstep(.51,.83,fleck+.21*veins)*crest,0.,1.);
 vec3 deep=mix(vec3(.067,.151,.17),vec3(.235,.397,.388),pockets);
 vec3 spray=vec3(.81,.87,.86)*(.71+.24*fleck+.21*incidence);
 vec3 c=mix(deep,spray,film)*(.68+.32*incidence+.13*upwell.y);
 // Resolve the ramp and the sky blocked by adjacent dolphins
 // using the same filtered roof atlas as the surrounding water.
 vec2 at=district(p);
 vec2 gap=vec2(3.8/6144.,3.8/4096.);
 float blocked=.25*(roofCoverage(at+vec2(gap.x,0.),.37,3.4)+
   roofCoverage(at-vec2(gap.x,0.),.37,3.4)+
   roofCoverage(at+vec2(0.,gap.y),.37,3.4)+
   roofCoverage(at-vec2(0.,gap.y),.37,3.4));
 float openSky=1.-roofCoverage(at,.27,1.55);
 c*=mix(vec3(.58,.68,.79),vec3(1.),sunshine(surface)*openSky);
 c*=(1.-min(.47,blocked*.66))*mix(vec3(.51,.59,.65),vec3(1.),openSky);
 float alpha=smoothstep(.001,.16,local.y)*min(1.,state.x*2.6)*(.32+.55*film+.12*crest);
 color=vec4(fog(c,length(eye-surface)),alpha);
}`;

export function brakingWash(gl: WebGL2RenderingContext, device: Gpu) {
  const use = device.program(vertex, fragment);
  return (apply: Apply) => {
    gl.uniform1i(apply(use).roofDepth!, 8);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.depthMask(false);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 290, 176);
    gl.depthMask(true);
    gl.disable(gl.BLEND);
  };
}
