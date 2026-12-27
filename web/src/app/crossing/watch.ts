import { patrolFloats } from "./patrol";
import { surface } from "./shipyard";
// Both watchkeepers receive the pose of each foot. Their hips
// follow the planted foot. Use the same displacement in the sun pass,
// the mirror, the main view and the deck's local contact shadow.
export const watch = `
uniform vec4 patrol[${patrolFloats / 4}];
mat2 watchRotation(float yaw){
 return mat2(cos(yaw),sin(yaw),-sin(yaw),cos(yaw));
}
uniform vec4 joints[10];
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
// Transport the trouser rings along the two bones. Blend their axes
// across the kneecap and cuff, keeping the sole rigid about the ankle.
void watchLeg(inout vec3 p,inout vec3 norm,float e,int foot,vec4 pelvis){
 int j=(e<0.?1:6)+2*foot;
 vec4 ankle=joints[j],knee=joints[j+1];
 float k=2.*float(foot)-1.,size=watchScale(e);
 vec3 base=vec3(watchPost(e).x,2.92,watchPost(e).y);
 vec2 facing=watchFacing(e),across=vec2(facing.y,-facing.x);
 vec2 side=watchRotation(pelvis.w)*across;
 vec3 hip=pelvis.xyz+vec3(side.x,0.,side.y)*(k*.094*size);
 vec3 rest=(p-base)/size;
 float y=rest.y;
 vec2 offset=vec2(dot(rest.xz,across),dot(rest.xz,facing));
 vec3 n=vec3(dot(norm.xz,across),norm.y,dot(norm.xz,facing));
 float shift=.026*sin((e<0.?3.83159:.69)*7.);
 vec2 centre=vec2(k*.124+shift,k*(e<0.?-.104:.065));
 vec2 radial=offset-centre;
 vec2 sole=watchRotation(ankle.w)*vec2(radial.y,y-.091);
 vec2 horizontal=watchRotation(knee.w)*(across*radial.x+facing*sole.x);
 vec3 boot=ankle.xyz+size*vec3(horizontal.x,sole.y,horizontal.y);
 vec2 bn=watchRotation(ankle.w)*n.zy;
 vec2 flatNormal=watchRotation(knee.w)*(across*n.x+facing*bn.x);
 vec3 bootNormal=vec3(flatNormal.x,bn.y,flatNormal.y);
 centre=mix(centre,vec2(k*.104,centre.y+.026),smoothstep(.24,.473,y));
 radial=offset-mix(centre,vec2(k*.094,0.),smoothstep(.524,.907,y));
 vec3 axis=mix(ankle.xyz,knee.xyz,clamp((y-.091)/.382,0.,1.));
 axis=mix(axis,hip,max(0.,(y-.473)/.434));
 vec3 up=normalize(mix(knee.xyz-ankle.xyz,hip-knee.xyz,smoothstep(.392,.579,y)));
 side=watchRotation(mix(knee.w,pelvis.w,smoothstep(.19,.907,y)))*across;
 vec3 front=normalize(cross(vec3(side.x,0.,side.y),up));
 vec3 lateral=cross(up,front);
 float cuff=smoothstep(.145,.24,y);
 p=base+mix(boot,axis+size*(radial.x*lateral+radial.y*front),cuff);
 norm=normalize(mix(bootNormal,mat3(lateral,up,front)*n,cuff));
}
void moveWatch(inout vec3 p,inout vec3 norm,int part,float foot){
 float e=sign(p.z);
 vec4 pelvis=joints[e<0.?0:5];
 if(part==${surface.leftLeg}||part==${surface.rightLeg}){
   watchLeg(p,norm,e,int(foot),pelvis);
   return;
 }
 vec2 origin=watchPost(e);
 vec2 local=p.xz-origin;
 float h=p.y-2.92;
 float t=time+e*5.3;
 vec2 glance=glanceAt(t,4.91+2.44*e);
 float scan=glance.x+.043*sin(t*1.37);
 // Leave gaps between calls and vary how long the handset stays up.
 float call=t/(e<0.?18.7:23.3);
 float hold=.11+.14*fract(floor(call)*.61+.47*e);
 float listen=smoothstep(.28,.34,fract(call))*(1.-smoothstep(.34+hold,.408+hold,fract(call)));
 float yaw=e<0.?.5*(patrol[0].z+patrol[1].z):0.;
 float moving=smoothstep(.21,.77,max(yaw,-yaw-.69));
 float stride=dot(patrol[0].xy-patrol[1].xy,watchRotation(yaw)*watchFacing(e))*moving;
 listen*=1.-moving;
 float upper=smoothstep(.91,1.38,h);
 // Delay the shoulders slightly relative to the legs and let the
 // elbows follow through after each heel strike.
 float swing=stride-.95*(patrol[0].w-patrol[1].w)*moving;
 float shoulder=(.34*glance.y+.062*sin(t*.51))*(1.-.86*moving)+.24*swing;
 float facingYaw=e<0.?patrol[4].y:0.;
 float chest=facingYaw+shoulder;
 float lead=e<0.?patrol[5].w:0.;
 float turn=mix(pelvis.w,chest,upper);
 if(part==${surface.watch}&&h>1.48*watchScale(e)){
   float size=watchScale(e);
   float neck=smoothstep(1.48,1.56,h/size);
   vec2 facing=watchFacing(e),across=vec2(facing.y,-facing.x);
   vec3 head=vec3(dot(local,across),h,dot(local,facing))/size;
   norm.xz=vec2(dot(norm.xz,across),dot(norm.xz,facing));
   float dip=.29*lookDown(t,2.22+e)*(1.-.84*moving)-.071*moving;
   // Check the lane between steps while the shoulders keep swinging.
   float checkLane=.21*moving*smoothstep(.36,.86,sin(.97*t+.38));
   hinge(head,norm,vec2(.083,1.5),-neck*(dip*(1.-listen)+.052*listen));
   float gaze=neck*(lead+checkLane+(.74-.64*listen)*scan*(1.-.78*moving)-.21*swing);
   mat2 look=watchRotation(gaze);
   head.xz=vec2(0.,.083)+look*(head.xz-vec2(0.,.083));
   norm.xz=look*norm.xz;
   norm.xz=norm.x*across+norm.z*facing;
   local=size*(head.x*across+head.z*facing);
   p.y=2.92+size*head.y;
 }
 mat2 rot=watchRotation(turn);
 float balance=.5*loadShift(t,2.3*e);
 vec2 sway=vec2(.092*balance,.016*cos(t*.82))*(1.-.75*moving);
 p.y+=upper*(.007*sin(t*1.53)-.018*abs(balance));
 if(part==${surface.freeArm}||part==${surface.sleeve}||part==${surface.handset}||part==${surface.radio}){
   // Compose the wrist, elbow and shoulder from the hand inward.
   // Pivots use the same body frame and scale as the two apron figures.
   float size=watchScale(e);
   vec2 facing=watchFacing(e);
   vec2 across=vec2(facing.y,-facing.x);
   vec3 arm=vec3(local.x,p.y-2.92,local.y)/size;
   arm.xz=vec2(dot(arm.xz,across),dot(arm.xz,facing));
   norm.xz=vec2(dot(norm.xz,across),dot(norm.xz,facing));
   // Lead with the upper arm, then bend the elbow and bring the
   // handset to the cheek. Reverse that order on the way down.
   float shoulderDrop=1.-smoothstep(.0,.82,listen);
   float elbowDrop=1.-smoothstep(.09,.94,listen);
   float wristDrop=1.-smoothstep(.18,1.,listen);
   if(part==${surface.freeArm}){
     float bend=1.-smoothstep(1.08,1.16,arm.y);
     // Rotate around the tapered forearm, keeping the elbow fixed.
     vec2 axis=mix(vec2(-.26,.064),vec2(-.247,-.032),clamp((arm.y-.871)/.275,0.,1.));
     mat2 twist=watchRotation(patrol[5].z*(1.-smoothstep(.87,1.14,arm.y)));
     arm.xz=axis+twist*(arm.xz-axis);
     norm.xz=twist*norm.xz;
     hinge(arm,norm,vec2(-.032,1.146),bend*patrol[5].y);
     hinge(arm,norm,vec2(.048,1.398),patrol[5].x);
   }else{
   if(part==${surface.radio})hinge(arm,norm,vec2(.207,1.48),1.58*wristDrop);
   if(part!=${surface.sleeve})hinge(arm,norm,vec2(.092,1.146),-2.23*elbowDrop);
   hinge(arm,norm,vec2(.048,1.398),-.18*shoulderDrop+.34*swing);
   }
   rot=watchRotation(chest);
   upper=1.;
   norm.xz=norm.x*across+norm.z*facing;
   local=size*(arm.x*across+arm.z*facing);
   p.y=2.92+size*arm.y;
 }
 // The jacket and neck already lean forward in the rest mesh.
 // Straighten under the loaded hip and ease forward at push-off.
 float posture=moving*(.044-.055*stride*stride);
 p.xz=origin+pelvis.xz+rot*local+upper*(sway-posture*(watchRotation(yaw)*watchFacing(e)));
 p.y+=pelvis.y-.907*watchScale(e);
 norm.xz=rot*norm.xz;
}
`;
