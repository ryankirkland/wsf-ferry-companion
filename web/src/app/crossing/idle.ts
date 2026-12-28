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
#if defined(PASSENGER) && !defined(REGIONAL)
uniform float pierTime;
// The two walkers descend the 2.64 m rise. During stance the boot
// moves uphill relative to the pelvis exactly as far as it travels.
// During swing, accelerate and decelerate the returning foot.
void downRamp(inout vec3 p,inout vec3 normal,vec3 base,float size,float code,float u){
 bool first=u<25.;
 float distanceLeft=first?9.92:11.16;
 float t=clamp((pierTime-(first?.4:1.16))*(first?.99:1.03),0.,distanceLeft+1.);
 float travel=t-.5+.5*pow(max(0.,1.-t),2.)-.5*pow(max(0.,t-distanceLeft),2.);
 float moving=min(1.,min(t,distanceLeft+1.-t));
 mat2 basis=mat2(-.5548675,-.8319387,.8319387,-.5548675);
 vec2 local=transpose(basis)*(p.xz-base.xz);
 float h=(p.y-base.y)/size;
 bool arm=code<256.||(code>=512.&&code<768.);
 float side=arm?(code<256.?1.:-1.):(code>=1280.?1.:-1.);
 float phase=fract(travel/1.24+(side>0.?.25:.75));
 float swing=clamp((phase-.56)/.44,0.,1.);
 float stepU=(phase-.28-smoothstep(0.,1.,swing))*1.24;
 float lift=sin(3.14159*swing);
 float weight=code<1024.?0.:1.-smoothstep(.12,.91,h);
 float shift=weight*stepU+.093*lift*weight*(1.-weight);
 if(arm){
   float turn=-.39*cos(6.283185*phase)*moving;
   vec2 pivot=vec2(-.048,1.398*size);
   vec2 reach=pivot+watchRotation(turn)*(vec2(local.x,p.y-base.y)-pivot);
   shift=reach.x-local.x;
   p.y=base.y+reach.y;
   vec2 n=transpose(basis)*normal.xz;
   vec2 bend=watchRotation(turn)*vec2(n.x,normal.y);
   normal.xz=basis*vec2(bend.x,n.y);
   normal.y=bend.y;
 }
 float stride=6.283185*travel/1.24;
 p.xz+=basis*vec2(-travel+moving*shift,.033*sin(stride)*moving*(1.-weight));
 p.y+=-.08*travel+.08*weight*(local.x+moving*shift)+
     moving*(.128*weight*lift*lift+.023*(1.-weight)*cos(2.*stride));
}
#endif
void settle(inout vec3 p,inout vec3 normal,int id,float arm,bool pier){
 vec4 origin=people[id];
 vec3 local=(p-origin.xyz)/origin.w;
 // Every vertex uses the same body axes, including on curved piers.
 float code=arm*2048.-1.;
 mat2 facing=watchRotation(mod(code,256.)*(6.2831853/256.));
 local.xz=transpose(facing)*local.xz;
 normal.xz=transpose(facing)*normal.xz;
 float seed=float(id)*2.39996;
 float clock=time;
 #if defined(PASSENGER) && !defined(REGIONAL)
 vec2 q=mat2(-.5548675,.8319387,-.8319387,-.5548675)*(origin.xz-vec2(145.,37.));
 bool landing=pier&&abs(q.x)<90.&&abs(q.y)<24.;
 if(landing)clock=pierTime;
 #endif
 float t=clock*(.83+.21*cos(seed))+seed*3.;
 vec2 glance=glanceAt(t,seed+1.7);
 float scan=glance.x+.026*sin(t*1.4);
 float down=lookDown(t,seed+.73);
 float shoulder=smoothstep(.77,1.39,local.y);
 float head=smoothstep(1.46,1.56,local.y);
 float planted=smoothstep(.18,.88,local.y);
 float weight=.5*loadShift(t,seed);
 if(code>=768.&&code<1024.){
   // The speaker finishes an outward gesture, then rests the arm
   // between remarks. Rotate around the posed shoulder, not the neck.
   float phase=mod(max(clock,0.),17.);
   float speak=smoothstep(.18,.82,phase)*(1.-smoothstep(2.14,3.36,phase));
   float relax=1.-speak;
   vec3 pivot=vec3(.154,1.41,.092);
   mat2 tuck=watchRotation(.49*relax);
   local.xz=pivot.xz+tuck*(local.xz-pivot.xz);
   normal.xz=tuck*normal.xz;
   hinge(local,normal,pivot.zy,.19*speak-1.26*relax);
 }else if(code<256.||(code>=512.&&code<768.)){
   float side=code<256.?1.:-1.;
   float swing=side*(.16*weight+.044*sin(t*1.23+arm));
   hinge(local,normal,vec2(-.032,1.146),(.12*down+.07*side*weight)*(1.-smoothstep(1.06,1.17,local.y)));
   hinge(local,normal,vec2(.048,1.398),swing);
 }
 // Counterbalance over the supporting leg. The head dips about
 // the neck, then the shoulders come forward under its weight.
 hinge(local,normal,vec2(.076,1.49),-head*(.24*down+.035*abs(scan)));
 float yaw=.24*shoulder*glance.y+.76*head*scan;
 #if defined(PASSENGER) && !defined(REGIONAL)
 if(landing&&q.y< -16.&&q.y> -21.&&q.x> -16.&&q.x<6.){
   float look=smoothstep(.14,.86,sin(clock*.56+seed));
   yaw+=look*(.37*shoulder+.42*head)*sign(cos(seed));
   weight+=.46*sin(clock*.51+seed)*look;
   // The listener follows the boat after the speaker lowers a hand.
   if(q.x>4.6){
     float follow=smoothstep(3.27,4.71,clock)*(1.-smoothstep(12.63,14.8,clock));
     yaw=mix(yaw,.61*shoulder+.71*head+.11*scan,follow);
     weight=mix(weight,.86,follow);
   }
 }
 #endif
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
 #if defined(PASSENGER) && !defined(REGIONAL)
 if(landing&&((abs(q.x-24.14)<.02&&abs(q.y+2.76)<.02)||
              (abs(q.x-25.72)<.02&&abs(q.y+2.07)<.02)))
   downRamp(p,normal,origin.xyz,origin.w,code,q.x);
 #endif
}
`;
