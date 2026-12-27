import { surface } from "./shipyard";
// Each boot moves once during the turn away from the ramp. The hips
// follow the planted foot. Use the same displacement in the sun pass,
// the mirror, the main view and the deck's local contact shadow.
export const watch = `
vec2 stationOffset(float endSign,float foot){
 float stepTime=clamp((speed-1.94-.37*endSign)*11.,0.,1.);
 float phase=smoothstep(0.,.48,stepTime-.51*foot);
 return vec2(.49,-.29)*endSign*phase;
}
vec2 watchFacing(float e){
 return e*vec2(-.636537,.771246);
}
float watchScale(float e){
 return e>0.?1.021:.986;
}
vec2 watchPost(float e){
 return e>0.?vec2(-5.62,47.26):vec2(5.37,-47.16);
}
`;

export const watchMovement = `
void hinge(inout vec3 arm,inout vec3 normal,vec2 joint,float angle){
 mat2 bend=mat2(cos(angle),sin(angle),-sin(angle),cos(angle));
 arm.zy=joint+bend*(arm.zy-joint);
 normal.zy=bend*normal.zy;
}
void moveWatch(inout vec3 p,inout vec3 norm,int part,float foot){
 float e=sign(p.z);
 vec2 origin=watchPost(e);
 vec2 local=p.xz-origin;
 float h=p.y-2.92;
 float t=time+e*5.3;
 float scan=.36*sin(t*.71)+.21*sin(t*1.37);
 float listen=smoothstep(.61,.94,cos(.49*t+.32*sin(.86*t)));
 float upper=smoothstep(.72,1.38,h);
 float shoulder=.38*scan+.18*sin(t*.51);
 float turn=upper*shoulder;
 // Keep the radio aligned with the cheek while listening.
 if(part==${surface.watch})turn+=smoothstep(1.49,1.61,h)*(.74-.64*listen)*scan;
 mat2 rot=mat2(cos(turn),sin(turn),-sin(turn),cos(turn));
 vec2 leg0=stationOffset(e,0.),leg1=stationOffset(e,1.);

 vec2 slide=mix(leg0,leg1,foot);
 float rise=sin(3.14159265*length(slide)/length(vec2(.49,-.29)));
 vec2 hips=.5*(leg0+leg1);
 vec2 sway=vec2(.061*sin(t*1.17),.026*cos(t*.82));
 if(part==${surface.sleeve}||part==${surface.handset}||part==${surface.radio}){
   // Compose the wrist, elbow and shoulder from the hand inward.
   // Pivots use the same body frame and scale as the two apron figures.
   float size=watchScale(e);
   vec2 facing=watchFacing(e);
   vec2 across=vec2(facing.y,-facing.x);
   vec3 arm=vec3(local.x,p.y-2.92,local.y)/size;
   arm.xz=vec2(dot(arm.xz,across),dot(arm.xz,facing));
   norm.xz=vec2(dot(norm.xz,across),dot(norm.xz,facing));
   float lower=1.-listen;
   if(part==${surface.radio})hinge(arm,norm,vec2(.207,1.48),1.07*lower);
   if(part!=${surface.sleeve})hinge(arm,norm,vec2(.092,1.146),-1.53*lower);
   hinge(arm,norm,vec2(.048,1.398),-.18*lower);
   norm.xz=norm.x*across+norm.z*facing;
   local=size*(arm.x*across+arm.z*facing);
   p.y=2.92+size*arm.y;
 }
 p.xz=origin+rot*local+mix(slide,hips,smoothstep(.13,.89,h))+upper*sway;
 p.y+=max(0.,rise)*.096*(1.-smoothstep(.1,.82,h));
 norm.xz=rot*norm.xz;
}
`;
