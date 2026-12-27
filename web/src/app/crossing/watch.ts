// Each boot moves once during the turn away from the ramp. The hips
// follow the planted foot. Use the same displacement in the sun pass,
// the mirror, the main view and the deck's local contact shadow.
export const watch = `
vec2 stationOffset(float endSign,float foot){
 float stepTime=clamp((speed-1.94-.37*endSign)*11.,0.,1.);
 float phase=smoothstep(0.,.48,stepTime-.51*foot);
 return vec2(.49,-.29)*endSign*phase;
}
vec2 watchPost(float e){
 return e>0.?vec2(-5.62,47.26):vec2(5.37,-47.16);
}
`;

export const watchMovement = `
void moveWatch(inout vec3 p,inout vec3 norm,bool radio){
 float e=sign(p.z);
 vec2 origin=watchPost(e);
 vec2 local=p.xz-origin;
 float h=p.y-2.92;
 float t=time+e*5.3;
 float scan=.36*sin(t*.71)+.21*sin(t*1.37);
 float upper=smoothstep(.72,1.45,h);
 float turn=upper*(scan*.36+.71*smoothstep(1.35,1.62,h)*scan);
 float a=cos(turn),b=sin(turn);
 mat2 rot=mat2(a,b,-b,a);
 vec2 leg0=stationOffset(e,0.),leg1=stationOffset(e,1.);
 float foot=step(0.,dot(local*e,vec2(.8,.6)));
 vec2 slide=mix(leg0,leg1,foot);
 float rise=sin(length(slide)*5.519);
 vec2 hips=.5*(leg0+leg1);
 vec2 sway=vec2(.061*sin(t*1.17),.026*cos(t*.82));
 if(radio){
   // Lower the handset by rotating the forearm around its elbow.
   float theta=-.96*(1.-smoothstep(.21,.72,cos(t*.57)));
   vec2 axis=e*vec2(-.6365,.7713);
   vec2 elbow=e*vec2(.132,.234);
   vec2 arm=vec2(dot(local-elbow,axis),h-1.17);
   vec2 shift=mat2(cos(theta),sin(theta),-sin(theta),cos(theta))*arm-arm;
   local+=axis*shift.x;
   p.y+=shift.y;
 }
 p.xz=origin+rot*local+mix(slide,hips,smoothstep(.13,.89,h))+upper*sway;
 p.y+=max(0.,rise)*.096*(1.-smoothstep(.1,.82,h));
 norm.xz=rot*norm.xz;
}
`;
