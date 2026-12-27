// One base and scale per waiting passenger. A shared pose in the
// colour, shadow and mirror passes keeps boots and reflections together.
export const maxPeople = 176;
export const idleMotion = `
uniform vec4 people[${maxPeople}];
void settle(inout vec3 p,inout vec3 normal,int id,float arm){
 vec4 origin=people[id];
 vec3 local=(p-origin.xyz)/origin.w;
 float seed=float(id)*2.39996;
 float t=time*(.83+.21*cos(seed))+seed*3.;
 // A glance has a quick onset and a longer hold. The shoulders
 // follow the eyes. A different cadence drives the weight transfer.
 float look=smoothstep(.46,.93,sin(.83*t+.51*sin(.49*t)));
 float away=smoothstep(.58,.97,cos(.61*t+.33*sin(.25*t)));
 float scan=.61*look-.45*away+.041*sin(t*1.4);
 float shoulder=smoothstep(.77,1.39,local.y);
 float head=smoothstep(1.46,1.56,local.y);
 float planted=smoothstep(.18,.88,local.y);
 float weight=smoothstep(-.64,.74,sin(.49*t+.8*cos(.33*t)))-.5;
 if(arm>0.){
   // Swing from the shoulder in the wearer's own sagittal plane.
   float code=arm*1024.-1.;
   mat2 facing=watchRotation(mod(code,512.)*(6.2831853/256.));
   local.xz=transpose(facing)*local.xz;
   normal.xz=transpose(facing)*normal.xz;
   float swing=(code<512.?1.:-1.)*(.13*weight+.061*sin(t*1.23+arm));
   hinge(local,normal,vec2(.048,1.398),swing);
   local.xz=facing*local.xz;
   normal.xz=facing*normal.xz;
 }
 float yaw=.21*shoulder*scan+.79*head*scan;
 mat2 swivel=watchRotation(yaw);
 local.xz=swivel*local.xz;
 normal.xz=swivel*normal.xz;
 local.xz+=planted*vec2(cos(seed),sin(seed))*.092*weight;
 local.y+=shoulder*(.006*sin(t*1.66)-.018*abs(weight))-.012*head*away;
 p=origin.xyz+local*origin.w;
}
`;
