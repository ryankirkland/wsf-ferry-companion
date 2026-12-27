// One base and scale per waiting passenger. A shared pose in the
// colour, shadow and mirror passes keeps boots and reflections together.
export const maxPeople = 176;
// Each event finishes in neutral before the next interval starts.
// x is head turn, y is the slower follow-through of the shoulders.
export const attention = `
vec2 glanceAt(float t,float seed){
 float duration=5.7+1.8*fract(seed*.713);
 float eventId=floor(t/duration);
 float elapsed=t-eventId*duration;
 vec3 choice=fract(vec3(.671,.451,.299)*eventId+vec3(.31,.63,.87)*seed);
 float start=.4+1.05*choice.x;
 float stop=start+.94+1.66*choice.y;
 float amplitude=.64*(2.*choice.z-1.);
 vec2 onset=vec2(start,start+.17);
 vec2 release=vec2(stop,stop+.13);
 return amplitude*smoothstep(onset,onset+vec2(.43,.73),vec2(elapsed))*
    (1.-smoothstep(release,release+vec2(.68,.92),vec2(elapsed)));
}
// Look down, pause and lift the chin more slowly. The rail observer,
// crew and groups on shore attend to different things at different times.
float lookDown(float t,float seed){
 float phase=t/(9.+3.*fract(seed*.71))+seed;
 float hold=fract(floor(phase)*.619+seed*.53);
 float u=fract(phase);
 return smoothstep(.09,.16,u)*(1.-smoothstep(.18+.18*hold,.3+.18*hold,u))*(.16+.84*hold);
}
float loadShift(float t,float seed){
 // Settle on one foot. Adjacent intervals share the same end pose.
 float phase=t*.247+seed;
 float beat=floor(phase);
 float a=sin(beat*2.18+seed);
 float b=sin((beat+1.)*2.18+seed);
 return mix(a,b,smoothstep(.21,.58,fract(phase)));
}
`;
export const idleMotion = `
uniform vec4 people[${maxPeople}];
void settle(inout vec3 p,inout vec3 normal,int id,float arm){
 vec4 origin=people[id];
 vec3 local=(p-origin.xyz)/origin.w;
 // Every vertex uses the same body axes, including on curved piers.
 float code=arm*1024.-1.;
 mat2 facing=watchRotation(mod(code,256.)*(6.2831853/256.));
 local.xz=transpose(facing)*local.xz;
 normal.xz=transpose(facing)*normal.xz;
 float seed=float(id)*2.39996;
 float t=time*(.83+.21*cos(seed))+seed*3.;
 vec2 glance=glanceAt(t,seed+1.7);
 float scan=glance.x+.026*sin(t*1.4);
 float down=lookDown(t,seed+.73);
 float shoulder=smoothstep(.77,1.39,local.y);
 float head=smoothstep(1.46,1.56,local.y);
 float planted=smoothstep(.18,.88,local.y);
 float weight=.5*loadShift(t,seed);
 if(code<256.||code>=512.){
   float side=code<256.?1.:-1.;
   float swing=side*(.16*weight+.044*sin(t*1.23+arm));
   hinge(local,normal,vec2(-.032,1.146),(.12*down+.07*side*weight)*(1.-smoothstep(1.06,1.17,local.y)));
   hinge(local,normal,vec2(.048,1.398),swing);
 }
 // Counterbalance over the supporting leg. The head dips about
 // the neck, then the shoulders come forward under its weight.
 hinge(local,normal,vec2(.076,1.49),-head*(.24*down+.035*abs(scan)));
 float yaw=.24*shoulder*glance.y+.76*head*scan;
 mat2 swivel=watchRotation(yaw);
 vec2 neck=vec2(0.,.078*head);
 local.xz=neck+swivel*(local.xz-neck);
 normal.xz=swivel*normal.xz;
 local.x+=planted*.124*weight-.044*shoulder*weight;
 local.y+=shoulder*(.006*sin(t*1.66)-.018*abs(weight)-.19*weight*local.x);
 local.z+=shoulder*(.032*down+.009*weight);
 local.xz=facing*local.xz;
 normal.xz=facing*normal.xz;
 p=origin.xyz+local*origin.w;
}
`;
