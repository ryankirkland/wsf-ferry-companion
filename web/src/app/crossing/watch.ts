import { surface } from "./shipyard";
// Both watchkeepers receive the pose of each foot. Their hips
// follow the planted foot. Use the same displacement in the sun pass,
// the mirror, the main view and the deck's local contact shadow.
export const watch = `
uniform vec4 patrol[5];
mat2 watchRotation(float yaw){
 return mat2(cos(yaw),sin(yaw),-sin(yaw),cos(yaw));
}
vec4 footPose(float e,int foot){
 vec4 pose=patrol[(e<0.?0:2)+foot];
 // Compensate the stagger of the standing stance once each boot
 // turns into the line of travel. Otherwise one side always leads.
 if(e<0.){
   float aligned=smoothstep(.22,.84,max(pose.z,-pose.z-.69));
   vec2 heading=watchRotation(pose.z)*vec2(.636537,-.771246);
   pose.xy+=heading*(float(foot)-.5)*.208*.986*aligned;
 }
 return pose;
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
 vec2 glance=glanceAt(t,4.91+2.44*e);
 float scan=glance.x+.043*sin(t*1.37);
 float listen=smoothstep(.61,.94,cos(.49*t+.32*sin(.86*t)));
 vec4 left=footPose(e,0),rightBoot=footPose(e,1);
 vec4 stepPose=mix(left,rightBoot,foot);
 vec4 belt=(left+rightBoot)*.5;
 float gait=mix(stepPose.z,belt.z,smoothstep(.13,.88,h));
 if(e<0.)gait=mix(gait,patrol[4].y,smoothstep(.81,1.51,h));
 float walk=abs(left.x-rightBoot.x);
 // Suppress radio use throughout a walk, including double support.
 float moving=smoothstep(.21,.77,max(belt.z,-belt.z-.69));
 float stride=dot(patrol[0].xy-patrol[1].xy,watchRotation(belt.z)*watchFacing(e))*moving;
 listen*=1.-moving;
 float upper=smoothstep(.72,1.38,h);
 float shoulder=.34*glance.y+.062*sin(t*.51)-.36*stride;
 float turn=gait+upper*shoulder;
 // Keep the radio aligned with the cheek while listening.
 if(part==${surface.watch})turn+=smoothstep(1.49,1.61,h)*(.74-.64*listen)*scan;
 mat2 rot=mat2(cos(turn),sin(turn),-sin(turn),cos(turn));
 vec2 slide=stepPose.xy;
 if(e<0.)belt.x=patrol[4].x;
 vec2 hips=belt.xy+watchRotation(belt.z)*vec2(-.771246,-.636537)*(left.w-rightBoot.w)*.54*moving;
 float knee=max(0.,1.-abs(h-.48)*2.7);
 local+=watchFacing(e)*(.88*stepPose.w*knee);
 if(e<0.&&(part==${surface.leftLeg}||part==${surface.rightLeg})){
   vec2 facing=watchFacing(e);
   float along=dot(local,facing);
   float pivot=(foot-.5)*(-.208)*watchScale(e);
   float pitch=mix(patrol[4].z,patrol[4].w,foot)*(1.-smoothstep(.11,.29,h));
   vec2 boot=watchRotation(pitch)*vec2(along-pivot,h-.091);
   local+=facing*(boot.x+pivot-along);
   // Raise the ankle only enough to clear the toe or heel.
   float tip=max(.0,-.19*sin(pitch))+.09*max(.0,sin(pitch));
   p.y=2.92+.091+boot.y+max(.0,tip-stepPose.w);
 }
 p.y-=.038*walk*walk*smoothstep(.17,.87,h);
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
     hinge(arm,norm,vec2(.048,1.398),-.94*stride);
   }else{
   if(part==${surface.radio})hinge(arm,norm,vec2(.207,1.48),1.07*wristDrop);
   if(part!=${surface.sleeve})hinge(arm,norm,vec2(.092,1.146),-1.53*elbowDrop);
   hinge(arm,norm,vec2(.048,1.398),-.18*shoulderDrop+.56*stride);
   }
   norm.xz=norm.x*across+norm.z*facing;
   local=size*(arm.x*across+arm.z*facing);
   p.y=2.92+size*arm.y;
 }
 p.xz=origin+rot*local+mix(slide,hips,smoothstep(.13,.89,h))+upper*sway;
 p.y+=stepPose.w*(1.-smoothstep(.1,.82,h));
 norm.xz=rot*norm.xz;
}
`;
