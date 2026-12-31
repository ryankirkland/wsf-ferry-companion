import { walkOnBridges } from "./walkOn";
import { orchardBlock, portOrchard } from "./portOrchard";
import { navyPiers } from "./navalYard";
import { kingstonContacts, queueMotion } from "./kingstonQueue";
import { seventh, towerTrim } from "./northTowers";
import { centerDolphin } from "./dolphin";
import { uphillBlocks } from "./uphill";
import { serviceRoof } from "./roofscape";
import { spanFinish } from "./spanFinish";
import { fountainPark } from "./fountainPark";
import { shoreHome, floorRise } from "./shoreHomes";
import { uploadDistricts } from "./districts";
import type { Frustum } from "./groves";
import { marinaRows } from "./marinaRows";
import { pier58 } from "./pier58";
import { unionStreet } from "./unionStreet";
import { serviceFloat } from "./pier57";
import { overlook } from "./overlook";
import { aquarium } from "./aquarium";
import { edgewater } from "./edgewater";
import { boardingFloat } from "./pier50";
import { berthRails } from "./landings";
import { bremertonQueue, queueScale } from "./bremertonQueue";
import { pier50Queue } from "./pier50Queue";
import { waitingRoom } from "./waiting";
import { boardingSign } from "./footFerries";
import { occupiedBays, pier48 } from "./pier48";
import { terraces } from "./terraces";
import { seneca } from "./seneca";
import { extrude, sectionVertex, type Sections } from "./sections";
import { portBlock } from "./waterfront";
import { alaskanWay, pier56Walk, seattle, westernAvenue } from "./seattle";
import {
  bremerton,
  departure,
  yardSheds,
  conference,
  marinaWalk,
} from "./bremerton";
import { skyline, roofProjection, canyonLight } from "./skyline";
import { harbor, promenade, terminals } from "./harbor";
import { depthOnly } from "./sunlight";
import { relief, type Apply } from "./forest";
import { landmarks } from "./landmarks";
import { boxes, upload } from "./boxes";
import { random, type Gpu } from "./gpu";
import { common } from "./ocean";

const vertex =
  relief +
  roofProjection +
  `
#ifdef NORTH_SOUND
uniform float quayHeave;
#endif
uniform vec4 boarding;
layout(location=0) in vec3 center;
layout(location=1) in vec3 size;
layout(location=2) in vec3 paint;
layout(location=3) in vec3 shape;
layout(location=4) in vec2 foundation;
out vec3 pigment;
flat out vec3 facade;
flat out vec2 wall;
flat out float tangentSign;
flat out int pavement;
const int order[6]=int[6](0,1,2,2,1,3);
void main(){
 // Reject complete stationary boxes before sampling terrain. The
 // solar frustum has half-extents 128,128,460 m, so every caster
 // lies within 500 m of the ship plus its own bounding radius.
 // Keep the roof atlas, moving traffic and offset Needle legs intact.
 bool pod=shape.y==12.||shape.y==13.;
 bool rim=shape.y== -7.;
 // The wheel turns on the ambient clock. During accelerated
 // crossings its speed stays independent of the vessel speed.
 float spin=overhead?0.:time*.02618;
 vec3 origin=center;
 if(pod){
   vec2 before=vec2(cos(shape.x),sin(shape.x));
   vec2 after=vec2(cos(shape.x+spin),sin(shape.x+spin));
   origin.zy+=25.*(after-before);
 }
 if(!overhead&&shape.y>=0.){
   float radius=.5*length(size)+1.;
   vec2 delta=origin.xz-eye.xz;
   float farDepth=dot(delta,forward.xz)+(origin.y-eye.y)*forward.y+
                  max(0.,forward.y)*500.+radius;
   bool hidden=lightCamera?length(origin.xz-boat.xy)>500.+radius:
      (farDepth<0.||abs(dot(delta,right.xz))>lens.x*farDepth+radius);
   if(hidden){gl_Position=vec4(2.,2.,2.,1.);return;}
 }
 int face=gl_VertexID/6;
 int i=order[gl_VertexID%6];
 float side=face%2==0?1.:-1.;
 vec3 corner=vec3(float(i%2)*2.-1.,float(i/2)*2.-1.,side);
 if(face>=4)corner=corner.zxy;
 else if(face>=2)corner=corner.yzx;
 vec3 p=corner*.5*size;
 bool traffic=shape.y== -4.;
 if(shape.y>=0.||traffic){
   // Below -1, the taper stores the fractional narrowing toward
   // the bow. The same hull is used by the mirror and roof passes.
   if(shape.z< -1.)p.z*=1.+(shape.z+1.)*max(0.,corner.x);
   else if(shape.z<0.)p.z*=1.+shape.z*max(0.,corner.y);
   else p.xz*=1.-shape.z*max(0.,corner.y);
 }
 detail=vec3(face>=4?p.z:p.x,p.y,(shape.y==13.||traffic||(face>=2&&face<4))?0.:shape.y);
 float heading=pod?0.:shape.x;
 float c=cos(heading),s=sin(heading);
 if(shape.y== -11.){
   vec2 axis=vec2(c,s);
   vec2 gap=boarding.xy-center.xz;
   float openGate=length(gap)<15.?smoothstep(.55,1.,boarding.z):0.;
   float edge=(clamp(dot(gap,axis),-2.8,2.8)+shape.z*1.52)*openGate;
   p.xz=axis*mix(edge,shape.z*4.5,.5+shape.z*p.x/4.5)+vec2(-s,c)*p.z;
 }else if(shape.y== -10.){
   vec2 along=vec2(c,s);
   vec2 hinge=center.xz-along*shape.z;
   vec2 gap=boarding.xy-hinge;
   if(overhead||boarding.z<.002||length(gap)>15.){
     gl_Position=vec4(2.,2.,2.,1.);return;
   }
   // The carriage tracks the door along the head of the bridge.
   float slide=clamp(dot(gap,along),-2.8,2.8);
   float reach=(p.z+.5)*boarding.z;
   p.xz=along*(p.x+slide*(1.-reach))+gap*reach;
   p.y+=reach*(boarding.w-.08);
 }else if(rim){
   // Rotate the strut and its centre about the common axle.
   mat2 turn=mat2(cos(spin),sin(spin),-sin(spin),cos(spin));
   vec2 axle=vec2(-4910.,31.15);
   origin.zy=axle+turn*(origin.zy-axle);
   p.zy=turn*mat2(c,s,-s,c)*p.zy;
 #ifdef NORTH_SOUND
 }else if(shape.y== -8.||shape.y== -9.){
   // The anchor is track station zero. Slide the boarding plate back
   // under the sill before the gate moves out of alignment. Keep it
   // clear of other hulls, reverse sailings and the static roof map.
   vec2 axis=vec2(c,s);
   vec2 gate=foundation+axis*20.;
   float drift=distance(boat.xy+boat.zw*.33,gate);
   bool aligned=abs(hullScale.y-.390144)<.0001&&dot(boat.zw,axis)>.9999;
   float travel=aligned?max(drift-.17,speed*1.35):1.;
   if(overhead||(shape.y== -8.&&travel>=.53)){
     gl_Position=vec4(2.,2.,2.,1.);return;
   }
   if(shape.y== -9.){
     float angle=1.53*(1.-smoothstep(.11,.26,travel));
     p.x+=.5*size.x+shape.z;
     p.xy=mat2(cos(angle),sin(angle),-sin(angle),cos(angle))*p.xy;
   }else{
     float reach=(size.z*.5-p.z)*(1.-smoothstep(.27,.53,travel));
     p.z=-reach;
     p.y+=reach*(.274+quayHeave/1.28);
   }
   p.xz=mat2(c,s,-s,c)*p.xz;
 #endif
 }else if(shape.y< -4.5){
   // Incline the member first, then align the entire frame in plan.
   float ct=cos(shape.z),st=sin(shape.z);
   if(shape.y< -5.5)p.xy=mat2(ct,st,-st,ct)*p.xy;
   else p.zy=mat2(ct,st,-st,ct)*p.zy;
   p.xz=mat2(c,s,-s,c)*p.xz;
 }else if(traffic)p.xz=mat2(c,s,-s,c)*p.xz;
 else if(shape.y< -2.5){
   p.xy=mat2(c,s,-s,c)*p.xy;
 }else if(shape.y< -1.5){
   // Bend paired columns around the Needle's elevator core. Anchoring
   // every section to the same centre keeps the tripod level on sloping land.
   float t=clamp((center.y+p.y)/141.,0.,1.);
   float radius=5.2+16.*pow(1.-t,3.)+12.*pow(t,7.);
   p.xz=mat2(c,s,-s,c)*(p.xz+vec2(radius,shape.z));
 }else if(shape.y<0.)p.zy=mat2(c,s,-s,c)*p.zy;
 else p.xz=mat2(c,s,-s,c)*p.xz;
 float y=max(0.,streetGrade(foundation));
 if(center.x>21430.&&center.x<21595.&&center.z> -4585.&&center.z< -4400.)y=0.;
 if(pier57(center.xz))y=0.;
 pavement=(face==2&&center.x==21514.&&size.x==114.)?1:0;
 // Apply horizontal shadow bias only to the apron and finger decks.
 if(face==2&&((center.x==21533.5&&center.z== -4382.&&size.x==123.)||
    (center.x>110.&&center.x<226.&&center.z>20.&&center.z<95.&&
     ((size.x==57.&&size.z==18.)||(size.x==40.&&size.z==5.8)))))pavement=5;
 if(face==2&&abs(center.x-21655.)<22.&&abs(center.z+4384.)<19.)pavement=4;
 #ifdef NORTH_SOUND
 // Use the Kingston pontoon's local station and offset on its top face.
 if(face==2&&size.x==40.1&&size.z==9.2&&center.z< -25700.){
   pavement=3;
   detail.xy=mat2(c,-s,s,c)*p.xz+vec2(20.,11.4);
 }
 #endif
 if(face==2&&center.x==21606.&&size.x==267.){
   pavement=2;
   // Recover the local parking axes using the mapped pier heading.
   detail.xy=mat2(c,-s,s,c)*p.xz;
 }
 world=p+origin+vec3(0.,y,0.);
 // Traffic reuses foundation for signed speed and initial distance.
 // Clip the two ends below the pavement and omit moving objects
 // from the static roof occlusion map.
 if(traffic){
   float span=shape.x==0.?198.:322.;
   float travel=mod(foundation.y+time*foundation.x,span);
   world.xz+=vec2(-s,c)*(travel-.5*span);
   world.y-=y+4.*(1.-smoothstep(0.,7.,min(travel,span-travel)));
   if(overhead)world.y=-50.;
 }
 float facing=face<2?-s*side:c*side;
 float slope=face<2?c*side:s*side;
 if((shape.y==0.||shape.y==21.)&&shape.z< -1.&&face<2){
   vec2 normal=normalize(vec2(facing,slope)-vec2(c,s)*(.5*size.z*(shape.z+1.)/size.x));
   facing=normal.x;
   slope=normal.y;
 }
 wall=vec2(facing,slope);
 tangentSign=face<2?side:-side;
 float light=max(0.,dot(sun.xz,vec2(facing,slope)));
 facade=vec3(fract(center.x*.371+center.z*.179),size.y,light);
 // Fit an integer number of upper floor windows to each wall.
 if(detail.z==10.||detail.z==11.){
   float span=face>=4?size.z:size.x;
   float pitch=2.36+.34*mod(floor(facade.x*7.),4.);
   // Five pilasters on each long face. Keep each exposed
   // interval an integer number of windows, with half bays at both ends.
   if(detail.z==11.&&face<2){
     float bay=.2*span;
     float count=2.*max(1.,floor(.5*bay/pitch+.5));
     detail.x=detail.x/bay*count;
   }else detail.x=(detail.x/span+.5)*max(1.,floor(span/pitch+.5));
 }
 // Retain the normal bay grid, then distinguish the two marina faces.
 // All curved conference bays share the same foundation. The brick
 // return is the third section of the mapped block at (48,-187).
 if(detail.z==2.&&foundation.x==24.&&foundation.y== -146.)detail.z=16.;
 if(detail.z==11.&&abs(center.x-71.814)<.02&&abs(center.z+175.76)<.02)detail.z=17.;
 if((detail.z==10.||detail.z==11.)&&abs(foundation.x-49.)<147.&&abs(foundation.y+215.)<136.)detail.z=18.;
 pigment=paint*(face>=2&&face<4?.86:.6+.42*light);

 gl_Position=overhead?vec4(overheadUV(world.xz)*2.-1.,1.-world.y/200.,1.):project(world);
}`;
const fragment =
  common +
  roofProjection +
  canyonLight +
  waitingRoom +
  boardingSign +
  `
// Project the pixel footprint into material space before branching on
// individual piles and fittings. The shared noise texture has mipmaps.
float surfaceNoise(vec2 uv,vec2 footprint){
 return textureLod(noiseMap,uv/256.,log2(max(1.,max(footprint.x,footprint.y)))).r;
}
` +
  spanFinish + queueMotion +
  `
// Local axes are station along a run and signed distance to its rail.
// Filter the three bars and each upright on the receiving deck.
vec3 railRun(float x){
 const vec3 runs[${berthRails.length}]=vec3[${berthRails.length}](
   ${berthRails.map(([u,,w])=>`vec3(${u-w/2},${w},${w/Math.ceil(w/2.6)})`).join(",")});
 // The gate splits the fourth ten-metre bay into two short runs.
 int bay=int(clamp(floor(x/10.)+5.,0.,6.));
 return runs[bay+(x>=-15.5?1:0)];
}
float berthGuard(vec2 p,vec2 light,float span,float pitch,float aa){
 if(p.x< -2.5||p.x>span+2.5||abs(p.y)>2.5)return 0.;
 float hit=0.;
 for(int i=0;i<3;i++){
   vec2 q=p+light*(i==0?.37:i==1?.71:1.08);
   float edge=max(abs(q.y),max(-q.x,q.x-span));
   hit=max(hit,1.-smoothstep(.019,.054+aa,edge));
 }
 vec2 post=vec2(clamp(round((p.x+.53*light.x)/pitch)*pitch,0.,span),0.);
 vec2 d=p-post;
 float h=clamp(-dot(d,light)/max(.001,dot(light,light)),0.,1.08);
 float upright=1.-smoothstep(.045,.093+aa,length(d+light*h));
 return max(hit*.73,upright)*min(1.,.12/aa);
}
centroid in vec3 detail;
in vec3 world;
in vec3 pigment;
flat in vec3 facade;
flat in vec2 wall;
flat in float tangentSign;
flat in int pavement;
out vec4 color;
void main(){
 vec3 c=pigment;
 float kind=round(detail.z);
 vec3 pixel=fwidth(world);
 vec2 facePixel=vec2(pixel.x+pixel.z,pixel.y);
 bool downtown=world.x>20300.&&world.x<22950.&&abs(world.z+4950.)<1640.;
 vec3 exterior=world+vec3(wall.x,0.,wall.y)*2.4;
 vec3 emission=vec3(0.);
 float bounce=1.;
 #ifdef REGIONAL
 if(min(distance(world.xz,PORT_A),distance(world.xz,PORT_B))<620.){
 #else
 if(downtown||length(world.xz-vec2(65.,-105.))<535.){
 #endif
   // The moving depth map covers the nearby terminal, including
   // gantry cables and railings. Fade in the coarser roof map at
   // the same boundary where sunshine() fades its depth samples.
   vec2 solar=abs(lightPosition(world).xy);
   float distant=smoothstep(.82,1.,max(solar.x,solar.y));
   float shade=1.;
   if(distant>0.)shade=mix(1.,visibility(world+vec3(0.,1.,0.),sun),distant);
   bounce=.54+.46*shade;
   if(kind>.5){
     bounce*=1.-.24*roofCoverage(district(exterior.xz+wall*6.),world.y,world.y+17.);
     if(downtown&&world.y<70.){
       float opposite=roofCoverage(district(exterior.xz+wall*29.),world.y,world.y+36.);
       bounce*=1.-.38*opposite*(1.-smoothstep(38.,70.,world.y));
     }
   }
 }
 // Cloud gaps span multiple blocks. Track the light field in world
 // space so a pan does not move it across a stationary facade.
 float cloudShade=n((world.xz-sun.xz*world.y/sun.y)*.0046+time*.0017);
 float sunlight=smoothstep(.22,.72,cloudShade);
 bounce*=.76+.34*sunlight;
 float wear=texture(noiseMap,(world.xz*.19+world.y*.58)/256.).r*.35+texture(noiseMap,world.xz*(1.86/256.)).r*.65;
 c*=.82+.31*wear;
 #ifdef SOUTHWORTH
 #ifdef WESTERN_RAMP
 // Maintenance decks in guides.ts. Resolve each panel in its own
 // axes, including the diagonal wings and the two detached dolphins.
 if((abs(facade.y-.42)<.002||abs(facade.y-.34)<.002)&&abs(detail.y-.5*facade.y)<.002&&distance(world.xz,SOUTHWORTH)<112.){
   vec2 d=world.xz-SOUTHWORTH;
   vec2 q=vec2(dot(d,WESTERN_AXIS),abs(dot(d,vec2(-WESTERN_AXIS.y,WESTERN_AXIS.x))));
   bool wing=facade.y<.38;
   float station=q.x<33.?12.:q.x<78.?54.:102.;
   float halfSpan=wing?10.5475:station==12.?8.25:station==54.?5.15:3.6;
   vec2 uv=wing?mat2(.85328,-.52145,.52145,.85328)*(q-vec2(-5.,14.75)):q-vec2(station,20.5);
   float edge=(wing?.93:2.275)-abs(uv.y);
   float end=halfSpan-abs(uv.x);
   if(edge>-.01&&end>-.01&&world.y>3.6){
     float aa=max(.018,.46*facePixel.x);
     float pitch=wing?2.1095:1.55;
     float joint=abs(mod(uv.x+halfSpan-(wing?0.:.5)+pitch*.5,pitch)-pitch*.5);
     float line=(1.-smoothstep(.013,.046+aa,joint))*min(1.,.062/aa);
     float bolt=length(vec2(joint-.14,edge-.21));
     float stud=(1.-smoothstep(.012,.046+aa,bolt))*min(1.,.043/aa);
     float grain=surfaceNoise(uv*vec2(1.5,12.),facePixel.xx*vec2(1.5,12.));
     float bit=wing?9.:length(vec2(end-.9,uv.y-1.));
     float damp=1.-smoothstep(.02,.91,min(min(edge,end),bit-.16)+.67*(wear-.5));
     c*=vec3(.84+.26*grain+.12*facade.x-.28*line-.21*stud)-vec3(.33,.29,.25)*damp;
     c+=vec3(.099,.12,.136)*sunlight*stud;
   }
 }
 // Project the crosshead and tower bracing onto the span in local
 // metres. The moving shadow map loses thin latticework at this range.
 if(world.y>3.51&&world.y<4.06&&distance(world.xz,SOUTHWORTH)<52.){
   mat2 basis=mat2(WESTERN_AXIS,vec2(-WESTERN_AXIS.y,WESTERN_AXIS.x));
   vec2 q=transpose(basis)*(world.xz-SOUTHWORTH);
   if(q.x< -10.&&abs(q.y)<7.22){
     vec2 ray=transpose(basis)*sun.xz/max(.12,sun.y);
     vec2 beam=abs(q+vec2(15.,0.)+ray*(14.58-world.y));
     float soft=.24+.54*facePixel.x;
     float shade=1.-smoothstep(-soft,soft,max(beam.x-1.57,beam.y-11.65));
     // Solve for the height at which the ray meets the inner truss.
     float h=(7.68-sign(ray.y)*q.y)/max(.001,abs(ray.y));
     if(h<14.32-world.y){
       float u=abs(q.x+15.+h*ray.x);
       float bay=abs(mod(world.y+h-3.92,5.2)-2.6);
       float strut=min(abs(u-1.6),abs(u-bay*3.2/5.2));
       float lattice=(1.-smoothstep(.06,.19+soft,strut))*(1.-smoothstep(1.65,1.97,u));
       shade=max(shade,.77*lattice);
     }
     // At midday the crosshead projects beyond the lip. The lower
     // seaward X braces still cast across the edge of the apron.
     float rise=(-13.4-q.x)/(abs(ray.x)>.001?ray.x:.001);
     if(rise>0.&&rise<14.32-world.y){
       float lateral=abs(abs(q.y+ray.y*rise)-9.5);
       float bay=abs(mod(world.y+rise-3.92,5.2)-2.6);
       float strut=min(abs(lateral-1.82),abs(lateral-bay*3.64/5.2));
       shade=max(shade,.76*(1.-smoothstep(.06,.17+soft,strut))*(1.-smoothstep(1.87,2.22,lateral)));
     }
     // Diffuse skylight below the beam and pile caps, independent
     // of the position of the direct solar shadow.
     float crosshead=1.-smoothstep(.35,4.65,abs(q.x+15.));
     float toe=length(max(abs(vec2(q.x+15.,abs(q.y)-7.68))-vec2(2.55,.48),0.));
     float post=length(vec2(abs(q.x+15.)-1.6,abs(q.y)-7.68));
     bounce*=1.-.14*crosshead-.39*(1.-smoothstep(.03,1.68,toe))-.22*(1.-smoothstep(.43,1.29,post));
     bounce*=1.-.39*shade*smoothstep(.08,.31,sun.y)*(.57+.43*sunlight);
   }
 }
 // Southworth's four vehicle lanes continue onto the transfer span.
 // Apply the wear to the deck and stripe faces themselves, so the
 // reflection pass sees identical joints without coplanar decals.
 if(world.y>3.54&&world.y<3.66&&abs(detail.y-.5*facade.y)<.002){
   vec2 offset=world.xz-SOUTHWORTH;
   vec2 q=vec2(dot(offset,WESTERN_AXIS),dot(offset,vec2(-WESTERN_AXIS.y,WESTERN_AXIS.x)));
   if(q.x> -70.&&q.x< -10.&&abs(q.y)<6.94){
     float aa=max(.045,.42*facePixel.x);
     float grit=surfaceNoise(q*8.6,vec2(facePixel.x*8.6));
     float sweep=surfaceNoise(q*vec2(.15,3.6),facePixel.xx*vec2(.15,3.6));
     float lane=mod(q.y+.16*(sweep-.5)+.21*(n(q*.18)-.5),3.54)-1.77;
     float track=1.-smoothstep(.09,.44+aa,abs(abs(lane)-.82));
     float rubber=track*(.036+.143*sweep)*(.44+.81*n(q*vec2(.1,1.4)))*(1.-smoothstep(.34,.85,aa));
     float crossing=5.32*clamp((-18.-q.x)/13.,0.,1.);
     float foot=1.-smoothstep(.62,1.32,abs(q.y-crossing)+.29*(wear-.5));
     float path=foot*smoothstep(-45.,-42.,q.x);
     float ramp=smoothstep(-40.2,-39.8,q.x);
     float influence=smoothstep(-69.,-54.,q.x);
     c*=1.-influence*(rubber+.08*ramp+.11*(.5-grit));
     c=mix(c,vec3(.52,.49,.42),path*(.12+.26*grit));
     if(facade.y<.06){
       // Rubber scuffs through the edges of the angled yellow path.
       c=mix(c,vec3(.28,.271,.244),smoothstep(.55,.89,.58*grit+.42*wear+.43*rubber));
     }else{
       // Paired edges of the fixed-deck hinge plate and the narrower
       // end joint behind the passenger bridge. Resolve at pixel scale.
       float hinge=abs(q.x+40.);
       float joint=min(abs(hinge-.31),abs(q.x+10.44));
       float line=(1.-smoothstep(.034,.085+aa,joint))*min(1.,.135/aa);
       float plate=1.-smoothstep(.24,.35+aa,hinge);
       c=mix(c,vec3(.444,.418,.36)*(.73+.47*wear),plate*.73);
       c*=1.-.73*line;
       // Contact immediately behind the bow bridge's fixed hinge.
       float heel=length(max(abs(q-vec2(-10.29,0.))-vec2(.3,1.12),0.));
       c*=1.-.46*(1.-smoothstep(.01,.23,heel));
     }
   }
 }
 #endif
 // Both the collar and shaft sample the same timber. Keep the tide
 // level continuous, with local salt blooms and worn rubbing faces.
 if(world.y<4.8&&facade.y>1.4&&distance(world.xz,SOUTHWORTH)<112.){
   vec2 delta=southworthPile(world.xz);
   if(dot(delta,delta)<.51){
     vec2 center=world.xz-delta;
     float timber=n(center*1.21);
     float along=dot(delta,vec2(wall.y,-wall.x));
     vec2 uv=vec2(along,world.y)+center*.57;
     float grain=surfaceNoise(uv*vec2(9.,.68),facePixel*vec2(9.,.68));
     float scuff=surfaceNoise(uv*vec2(1.7,6.),facePixel*vec2(1.7,6.));
     float tide=world.y-.81+.31*(grain-.5)+.21*(wear-.5);
     float salt=(1.-smoothstep(.04,.39,abs(tide-.19)))*(.21+.48*wear);
     float scrape=smoothstep(.45,.84,.46*scuff+.54*grain+.14*timber)*
       (1.-smoothstep(.32,1.25,abs(world.y-2.39)));
     vec3 dry=mix(vec3(.242,.209,.185),vec3(.48,.421,.346),timber);
     dry=mix(dry,vec3(.63,.573,.492),scrape);
     vec3 wet=vec3(.12,.164,.136)+vec3(.067,.086,.096)*grain;
     c=mix(wet,dry,smoothstep(-.14,.35,tide));
     c=mix(c,vec3(.58,.59,.49),salt)*(.67+.52*grain+.21*facade.z);
   }
 }
 #endif
 // Ripples expand from the five bronze fountain heads. Limit the
 // highlights to basin tops and the film running down each sculpture.
 if(world.x< -43.&&world.x> -110.&&world.z>33.&&world.z<108.){
   float head=clamp(floor(dot(world.xz-vec2(-52.,42.),vec2(-12.,14.))/340.+.5),0.,4.);
   vec2 radial=world.xz-vec2(-52.-12.*head,42.+14.*head);
   float radius=length(radial);
   if(abs(world.y-3.193)<.021&&radius<10.7){
     vec2 path=mat2(14.,-12.,12.,14.)*radial/sqrt(340.);
     path.x/=1.+.42*path.y/8.9;
     float angle=atan(path.y,path.x);
     // Advance faster around the broader end of the pool. Use
     // 78 pavers per turn and wrap the cell IDs at the join.
     float arc=(angle-.18*cos(angle))*12.414086;
     float course=length(path*vec2(1.,.846))*2.04;
     vec2 tile=vec2(arc+.5*mod(floor(course),2.),course);
     vec2 seam=abs(fract(tile)-.5);
     float footprint=max(fwidth(course),fwidth(arc));
     float visible=1.-smoothstep(.27,.95,footprint);
     float stone=n(vec2(mod(floor(tile.x),78.),floor(tile.y))+.5);
     c=mix(vec3(.424,.434,.435),vec3(.741,.716,.683),mix(.5,stone,visible));
     c*=1.-mix(.036,.19*smoothstep(.39,.49,max(seam.x,seam.y)),visible);
   }else if(abs(world.y-3.37)<.003&&radius<8.2){
     float ripple=sin(radius*9.-time*4.1+wear*6.);
     ripple=.39*ripple+.61*(2.*n(radial*4.+time*.71)-1.);
     vec2 reflected=radial+normalize(world.xz-eye.xz)*(1.86+.46*ripple);
     float bronze=1.-smoothstep(1.,2.2,length(reflected));
     c=mix(vec3(.095,.207,.217),vec3(.46,.219,.112),bronze);
     c+=vec3(.34,.41,.45)*(.5+.5*ripple)*wear;
     vec2 basin=mat2(14.,-12.,12.,14.)*radial/sqrt(340.);
     float impact=length(basin/vec2(1.56,2.46));
     c+=vec3(.62)*exp(-abs(impact-1.03)*8.9)*wear;
   }
 }
 if(world.x<10.&&world.x> -49.&&world.z> -12.&&world.z<42.)
    c=spanSurface(world,c,wear,pixel);
 #ifdef NORTH_SOUND
 // The same tide mark continues up both boardwalk reaches.
 if(world.y<3.38&&world.z< -25815.&&world.z> -26032.&&abs(world.x-9660.)<110.){
   mat2 basis;
   vec4 row;
   vec2 q=kingWalk(world.xz,basis,row);
   float post=-row.x*clamp(round(-q.x/row.x),0.,row.y);
   if(abs(q.x-post)<row.w+.025&&abs(abs(q.y)-row.z)<row.w+.025){
     float grain=surfaceNoise(vec2(q.x+q.y,world.y)*vec2(21.,.94),facePixel*vec2(21.,.94));
     float tide=world.y-1.08+.58*(grain-.5)+.43*(wear-.5)+.34*(facade.x-.5);
     float dry=smoothstep(-.45,.56,tide);
     c=mix(vec3(.078,.129,.109),pigment*(.79+.44*facade.x),dry)*(.62+.72*grain+.11*wear);
     c+=vec3(.14,.125,.088)*(1.-smoothstep(.02,.24,abs(tide)))*grain;
   }
 }
 // Salt streaks follow the fall of the Kingston gable from the
 // flashing around the three ventilator boots to the eaves.
 if(world.y>7.39&&world.y<7.98&&world.z< -25815.&&world.z> -25890.){
   vec2 roof=kingLocal(world.xz)+vec2(1.,-.6);
   if(abs(roof.x+83.)<31.55&&abs(roof.y)<2.74){
     float fold=abs(mod(roof.x,2.)-1.);
     float aa=max(.014,.43*facePixel.x);
     float seam=(1.-smoothstep(.01,.084+aa,fold))*min(1.,.09/aa);
     float grain=surfaceNoise(roof*vec2(11.,.7),facePixel.xx*vec2(11.,.7));
     float vent=min(abs(roof.x+105.),min(abs(roof.x+84.),abs(roof.x+61.)));
     float runoff=1.-smoothstep(.31,1.18,vent+.43*(grain-.5));
     c*=1.-.24*seam-.34*runoff*(.38+.8*grain)+.11*(grain-.5);
   }
 }
 // Scuffed rubber shoulders and the salt band across the float fascia.
 if(world.y<2.13&&world.z< -25744.&&world.z> -25796.&&abs(world.x-9745.)<20.){
   vec2 q=kingLocal(world.xz);
   if(abs(q.x)<20.1&&abs(q.y)>4.48&&abs(q.y)<5.35){
     vec2 delta=abs(kingFender(q));
     float grain=surfaceNoise(vec2(q.x*14.+q.y*11.,world.y*4.),facePixel*vec2(14.,4.));
     float tide=world.y-.42+.36*(grain-.5)+.28*(wear-.5)+.048*sin(q.x*6.+time*2.6);
     float damp=1.-smoothstep(-.24,.26,tide);
     if(delta.x<.27&&delta.y<.38){
       float corner=smoothstep(.115,.24,delta.x)*smoothstep(.16,.34,delta.y);
       float scrape=smoothstep(.45,.78,grain*.51+wear*.49+.13*corner);
       float band=1.-smoothstep(.08,.6,abs(world.y-1.38+.38*(wear-.5)));
       c+=vec3(.19,.17,.14)*(.41*corner+.66*scrape*band+.24*grain);
       c*=.81+.34*grain+.24*facade.x;
     }
     c=mix(c,vec3(.095,.142,.127)*(.61+.76*grain),damp*.78);
     c+=vec3(.11,.124,.113)*(1.-smoothstep(.02,.115,abs(tide)))*wear;
   }
 }
 if(pavement==3){
   vec2 q=detail.xy;
   float aa=max(.012,.47*facePixel.x);
   // Grip aggregate, panel edges and salt collecting at the junctions.
   vec2 pitch=vec2(4.,2.3);
   vec2 uv=q-vec2(0.,6.8);
   vec2 edge=abs(mod(uv+pitch*.5,pitch)-pitch*.5);
   // Filter each axis separately. At a grazing angle the short ends
   // foreshorten much more than the long edges along the berth.
   vec2 halfPixel=max(vec2(.009),.5*mat2(.277,.961,.961,.277)*pixel.xz);
   vec2 lines=(1.-smoothstep(vec2(.007),vec2(.029,.022)+halfPixel,edge))
              *min(vec2(1.),vec2(.031,.021)/halfPixel);
   float seam=max(.23*lines.x,.17*lines.y);
   float joint=(1.-smoothstep(.032,.077+aa,length(edge)))*min(1.,.051/aa);
   float grit=surfaceNoise(uv*15.,facePixel.xx*15.);
   float sweep=surfaceNoise(uv*vec2(1.9,8.),facePixel.xx*vec2(1.9,8.));
   float panel=surfaceNoise(floor(uv/pitch)+.5,vec2(1.));
   float turn=length((q-vec2(19.8,10.3))*vec2(.79,1.));
   float scuff=(1.-smoothstep(.63,2.85,turn+.68*(wear-.5)))*smoothstep(.21,.73,.66*sweep+.34*grit);
   // Rust and trapped moisture gather at the cleats and guide shoes.
   float lateral=abs(q.y-11.4);
   float cleat=min(abs(q.x-7.),min(abs(q.x-14.),abs(q.x-32.)));
   float hardware=min(length(vec2(cleat,lateral-3.89)),
                      length(vec2(abs(q.x-20.)-18.,lateral-3.64))-.59);
   float rust=1.-smoothstep(.11,.97,hardware+.46*(sweep-.5));
   c=pigment*(.65+.16*wear+.23*grit+.15*sweep+.15*panel-.29*scuff-seam-.10*joint);
   c*=1.-vec3(.12,.24,.31)*rust;
   // Match the queue posts and return rail bases in boardingFloat.
   bool inner=q.y<11.4;
   float span=inner?15.84:18.16;
   float stepU=span/(inner?8.:10.);
   float post=3.+stepU*round(clamp(q.x-3.,0.,span)/stepU);
   float rail=abs(abs(q.y-11.4)-1.8);
   float base=length(vec2(post-q.x,rail));
   float endPost=8.4+2.*round(clamp(q.y-8.4,0.,6.)*.5);
   base=min(base,length(q-vec2(38.,endPost)));
   float contact=.52*(1.-smoothstep(.10,.4+aa,base));
   if(q.x>6.&&q.x<22.4&&q.y>8.85&&q.y<12.7){
     float travel=queueTravel();
     ${kingstonContacts}
   }
   c*=1.-contact*(1.-smoothstep(.1,.37,aa));
 }
 #endif
 // Water runs from the rail shoes onto the exposed concrete.
 // Sample on the fascia so the marks taper without raised decals.
 if(world.y>2.545&&world.y<3.295&&abs(world.x-21533.5)<61.51&&abs(world.z+4382.)<22.51){
   bool west=abs(world.x-21472.)<.012;
   if(west||abs(world.z+4359.5)<.012){
     float dist=west?world.z+4403.35:world.x-21474.;
     float spacing=west?3.3:4.;
     float index=round(dist/spacing);
     float age=n(vec2(index,west?13.:31.));
     float h=3.295-world.y;
     float drop=abs(dist-spacing*index+.042*(n(world.xy+world.zy)-.5));
     float wet=1.-smoothstep(.06,.192+.16*age,drop);
     float stain=wet*smoothstep(.2,.74,age)*(1.-smoothstep(.1,.21+.57*age,h));
     if(!west&&index>10.&&index<15.)stain=0.;
     c*=1.-.25*stain-.068*n(vec2(dist*.77,h*1.66));
   }
 }
 // Soft contact falloff where the low firehouse meets the promenade.
 // The tower stands at the landward corner, down-sun of the roof.
 if(abs(world.z+4622.)<36.&&abs(world.x-21553.)<39.&&world.y<4.1){
   vec2 q=abs(world.xz-vec2(21553.,-4622.))-vec2(13.5,12.5);
   float edge=length(max(q,0.));
   bounce*=.52+.48*smoothstep(.0,2.27,edge+max(0.,world.y-3.56));
   vec2 slab=abs(fract((world.xz-vec2(21534.,-4622.))/3.)-.5);
   float joint=smoothstep(.448,.498,max(slab.x,slab.y))*(1.-smoothstep(135.,415.,length(world-eye)));
   c*=.93+.09*n(world.xz*1.73)-.18*joint;
 }
 // Pier 48. Repaired asphalt and worn paint on the overflow deck.
 if(pavement==2){
   vec2 q=detail.xy;
   vec2 footprint=pixel.xz+.031*pixel.zx;
   float grit=surfaceNoise(q*5.2,footprint*5.2);
   float salt=surfaceNoise(q*.19,footprint*.19);
   vec2 strip=vec2(q.x+q.y*.014,q.y);
   float repair=n(floor(strip/vec2(27.,5.6))+.5);
   float aggregate=surfaceNoise(q*vec2(.21,3.4),footprint*vec2(.21,3.4));
   c*=.68+.22*salt+.23*grit+.18*aggregate+.17*repair;
   c*=1.-.17*smoothstep(.74,.91,repair);
   float curb=min(133.5-abs(q.x),78.-abs(q.y));
   c*=.66+.34*smoothstep(.28,3.6,curb+.68*grit);
   // Match the 28 by 6 parking grid in parking(). Filter the paint
   // across the pixel instead of drawing 174 thin boxes over the deck.
   float aisle=abs(mod(q.y-15.+4.7,9.4)-4.7);
   float tire=abs(abs(aisle-4.36+.42*(salt-.5))-.83);
   c*=1.-.19*(1.-smoothstep(.09,.59,tire))*aggregate;
   float bay=abs(mod(q.x-22.+1.605,3.21)-1.605);
   float aa=max(.055,footprint.x*.55);
   float lines=(1.-smoothstep(.012,.012+aa,bay))*min(1.,.115/aa);
   float edge=max(abs(q.x-66.94)-45.04,abs(q.y-38.5)-26.55);
   float stall=lines*(1.-smoothstep(2.85,3.,aisle));
   float divider=(1.-smoothstep(.025,.11+.45*footprint.y,abs(aisle-2.91)))*min(1.,.24/max(.01,footprint.y));
   float border=abs(abs(q.y)-69.);
   float lane=1.-smoothstep(.09,.24+.4*footprint.y,border);
   float paint=max(lane,max(stall,divider)*step(edge,0.));
   c=mix(c,vec3(.83,.76,.56),paint*(.24+.49*salt+.21*grit));
   // Parked cars lie outside the moving depth map. Transform the
   // light into the deck frame and trace a low body and narrower roof.
   if(boat.x>20800.&&q.x>18.&&q.x<116.&&q.y>8.&&q.y<69.){
     const highp int bays[6]=int[6](${occupiedBays.join(",")});
     vec2 light=mat2(wall.x,-wall.y,wall.y,wall.x)*sun.xz/max(.47,sun.y);
     float shade=0.;
     for(int i=0;i<2;i++){
       vec2 point=q-vec2(23.6,15.)+light*(i==0?.62:1.39);
       vec2 spot=clamp(round(point/vec2(3.21,9.4)),vec2(0.),vec2(27.,5.));
       if(((bays[int(spot.y)]>>int(spot.x))&1)==0)continue;
       vec2 edge=abs(point-spot*vec2(3.21,9.4))-(i==0?vec2(.91,2.11):vec2(.78,1.47));
       float rim=max(edge.x,edge.y)+.23*max(0.,min(edge.x,edge.y));
       shade=max(shade,1.-smoothstep(-.17,.26+aa,rim));
     }
     c*=1.-shade*(night?0.:.46)*(.68+.32*sunlight);
   }
 }
 // Colman Dock. Abrasion runs along the traffic lanes and up the piles.
 if(world.x>21438.&&world.x<21570.&&world.z> -4585.&&world.z< -4400.&&world.y<10.){
   float slip=min(abs(world.z+4450.),min(abs(world.z+4506.),abs(world.z+4547.)));
   float mottling=surfaceNoise(world.xz*3.4+world.y*.7,pixel.xz*3.4+pixel.y*.7);
   if(pavement==1){
     float tracks=abs(mod(slip,1.5)-.75+.12*(wear-.5));
     float streak=surfaceNoise(world.xz*vec2(.17,7.),pixel.xz*vec2(.17,7.));
     c*=1.-(.052+.16*streak)*(.37+.79*n(world.xz*vec2(.12,.6)))*(1.-smoothstep(.07,.41,tracks));
     c*=.69+.31*smoothstep(.0,.54,abs(world.x-21457.));
     float grit=surfaceNoise((world.xz-vec2(21457.,-4450.))*26.,pixel.xz*26.);
     c*=(.89+.21*mottling)*(.84+.31*grit);
     c*=1.-.41*smoothstep(6.28,7.18,slip);
     // Paired tire paths and salt picked up at the apron hinge.
     float sweep=n(vec2(world.x*.068,world.z*.29));
     float tyre=abs(abs(slip-2.74+.87*(sweep-.5))-.82+.17*(streak-.5));
     float track=(1.-smoothstep(.12,.59,tyre))*(.41+.54*n(world.xz*.68));
     float apron=1.-smoothstep(21472.,21492.,world.x);
     float sediment=smoothstep(.45,.81,n(world.xz*.32)+.18*mottling);
     c=mix(c,vec3(.54,.483,.385),.39*sediment*apron);
     c*=1.-.19*track*apron;
   }else if(abs(world.x-21472.)<2.65&&abs(slip-9.5)<2.3&&world.y<4.04){
     float runoff=n(vec2(slip*7.3+world.x*3.1,world.y*.57));
     float post=length(vec2(abs(world.x-21472.)-1.6,abs(slip-9.5)-1.82));
     c*=.61+.25*mottling+.32*runoff;
     c*=.48+.52*smoothstep(.25,1.23,post);
     c-=vec3(.038,.085,.12)*smoothstep(.66,.85,runoff);
   }else if(world.x<21476.&&slip>8.){
     float salt=smoothstep(.47,.86,mottling+.16*wear);
     c=mix(c,vec3(.28,.235,.191),salt*.37);
     c*=.74+.38*surfaceNoise(world.xz*8.+.65*world.y,pixel.xz*8.+.65*pixel.y);
     c*=mix(vec3(.48,.61,.49),vec3(1.),smoothstep(.6,2.8,world.y+mottling*.68));
   }
 }
 // Colman Dock wing walls. The yellow wale is pieced between
 // splices, with worn paint around each through-bolt. Vary grain
 // along a pile independently of the steel cap and tide stain.
 if(world.x>=21438.99&&world.x<=21475.01&&world.y<9.55&&
    min(min(abs(world.z+4433.),abs(world.z+4480.)),min(abs(world.z+4518.),abs(world.z+4561.)))<1.23){
   vec2 uv=vec2(world.x+world.z,world.y);
   float grain=surfaceNoise(uv*vec2(36.,1.9),facePixel*vec2(36.,1.9));
   float scar=surfaceNoise(uv*vec2(5.,15.),facePixel*vec2(5.,15.));
   float pits=surfaceNoise(uv*64.,facePixel*64.);
   float seam=abs(mod(world.x-21439.,6.)-3.);
   if(abs(world.y-8.)<.405&&pigment.r>pigment.b*1.4){
     float joint=1.-smoothstep(2.91,2.99,seam);
     float lip=smoothstep(.295,.398,abs(world.y-8.));
     float chips=smoothstep(.76,.98,.42*pits+.58*scar+.12*lip+.08*(1.-joint));
     c=mix(pigment,vec3(.246,.192,.144),chips)*(.62+.29*joint+.19*grain+.16*(pits-.5));
     c*=1.-.42*lip;
   }else if(world.y>9.27){
     c=pigment*(.7+.36*scar+.19*grain);
   }else{
     float wood=surfaceNoise(uv*vec2(8.,.47)+.19*grain,facePixel*vec2(8.,.47));
     float tip=smoothstep(8.96,9.34,world.y);
     float wet=smoothstep(1.73,3.25,world.y+.35*grain);
     c=mix(vec3(.049,.071,.062),pigment*vec3(1.32,1.26,1.16),wet);
     c*=(.38+.66*wood+.48*grain+.17*pits)*(1.-.47*tip);
     c*=.67+.33*smoothstep(0.,.53,abs(world.y-8.)-.39);
   }
 }
 // Wale end plate. Shaded washers, hex heads and rusty trails on
 // the exposed face use the same four fixing centers on every slip.
 if(world.x>21438.87&&world.x<21438.99&&abs(world.y-8.)<.38){
   float across=min(min(abs(world.z+4433.),abs(world.z+4480.)),min(abs(world.z+4518.),abs(world.z+4561.)));
   if(across<1.12){
     vec2 uv=vec2(across,world.y-8.);
     float grit=surfaceNoise(uv*88.,facePixel*88.);
     vec2 delta=abs(uv)-vec2(.922,.231);
     float radius=length(delta);
     float ring=1.-smoothstep(.062,.081,radius);
     float hex=max(abs(delta.x),dot(abs(delta),vec2(.5,.866)));
     float nut=1.-smoothstep(.032,.046,hex);
     float rust=exp(-abs(delta.x+.013*(grit-.5))*22.)*(1.-smoothstep(.21,.36,uv.y));
     c=pigment*(.76+.28*grit+.21*surfaceNoise(uv*11.,facePixel*11.));
     c*=1.-.32*smoothstep(.29,.38,abs(uv.y));
     c*=1.-vec3(.22,.45,.54)*rust;
     float shade=.3+.43*smoothstep(-.04,.053,delta.y*sign(uv.y));
     c=mix(c,vec3(.47,.49,.47)*shade,ring);
     c=mix(c,vec3(.084,.072,.061)+.17*smoothstep(.018,.04,hex)*shade,nut);
   }
 }
 // White tubular members of the Great Wheel pick up diffuse skylight.
 if(abs(world.x-21258.)<6.&&abs(world.z+4910.)<26.&&world.y>4.&&pigment.r>.49){
   bounce=max(bounce,.91);
   if(night)emission=vec3(.38,.65,1.)*smoothstep(6.,25.,length(world.yz-vec2(31.15,-4910.)));
 }
 // The overhang cuts off skylight on the timber bents, right down
 // to the high tide stain. Keep the white fascia above them lit.
 if(downtown&&world.x<21600.&&world.y<3.14)
   c*=.44+.56*smoothstep(1.93,3.14,world.y);
 // The low tops of the two concrete dolphins see open sky, even
 // though they sit below the neighboring pier's overhang.
 if(world.y>1.99&&world.y<2.30&&abs(world.z+4528.)<9.2&&
    (abs(world.x-21399.)<13.2||abs(world.x-21434.)<5.3)){
   float salt=n(world.xz*.54);
   float grit=surfaceNoise(world.xz*8.3,pixel.xz*8.3);
   vec2 span=world.x<21420.?vec2(13.,9.):vec2(5.,6.);
   vec2 edge=span-abs(world.xz-vec2(world.x<21420.?21399.:21434.,-4528.));
   float wet=smoothstep(.97,2.54,min(edge.x,edge.y)+.41*salt);
   c=pigment*(.64+.31*salt+.17*grit)*(.46+.54*wet);
   bounce=max(.87,bounce);
 }
 // Above the waterline the light gelcoat and concrete pontoons
 // pick up sky light. Reserve the wet stain for timber and steel.
 float stain=.52+.48*smoothstep(0.,3.2,world.y);
 if(world.x<500.&&world.y<4.){
   float marina=1.-smoothstep(181.,238.,length(world.xz-vec2(231.,-154.)));
   float pale=smoothstep(.31,.66,min(pigment.r,pigment.g));
   stain=mix(stain,1.19,marina*pale*smoothstep(-.04,.64,world.y)*(1.-smoothstep(2.4,4.,world.y)));
 }
 c*=stain;
 // Shelter walls interrupt the weathering on the concrete apron.
 if(world.x>115.&&world.x<179.&&world.z>25.&&world.z<93.&&abs(world.y-3.)<.02){
   vec2 q=mat2(-.5548675,.8319387,-.8319387,-.5548675)*(world.xz-vec2(145.,37.));
   float drip=max(abs(q.x+17.)-16.,abs(q.y+10.)-5.15);
   float trace=n(q*vec2(.62,1.13));
   float wet=exp(-abs(drip+.31*(trace-.5))*1.83);
   float grit=surfaceNoise(q*11.3,pixel.xz*11.3);
   float edge=abs(mod(q.x+2.5,5.)-2.5);
   float dirt=(1.-smoothstep(.01,.22,edge))*(.35+.65*trace);
   c=mix(c,pigment,.72);
   c*=.98+.061*(1.-smoothstep(-.8,.01,drip))-.17*wet*(.43+.83*trace)
      -.13*dirt+.24*(grit-.5);
   if(pavement==5&&q.y< -4.&&q.x> -44.51){
     // Separate pours age at different rates. Worn aggregate runs
     // from the double doors around the bench ends to the gate.
     float row=step(-20.47,q.y)+step(-15.,q.y)+step(-11.51,q.y)+step(-8.1,q.y);
     vec2 slab=vec2(floor(q.x*.2),row);
     float tone=surfaceNoise(slab+vec2(32.5,51.5),vec2(1.));
     float salt=n(q*.56+trace*.47);
     float transverse=min(min(abs(q.y+20.47),abs(q.y+15.)),min(abs(q.y+11.51),abs(q.y+8.1)));
     float seam=min(edge,transverse);
     float stain=exp(-seam*(7.1+7.3*salt))*smoothstep(.22,.72,salt+.19*grit);
     float turn=length(q-vec2(-30.7,-12.3));
     float path=q.x< -30.7?(q.y> -12.3?abs(q.x+34.4):abs(turn-3.7)):
                length(vec2(max(q.x+15.35,0.),q.y+16.));
     float traffic=1.-smoothstep(.29,1.87,path+.58*(trace-.5));
     float rub=traffic*smoothstep(.17,.69,.62*salt+.38*grit);
     c*=.91+.18*tone-.13*stain+.12*(salt-.5);
     // Scuffs collect near the mat and where the queue turns.
     float turnWear=1.-smoothstep(.2,2.43,abs(q.x+15.46));
     float mat=1.-smoothstep(1.1,4.7,length(q-vec2(-33.3,-10.)));
     float fleck=surfaceNoise(q*vec2(3.2,1.83),pixel.xz*vec2(3.2,1.83));
     float scuff=traffic*(.25*rub+.11*fleck)*(.28+.94*max(mat,turnWear));
     c*=1.+scuff*(.49+.46*fleck);
     // Broken drag marks in the turning area outside the mat,
     // and on the approach to the boarding curb.
     vec2 pivot=q-(q.x< -25.?vec2(-33.94,-10.4):vec2(-16.8,-19.92));
     if(dot(pivot,pivot)<14.){
       vec2 heel=pivot+vec2(.29,-.36);
       float arc=abs(length(pivot*vec2(.85,1.17))-2.12);
       float track=abs(length(heel*vec2(1.12,.86))-2.34);
       float mark=1.-smoothstep(.021,.112+.16*fleck,min(arc,track));
       float broken=smoothstep(.46,.71,.7*fleck+.3*trace);
       float fade=1.-smoothstep(8.,14.,dot(pivot,pivot));
       c*=1.+fade*(-.14*mark*broken+.11*max(mat,turnWear)*smoothstep(.45,.71,fleck));
     }
     float stanchion=length(vec2(abs(mod(q.x+5.,10.)-5.),q.y+21.71));
     c*=1.-.39*exp(-stanchion*1.53)*(.77+.45*fleck);
     float damp=smoothstep(.53,.86,trace*.3+salt*.51+wet*.24+.06*stain);
     c=mix(c,vec3(.198,.244,.265),.26*damp*(1.-traffic));
   }
   // Rust leaches from the pier shoes onto the concrete. Runoff
   // fans out from the two downslope corners of each square pad.
   if(q.x>=-45.&&q.x<12.&&abs(q.y)<8.2){
     float post=clamp(round(q.x/11.),-4.,1.);
     vec2 delta=vec2(q.x-11.*post,abs(q.y)-3.21);
     float rim=length(max(abs(delta)-.63,0.));
     float width=.09+.061*max(delta.y,0.);
     float streak=abs(abs(delta.x+.24*(trace-.5)+.094*delta.y*sin(7.*post))-.52);
     float runoff=(1.-smoothstep(.04,width+.17*grit,streak))*smoothstep(.38,.81,delta.y)*
                  (1.-smoothstep(1.,3.7,delta.y+.71*trace));
     float rust=clamp(.69*exp(-rim*2.43)+.46*runoff,0.,.8)*(.65+.46*trace);
     rust*=smoothstep(-45.,-44.65,q.x)*(1.-smoothstep(11.65,12.,q.x));
     c=mix(c,vec3(.231,.153,.091),rust);
   }
   // Sky obstruction beneath the long covered gangway and at the
   // shelter wall. Leave cast shadows to the directional light pass.
   float aisle=max(abs(q.x+17.)-29.,abs(q.y)-3.66);
   float cover=1.-smoothstep(-1.83,1.29,aisle);
   float sheltered=1.-smoothstep(-1.14,1.42,drip);
   float edgeShade=exp(-6.4*abs(drip+.39));
   c*=1.-max(.29*cover,.14*sheltered)-.082*edgeShade;
 }
 // The two pitched roofs and the rising gangway use different panel
 // spacing. Keep runoff tied to their actual standing seams.
 if(world.y>6.5&&world.y<9.4&&abs(world.x-145.)<50.&&abs(world.z-37.)<64.){
   vec2 q=mat2(-.5548675,.8319387,-.8319387,-.5548675)*(world.xz-vec2(145.,37.));
   bool hall=q.y< -4.;
   float v=abs(q.y+(hall?10.:0.));
   float eave=hall?5.15:3.655;
   bool ramp=q.x>12.;
   float height=ramp?6.645+.08*min(q.x-12.,33.):
     (hall?7.255:6.63)+(eave-v)*(hall?1.41/4.9955:1.22/3.5819);
   if(v<eave&&q.x<61.&&(!hall||q.x< -1.)&&q.x>(hall?-33.:-46.)&&abs(world.y-height)<.043){
     float u=ramp?(q.x<45.?(q.x-12.)/1.5:(q.x-45.)/1.6):(q.x+(hall?33.:46.))*.5;
     float sheet=floor(u+.5);
     float panel=surfaceNoise(vec2(sheet+.5,(hall?7.:13.)+sign(q.y+(hall?10.:0.))),vec2(1.));
     float flow=surfaceNoise(vec2(q.x*8.,v*.54),vec2(facePixel.x*8.,.1));
     float rim=smoothstep(eave-1.4,eave,v);
     float seam=exp(-abs(fract(u)-.5)*17.);
     float bank=surfaceNoise(vec2(.127*q.x,.083*q.y),vec2(.1));
     c*=.931+.059*panel+.074*flow-.078*seam-rim*(.29*seam+.17*flow);
     c+=vec3(.024,.043,.054)*bank*(1.-.72*rim);
   }
 }
 // Streaks under the rail sockets and chipped paint near the fenders.
 if(world.x>115.&&world.x<209.&&world.z>25.&&world.z<95.&&world.y>2.74&&world.y<3.06){
   vec2 q=mat2(-.5548675,.8319387,-.8319387,-.5548675)*(world.xz-vec2(145.,37.));
   if(abs(q.y+22.02)<.15&&q.x> -44.&&q.x<12.){
     vec3 run=railRun(q.x);
     float station=q.x-run.x;
     float socket=abs(station-clamp(round(station/run.z)*run.z,0.,run.y));
     float post=abs(mod(q.x+5.,10.)-5.);
     float chips=surfaceNoise(vec2(q.x,world.y)*vec2(9.,18.),facePixel*vec2(9.,18.));
     float wear=max(1.-smoothstep(.51,1.78,post),1.-smoothstep(1.,5.,abs(q.x+15.5)));
     if(world.y<3.)c*=.88+.18*chips-.33*exp(-socket*5.7)*(.54+chips);
     else c=mix(c,vec3(.264,.241,.187),(.15+.72*wear)*smoothstep(.36,.74,chips));
   }
 }
 // The painted rail along the outer float turns twice at the finger.
 if(world.x>115.&&world.x<209.&&world.z>25.&&world.z<95.&&world.y>2.97&&world.y<4.13){
   mat2 local=mat2(-.5548675,.8319387,-.8319387,-.5548675);
   vec2 q=local*(world.xz-vec2(145.,37.));
   mat2 finger=mat2(-.7451744,.6668696,.6668696,.7451744);
   vec2 toe=finger*(q+vec2(43.,9.));
   // Keep the shoe contact on the grip strip as well as the apron.
   // The depth pass handles the rest of each rider's shadow.
   if(boat.x<1000.&&world.y<=3.05&&q.y< -15.7&&q.y> -21.55&&q.x> -16.7&&q.x<6.1){
     const vec4 boots[${bremertonQueue.length}]=vec4[${bremertonQueue.length}](
       ${bremertonQueue.map(([u,v,a])=>`vec4(${u},${v},${Math.cos(a).toFixed(5)},${Math.sin(a).toFixed(5)})`).join(",")});
     vec2 light=local*sun.xz/max(.49,sun.y);
     float contact=0.;
     for(int i=0;i<${bremertonQueue.length};i++){
       vec2 delta=q-boots[i].xy;
       if(abs(delta.x)>1.3)continue;
       float h=clamp(-dot(delta,light)/max(.01,dot(light,light)),0.,.37);
       vec2 foot=delta+h*light;
       vec2 offset=boots[i].zw*.124;
       float soles=min(length(foot-offset),length(foot+offset));
       float shade=1.-smoothstep(.031,.193+.33*h,soles);
       contact=max(contact,shade*(.427-.849*h));
     }
     c*=1.-contact;
   }
   // The queue has one bar per run and ten uprights. Include the
   // thin grip-strip overlays as shadow receivers, not just the slab.
   if(!night&&world.y<3.06&&q.x> -19.6&&q.x<9.6&&q.y< -13.8){
     vec2 light=local*sun.xz/max(.41,sun.y);
     float blur=clamp(.54*length(pixel.xz),.025,.36);
     float contact=0.;
     for(int i=0;i<2;i++){
       float start=i==0?-13.69:-16.98;
       float span=7.-start;
       vec2 p=q-vec2(start,i==0?-19.7:-16.4);
       vec2 bar=p+.86*light;
       float hit=max(abs(bar.y),max(-bar.x,bar.x-span));
       float pitch=span/9.;
       vec2 post=p-vec2(clamp(round((p.x+.49*light.x)/pitch)*pitch,0.,span),0.);
       float h=clamp(-dot(post,light)/max(.001,dot(light,light)),0.,.98);
       float shade=(1.-.55*h)*(1.-smoothstep(.036,.074+blur+.047*h,length(post+h*light)));
       float slack=abs(fract(bar.x/pitch+.5)-.5)*2.;
       float belt=(.45-.21*slack)*(1.-smoothstep(.012,.05+blur+.061*slack,hit));
       contact=max(contact,max(shade,belt));
     }
     c*=1.-.34*contact*min(1.,.13/blur)*(.69+.31*sunlight)*smoothstep(.0,.12,sun.y);
   }
   if(pavement==5&&!night){
     vec2 light=local*sun.xz/max(.41,sun.y);
     float aa=clamp(.54*length(pixel.xz),.025,.36);
     float shade=0.;
     if(q.y< -18.9&&abs(q.x+15.5)>2.5){
       vec3 run=railRun(q.x);
       shade=berthGuard(q-vec2(run.x,-21.71),light,run.y,run.z,aa);
     }
     if(q.x< -41.){
       shade=max(shade,berthGuard(q.yx+vec2(21.71,44.),light.yx,10.676,2.1352,aa));
       shade=max(shade,berthGuard(toe+vec2(0.,2.73),finger*light,39.,2.4375,aa));
     }
     c*=1.-.38*shade*(.69+.31*sunlight);
   }else if(world.y>3.31&&min(pigment.r,pigment.g)>.47&&
            (abs(q.y+21.71)<.08||(abs(q.x+44.)<.08&&q.y< -11.)||abs(toe.y+2.73)<.08)){
     vec2 axis=abs(q.y+21.71)<.08?-local[0].yx:vec2(-local[0].x,local[0].y);
     vec2 outward=abs(toe.y+2.73)<.08?vec2(-.25,.968):axis;
     c*=.93+.15*max(0.,dot(outward,sun.xz));
     float upper=smoothstep(3.92,4.03,world.y);
     c=mix(c,vec3(.876,.913,.914),.11+.27*upper);
   }
 }
 // Open truss on the sloping span. Cooler light from the water
 // reaches the lower chords, fading into the shade beneath the eaves.
 if(world.x>105.&&world.x<143.&&world.z> -17.&&world.z<31.&&world.y>2.95&&world.y<9.17){
   vec2 q=mat2(-.5548675,.8319387,-.8319387,-.5548675)*(world.xz-vec2(145.,37.));
   float h=world.y-3.-.08*clamp(q.x-12.,0.,33.);
   if(h<3.41&&q.x>=11.93&&q.x<60.56&&abs(abs(q.y)-3.48)<.128){
     float fill=1.-smoothstep(.08,2.69,h);
     float panel=sin(q.x*1.36+q.y*.48);
     float seam=abs(mod(q.x-12.+1.375,2.75)-1.375);
     float joint=(1.-smoothstep(.07,.34,seam))*step(q.x,45.);
     c*=1.-.29*smoothstep(1.67,3.52,h)-.14*joint;
     c+=vec3(.046,.105,.142)*fill*(.78+.22*panel)*smoothstep(-.2,.09,h);
   }
 }
 // The shore walkway has a separate seven-metre pile spacing.
 if(world.y<4.4&&abs(world.x-68.)<44.&&abs(world.z+38.)<44.){
   vec2 axis=vec2(cos(.809),sin(.809));
   vec2 q=transpose(mat2(axis,vec2(-axis.y,axis.x)))*(world.xz-vec2(68.,-38.));
   float index=round((q.x+46.)/7.);
   float offset=q.x+46.-7.*index;
   float edge=abs(q.y)-10.18;
   if(index>=0.&&index<=(q.y<0.?12.:13.)&&abs(offset)<.48&&abs(edge)<.477){
     float age=.5+.5*sin(2.39*index+sign(q.y)*3.6);
     vec2 uv=vec2(q.x+edge,world.y);
     float streak=surfaceNoise(uv*vec2(8.2,.73),facePixel*vec2(8.2,.73));
     if(world.y>4.149&&abs(edge)<.343){
       float rim=min(.47-abs(offset),.34-abs(edge));
       float grit=surfaceNoise(q*5.,pixel.xz*5.);
       float chip=smoothstep(.55,.93,grit+.46*age-.91*rim);
       c=mix(c*(1.06-.39*age),vec3(.29,.253,.2),.9*chip);
     }else if(world.y<4.16){
       float tide=world.y-1.05-.78*age+.72*(streak-.5);
       float dry=smoothstep(-.21,.24,tide);
       c=mix(vec3(.072,.116,.104),c*(.85+.61*age)+.084*streak,dry);
       c+=vec3(.22,.194,.156)*(1.-smoothstep(.07,.32,abs(tide)))*streak;
     }
   }
 }
 // Bremerton rubbing piles. Chip the exposed rim in pile coordinates,
 // then pick up narrow vertical abrasion on the channel-facing shoes.
 if(world.x>119.&&world.x<152.&&world.z>39.&&world.z<85.&&world.y>.5&&world.y<4.57){
   vec2 q=mat2(-.5548675,.8319387,-.8319387,-.5548675)*(world.xz-vec2(145.,37.));
   float station=round(q.x*.1)*10.;
   vec2 cap=q-vec2(station,-21.91);
   if(station>=-40.&&station<=10.&&abs(cap.x)<.53&&abs(cap.y)<.74){
     if(world.y>4.297&&abs(cap.y)<.607){
       float rim=min(.525-abs(cap.x),.605-abs(cap.y));
       float grit=surfaceNoise(q*12.,pixel.xz*12.);
       float loss=surfaceNoise(q*3.1,pixel.xz*3.1);
       float age=.5+.5*sin(station*.403+1.);
       float chip=smoothstep(.44,.74,.67*loss+.33*grit+.17*age-1.65*rim);
       c*=.92+.093*age+.083*grit;
       c=mix(c,vec3(.313,.239,.157)+.13*loss,chip*.86);
     }else if(cap.y<-.58&&world.y<4.18){
       float grain=surfaceNoise(vec2(q.x*16.,world.y*1.3),facePixel*vec2(16.,1.3));
       float polish=smoothstep(.34,.76,grain)*smoothstep(.67,1.82,world.y)*
                    (1.-smoothstep(3.21,4.13,world.y+.47*(wear-.5)));
       c=mix(c,vec3(.42,.392,.341),.48*polish);
     }
   }
 }
 // Passenger float at Bremerton. Rain and salt collect below the
 // deck edge, with green growth at the alternating wet and dry line.
 // Keep diagonal fascia markings below the horizontal slab joints.
 if(world.x>115.&&world.x<179.&&world.z>25.&&world.z<93.&&world.y<2.97){
   vec2 local=mat2(-.5548675,.8319387,-.8319387,-.5548675)*(world.xz-vec2(145.,37.));
   if(abs(local.x+16.)<28.8&&abs(local.y+13.)<10.05){
     float along=local.x+local.y;
     float grain=surfaceNoise(vec2(along*25.,world.y*17.),facePixel*vec2(25.,17.));
     float streak=n(vec2(along*5.9,world.y*.82));
     float dirty=smoothstep(.53,.97,.61*streak+.39*grain);
     float joint=1.-smoothstep(.019,.078,abs(mod(along+.53,3.)-1.5));
     // The fascia cuts off direct sun, while the open perimeter
     // receives sky reflected from the channel. Fade toward inner bents.
     float perimeter=max(abs(local.x+16.)-28.5,abs(local.y+13.)-9.);
     float exposed=.43+.57*smoothstep(-5.,.12,perimeter);
     float under=1.-smoothstep(1.83,2.44,world.y);
     float tide=world.y-.27+.17*(streak-.5)+.09*(grain-.5);
     float dry=smoothstep(-.07,.17,tide);
     c*=.81+.28*grain+.14*streak-.34*dirty-.19*joint;
     float damp=1.-smoothstep(.018,.105,abs(tide));
     vec3 timber=pigment*(.76+.29*grain+.12*streak-.22*dirty-.13*joint);
     timber*=mix(vec3(.45,.63,.65),vec3(1.),dry);
     // Wet wood darkens into the water without a bright horizontal rim.
     float immersion=smoothstep(-.09,.51,world.y+.12*(grain-.5));
     timber+=vec3(.041,.071,.091)*exposed*(1.-.43*damp)*(.32+.68*immersion);
     timber*=.76+.24*immersion;
     if(world.y<.68){
       // Two moving bands break up the water glints along the posts.
       float swell=surfaceNoise(vec2(along*2.7+time*.61,time*.83),vec2(facePixel.x*2.7,1.));
       float ripple=surfaceNoise(vec2(along*5.2-time*.94,world.y*9.+time*.55),facePixel*vec2(5.2,9.));
       float glint=1.-smoothstep(.015,.136+min(.16,pixel.y),abs(world.y-.036-.16*swell));
       timber+=vec3(.067,.104,.124)*exposed*glint*smoothstep(.54,.93,ripple);
     }
     c=mix(c,timber,under);
     bounce=max(bounce,under*(.69+.23*exposed));
   }
 }
 // The open boarding float south of Pier 50 sees the sky below the
 // pier's shadow cutoff. Resolve tread joints only at close range.
 if(abs(world.x-21508.47)<18. && abs(world.z+4342.44)<4.68){
   if(world.y>=1.549&&world.y<1.715){
     float grain=surfaceNoise(world.xz*9.,pixel.xz*9.);
     float wet=smoothstep(.15,1.1,4.57-abs(world.z+4342.44)+.23*grain);
     c=pigment*(.72+.27*grain+.19*wet);
     // Match the 2.586 rad axis of the gangway. A soft falloff
     // from the last frame keeps the outer aluminum nosing exposed.
     vec2 toe=mat2(-.849588,-.527447,.527447,-.849588)*(world.xz-vec2(21499.468,-4344.320));
     float edge=abs(toe.y);
     float cover=(1.-smoothstep(-.39,1.89,toe.x))*(1.-smoothstep(2.06,2.69,edge));
     c*=mix(vec3(1.),vec3(.43,.53,.62),cover);
     // Occlude only the deck below the 2.3 m plate, never the lip.
     float lip=max(toe.x-2.30,edge-1.92);
     float contact=(1.-smoothstep(.012,.22+min(.16,pixel.x+pixel.z),lip))
                   *smoothstep(-.2,.02,toe.x)*(1.-smoothstep(1.559,1.591,world.y));
     c*=1.-.4*contact;
     bounce=max(.8,bounce);
   }else if(world.y<1.5){
     float salt=n(vec2((world.x+world.z)*3.,world.y*.73));
     c=mix(pigment*vec3(.24,.33,.29),pigment*(.64+.26*salt),
       smoothstep(.38,1.29,world.y+.19*salt));
   }
 }
 // Sun reaches the outboard faces of the timber piles. Separate
 // bleached grain, galvanized bands and the dark tidal zone.
 if(world.x>21444.4&&world.x<21445.92&&world.z> -4807.6&&world.z< -4775.&&world.y<3.82){
   float wet=smoothstep(.45,1.75,world.y+.48*wear);
   float edge=1.-smoothstep(.48,.78,world.x-21444.6);
   c*=mix(vec3(.33,.51,.45),vec3(1.),wet)*(.8+.38*wear);
   bounce=max(bounce,.64+.27*edge);
 }
 bool walkPile=world.x>21335.62&&world.x<21446.&&abs(world.z+4807.68-.011*(world.x-21391.))<.31;
 bool outer56=world.x>21308.&&world.x<21448.&&
    (abs(abs(world.z+4831.)-20.84)<.30||
     (abs(world.x-21308.4)<.35&&abs(world.z+4831.)<20.5));
 if(world.y<4.15&&(walkPile||outer56||(world.x>21241.&&world.x<21405.&&
    (abs(abs(world.z+4902.)-22.88)<.32||
     (abs(world.x-21242.)<.41&&abs(world.z+4902.)<22.5))))){
    float variation=n(vec2(floor((world.x+world.z)/3.),57.5));
    float grain=surfaceNoise(vec2(world.x*23.+world.z*9.,world.y*.86),vec2(pixel.x*23.+pixel.z*9.,pixel.y*.86));
    float dry=smoothstep(.78,1.68,world.y+.52*variation+.25*grain);
    vec3 timber=mix(vec3(.058,.087,.064),vec3(.474,.372,.274),dry);
    float band=1.-smoothstep(.069,.12,abs(world.y-2.78));
    c=mix(timber,vec3(.52,.56,.52),band)*(.68+.34*variation+.29*grain);
    bounce=max(.71+.15*variation,bounce);
 }
 // Water bounce reaches the diagonal braces before the deeper bents.
 if(world.x>21308.56&&world.x<21310.4&&abs(world.z+4831.)<20.5&&world.y<2.48){
   float light=smoothstep(.21,1.88,world.y+.23*wear);
   float stain=n(vec2(world.z*11.,world.y*.84));
   c=mix(vec3(.051,.083,.069),pigment,light)*(.54+.31*stain);
   bounce=max(.74,bounce);
 }
 // Daylight reaches the exposed perimeter of the passenger pier.
 // Avoid applying the timber undercroft shadow to its pale caps.
 if(world.y<3.15&&world.x>21471.&&world.x<21596.&&abs(world.z+4382.)<23.){
   float edge=max(abs(world.z+4382.)-19.,21476.-world.x);
   float daylightEdge=smoothstep(.0,1.54,edge);
   c=mix(c,pigment*(.49+.43*smoothstep(.22,2.14,world.y))*(.84+.29*wear),daylightEdge);
   bounce=max(bounce,.84*daylightEdge);
 }
 // The gravel strip overlays the terrain's tree shadows. Restore
 // dappled contact around the planted mounds on this higher surface.
 if(world.x>21670.&&world.x<21742.&&world.z> -4373.&&world.z< -4313.&&world.y>3.21&&world.y<3.36){
   float d=min(length(world.xz-vec2(21700.76,-4356.34)),length(world.xz-vec2(21714.52,-4349.85)));
   float scatter=surfaceNoise(world.xz*.34,pixel.xz*.34);
   float cover=1.-smoothstep(1.6,8.6,d+1.93*(scatter-.5));
   c=mix(c,vec3(.26,.297,.163),.62*smoothstep(.38,.73,scatter));
   c*=(.74+.39*wear+.19*scatter)*(1.-.62*cover);
 }
 // Pier 50. Match each sloped sheet in pier50.ts at its upper face:
 // 0.08 m center offset plus half the normal thickness / cos(pitch).
 if(world.x>21473.&&world.x<21595.&&abs(world.z+4384.)<10.&&world.y>9.3){
   vec3 section=world.x<21534.?vec3(21473.,61.,9.84):
                world.x<21542.?vec3(21534.,8.,9.21):vec3(21542.,53.,9.55);
   float edge=abs(world.z+4384.);
   float sheet=section.z+.170712+.126*(10.-edge);
   float protrusion=world.y-sheet;
   // A separate standing seam rises 9 cm above the sheet. Pick
   // up the same sky on its crown instead of leaving a dark bar.
   if(abs(protrusion)<.006||(protrusion>.006&&protrusion<.103&&edge<9.95)){
     float width=section.y/round(section.y/2.5);
     float u=(world.x-section.x)/width;
     float side=sign(world.z+4384.);
     float panel=surfaceNoise(vec2(floor(u)+.5,side*3.+.5),vec2(1.))-.5;
     float streak=surfaceNoise(world.xz*vec2(3.6,.29),pixel.xz*vec2(3.6,.29));
     float fold=(.5-abs(fract(u)-.5))*width;
     float runoff=(1.-smoothstep(.027,.17+.48*pixel.x,fold))
                  *smoothstep(1.8,9.7,edge+2.3*streak)*(.46+.65*streak);
     // Reflect the horizon and broad sky independently on either
     // slope. Rolled sheet variation stays fixed to the actual bay.
     vec3 view=normalize(eye-world);
     vec3 normal=normalize(vec3(.021*panel,1.,side*(.126+.017*(streak-.5))));
     vec3 ray=reflect(-view,normal);
     float facing=clamp(dot(view,normal),0.,1.);
     float fresnel=pow(1.-facing,3.);
     float horizon=smoothstep(-.14,.38,ray.y);
     vec3 sky=mix(vec3(.126,.175,.203),vec3(.57,.713,.803),horizon);
     float cloud=surfaceNoise(ray.xz*4.1+vec2(time*.002,0.),vec2(1.));
     sky*=.72+.42*cloud;
     float diffuse=clamp(dot(normal,sun)-sun.y,-.15,.15);
     float patina=surfaceNoise(world.xz*vec2(.089,.156),pixel.xz*vec2(.089,.156));
     if(protrusion>.006)c=vec3(.334,.376,.406);
     c*=.903+.017*panel+.036*streak+.142*patina-.039*runoff-.15*smoothstep(8.92,10.1,edge+.31*streak);
     c*=1.+1.5*diffuse;
     c+=sky*(.074+.43*fresnel)*(.848+.031*panel+.167*patina-.094*runoff);
     c+=vec3(.241,.219,.176)*pow(max(0.,dot(ray,sun)),23.)*(.53+.47*sunlight);
     // The recessed connector receives sky light even in the shadow
     // of the adjoining sheet. Use the same runoff at both returns.
     if(section.y==8.)bounce=max(bounce,.78+.12*streak-.06*runoff);
   }
 }
 // Rough cast fascia, runoff beneath the cap blocks and expansion
 // joints at the beam stations on the passenger pier.
 if(world.x>21471.&&world.x<21596.&&abs(world.z+4382.)<23.&&world.y<3.31){
   vec2 uv=vec2(world.x+world.z,world.y);
   float grit=surfaceNoise(uv*36.,facePixel*36.);
   float runoff=surfaceNoise(uv*vec2(13.,1.17),facePixel*vec2(13.,1.17))*.74+.26*grit;
   float joint=abs(mod(world.x-21473.5+5.,10.)-5.);
   float dirt=1.-smoothstep(.04,.84,joint);
   c*=.91+.23*grit-.17*dirt-.31*smoothstep(.63,.92,runoff);
   c*=.78+.22*smoothstep(.014,.082,joint);
   if(abs(world.y-3.295)<.005){
     vec2 slab=(world.xz-vec2(21473.5,-4359.5))/5.;
     vec2 seam=abs(fract(slab+.5)-.5)*5.;
     float edge=min(seam.x,seam.y);
     float tone=n(floor(slab)+.5);
     float margin=22.5-abs(world.z+4382.);
     float washed=surfaceNoise(world.xz*.48,pixel.xz*.48);
     c=pigment*(.74+.21*tone+.13*washed+.09*wear);
     c*=.81+.19*smoothstep(.01,.105,edge);
     c*=.62+.38*smoothstep(.17,1.46,margin+.37*washed);
     // Pier 50's glazed end and column line meet the apron. Leave
     // the open connector and the recessed double doors unobstructed.
     vec2 hall=world.xz-vec2(21534.,-4384.);
     vec2 walls=abs(hall)-vec2(60.,9.75);
     float jamb=abs(world.x-21519.);
     float openBay=max(1.-smoothstep(4.46,4.84,abs(world.x-21539.)),
                       (1.-smoothstep(3.08,3.36,jamb))*step(0.,hall.y));
     float sill=abs(max(walls.x,walls.y));
     float inset=1.-smoothstep(.09,.84,sill);
     float columnGap=abs(mod(hall.x+5.,10.)-5.);
     float base=1.-smoothstep(.14,.76,length(vec2(columnGap,walls.y)));
     c*=1.-max(.41*inset*(1.-openBay),.48*base);
     c*=.78+.22*smoothstep(-.65,1.06,max(walls.x,walls.y));
     // Filtered skylight beneath the 10.32 x 4.67 m blue canopy.
     // Keep the soft footprint local. The sun depth map supplies the
     // sharper cast shadow as the direction of the sun changes.
     vec2 overhang=abs(world.xz-vec2(21519.,-4373.11))-vec2(5.16,2.335);
     float porch=1.-smoothstep(-.68,.83,max(overhang.x,overhang.y));
     c*=mix(vec3(1.),vec3(.61,.685,.747),porch);
     if(world.z> -4369.){
       // The depth pass already includes the queue. Add foot contact
       // only, so long shadows are cast once by the actual figures.
       if(boat.x>20000.&&world.x>21502.&&world.x<21586.&&world.z< -4360.){
         const vec2 boots[${pier50Queue.length}]=vec2[${pier50Queue.length}](
           ${pier50Queue.map(([x,z])=>`vec2(${x},${z})`).join(",")});
         float shadow=0.;
         float blur=min(.26,.52*length(pixel.xz));
         for(int i=0;i<${pier50Queue.length};i++){
           vec2 delta=world.xz-boots[i];
           if(abs(delta.x)>4.)continue;
           float contact=1.-smoothstep(.071,.37+blur,length(delta));
           shadow=max(shadow,.46*contact);
         }
         c*=1.-shadow;
       }
       // Walking arc around the reader, toward the gangway hinge.
       vec2 gate=world.xz-vec2(21527.,-4363.5);
       float track=length(vec2(gate.x+.49*gate.y,gate.y*.29));
       c*=1.-(.09+.16*grit)*(1.-smoothstep(.37,2.21,track+.51*washed));
       if(world.z> -4363.){
         float post=abs(mod(world.x-21472.,4.)-2.);
         float mark=length(vec2(post,world.z+4359.8));
         // Offset both seat feet from the paired promenade lamp bays.
         float west=min(abs(world.x-21480.),abs(world.x-21498.));
         float east=min(abs(world.x-21539.),min(abs(world.x-21567.),abs(world.x-21587.)));
         float foot=abs(abs(min(west,east)-4.8)-1.42);
         float stain=min(mark,length(vec2(foot,world.z+4361.53)));
         float salt=1.-smoothstep(.07,.76,stain+.24*(washed-.5));
         c*=vec3(1.)-vec3(.24,.29,.32)*salt*(.74+.58*wear);
       }
     }
   }
 }
 if(kind==15.){
   // Bremerton boarding sign. Its waterside face reads toward -u.
   if(wall.x<-.8&&wall.y>.5){
     float ink=gateInk(vec2(-detail.x,detail.y),facePixel);
     c=mix(c,vec3(.99,.972,.875),ink);
     bounce=max(bounce,.86);
   }
 }else if(kind==14.){
   // The restaurant reflects low across the Sound. Behind the upper
   // glass, roller blinds share a setting within a single office.
   vec3 ray=reflect(normalize(world-eye),vec3(wall.x,0.,wall.y));
   float along=downtown?(abs(wall.x)>.5?world.z+4831.:world.x-21315.5):detail.x+facade.x*24.;
   float unit=floor(along/2.404);
   float office=n(vec2(floor(unit*.25)+.5,77.5));
   float pane=n(vec2(unit+.5,38.5));
   float blind=smoothstep(.58,.8,office)*
     smoothstep(.26,.38,detail.y/facade.y+.62*office+.11*pane);
   float horizon=smoothstep(-.053,.081,ray.y+.04*(pane-.5));
   float fresnel=pow(1.-clamp(abs(dot(wall,ray.xz)),0.,1.),3.);
   vec3 reflected=mix(vec3(.135,.206,.237),vec3(.51,.62,.68),horizon);
   float room=n(vec2((along+2.*dot(ray.xz,vec2(wall.y,-wall.x)))*.94,world.y*.73));
   vec3 behind=mix(vec3(.082,.115,.109)+.17*room,vec3(.62,.585,.49),blind);
   if(world.y<8.)behind+=vec3(.41,.247,.092)*smoothstep(.61,.81,room)*smoothstep(.37,.85,pane);
   c=mix(behind,reflected,.32+.44*fresnel+.14*pane);
   if(downtown&&world.y>11.5)c=mix(c,vec3(.56,.687,.736),.26+.21*pane);
   c*=.73+.26*smoothstep(.0,.52,.5*facade.y-detail.y);
   if(night)emission=vec3(.97,.66,.34)*(.14+.61*office+.33*pane);
   bounce=max(.86,bounce);
 }else if(kind==12.){
   // Smoked glass wraps around the corners of each suspended pod.
   float bend=tangentSign*clamp(detail.x*.51,-.53,.53);
   vec3 normal=normalize(vec3(wall.x+bend*wall.y,detail.y*.53,wall.y-bend*wall.x));
   vec3 ray=reflect(normalize(world-eye),normal);
   float sky=smoothstep(.01,.34,ray.y);
   float glare=pow(max(0.,dot(ray,sun)),18.);
   c=mix(pigment*.8,vec3(.47,.59,.66),.06+.42*sky)+.26*glare;
   if(night)emission=vec3(.23,.49,.87);
   bounce=max(.82,bounce);
 }else if(kind==9.){
   // Route diagram and two columns of printed timetable rows.
   vec2 uv=detail.xy/vec2(2.18,1.34)+.5;
   float inset=min(.5-abs(uv.x-.5),.5-abs(uv.y-.5));
   if(inset>.055&&uv.y<.68){
     if(uv.x<.46){
       float path=.23+.12*sin(uv.y*7.);
       c*=vec3(.58,.75,.81);
       if(abs(uv.x-path)<.026)c=vec3(.72,.38,.14);
     }else if(abs(fract(uv.x*4.)-.5)<.37&&fract(uv.y*14.)<.49)c*=.36;
   }
 }else if(kind==8.){
   // Continuous normals along the copper rings, independent of
   // the triangulated panel boundaries and the moving water film.
   vec2 radial=world.xz-vec2(-52.-12.*detail.x,42.+14.*detail.x);
   vec2 local=mat2(14.,-12.,12.,14.)*radial/sqrt(340.);
   vec2 normal=normalize(mat2(14.,12.,-12.,14.)*(local*vec2(2.38,1.))+.001);
   float key=max(.0,dot(normal,sun.xz)+.18);
   float row=world.y*4.73;
   float aa=fwidth(row);
   float arc=dot(normal,vec2(.64,.768));
   float patina=n(vec2(arc*5.+detail.x*13.,world.y*.34));
   vec3 copper=mix(vec3(.39,.204,.102),vec3(.63,.364,.186),.23+.61*key);
   float rib=cos(row*6.2831853)*(1.-smoothstep(.26,.84,aa));
   c=copper*(.79+.32*patina+.21*rib);
   float wet=n(vec2(arc*17.,world.y*.62+time*1.21));
   vec2 view=normalize(eye.xz-world.xz);
   float spec=pow(max(0.,dot(normal,normalize(view+sun.xz))),12.);
   c+=vec3(.27,.25,.22)*spec*(.38+.55*wet);
   c+=vec3(.15,.152,.141)*smoothstep(.61,.93,wet);
 }else if(kind==6.){
   vec3 ray=reflect(normalize(world-eye),vec3(wall.x,0.,wall.y));
   float angle=1.-abs(dot(normalize(world-eye).xz,wall));
   float glare=smoothstep(-.29,.15,ray.y+.13*wear);
   float slat=.5+.5*sin(detail.x*65.)*(1.-smoothstep(.018,.085,facePixel.x));
   vec3 sky=mix(vec3(.18,.28,.32),mist,glare);
   c=mix(c*(.95+.21*wear+.09*slat),sky,.19+.41*angle);
   float head=.5*facade.y-detail.y;
   c*=.78+.32*smoothstep(.0,.23,head);
   if(world.x<180.&&world.x>115.&&world.z>25.&&world.z<90.&&abs(facade.y-.88)<.01){
     // High windows see the gate fascia and the gap between the piles
     // above the heads of the people in the queue.
     vec2 axis=vec2(-.5548675,-.8319387);
     vec2 outer=vec2(axis.y,-axis.x);
     vec2 delta=world.xz-vec2(145.,37.);
     if(abs(dot(delta,outer)-14.57)<.03){
       float u=dot(delta,axis);
       float panel=n(vec2(floor((u+17.)/1.44)+.5,13.5));
       float slope=max(.08,dot(ray.xz,outer));
       vec2 hit=vec2(u,world.y)+vec2(dot(ray.xz,axis),ray.y)*7.34/slope;
       float cap=1.-smoothstep(.42,.81,abs(mod(hit.x+5.,10.)-5.));
       cap*=(1.-smoothstep(4.42,4.61,hit.y))*step(-41.,hit.x)*step(hit.x,11.);
       float water=smoothstep(3.04,3.48,hit.y);
       vec3 scene=mix(vec3(.21,.232,.244),vec3(.193,.377,.441)+.17*panel,water);
       scene=mix(scene,vec3(.122,.126,.131),cap*water);
       scene=mix(scene,sky,smoothstep(4.81,6.97,hit.y));
       c=mix(c*(.69+.52*panel),scene,.43+.21*angle);
     }
   }
   if(world.x>21470.&&world.x<21600.&&abs(world.z+4384.)<12.){
     float panel=n(vec2(floor(detail.x*.5)+.5,floor(world.z)+.5));
     float recess=smoothstep(.0,.52,head);
     c*=mix(.53,.87+.23*panel,recess)*(.88+.14*panel);
   }
   bounce=max(bounce,.85);
 }else if(kind==19.){
   // Cargo modules. Filter the rails and corner castings as they
   // shrink below one pixel on the far side of the waterway.
   vec2 pitch=vec2(2.44,2.6);
   vec2 uv=detail.xy+vec2(0.,facade.y*.5);
   vec2 edge=abs(fract(uv/pitch)-.5)*pitch;
   vec2 aa=max(vec2(.04),facePixel*.46);
   vec2 seam=1.-smoothstep(.09-aa,.09+aa,edge);
   vec2 fade=1.-smoothstep(.42,1.9,facePixel);
   float panel=n(floor(uv/pitch)+vec2(.5,facade.x*70.));
   c*=1.+.43*(panel-.5)*fade.x*fade.y-.33*dot(seam,fade);
   c*=.69+.36*smoothstep(0.,5.,uv.y);
 }else if(kind==21.){
   // Haze gray plating. Break long runs with panel tones and salt streaks
   // below the flight deck, filtering out seams at ferry viewing distances.
   vec2 plate=vec2(world.z/7.5,world.y/2.4);
   float wear=n(vec2(world.z*.63,world.y*.085));
   float tone=n(floor(plate));
   float fade=1.-smoothstep(.42,2.4,facePixel.x);
   float belt=smoothstep(2.,4.2,world.y)*(1.-smoothstep(12.,15.,world.y));
   c*=1.+.12*(tone-.5)+belt*(.14*fade*(wear-.5)-.055);
   bounce=max(bounce,.91);
   if(night)emission=c*vec3(.044,.055,.069)*smoothstep(8.,22.,world.y);
 }else if(kind==20.){
   if(night)emission=pigment*3.2;
 }else if(kind>.5){
 float glassTower=step(45.,facade.y)*step(.26,facade.x);
 bool ribbon=facade.x<.27&&facade.y>18.;
 bool historic=kind==7.;
 bool portBlock=kind==10.||kind==11.||kind==17.||kind==18.;
 bool masonry=portBlock||historic||kind==4.||length(world.xz-vec2(22068.,-4450.))<24.;
 if(masonry){ribbon=false;glassTower=0.;}
 if(kind==3.)glassTower=1.;
 bool curtain=glassTower>.5||ribbon;
 vec2 grid=vec2(detail.x,world.y)/vec2(curtain?1.41:2.36+facade.x*2.1,3.31+facade.x*.51);
 if(masonry&&facade.y>45.){
   grid.x=detail.x/2.68;
   // Stone and copper cladding pick up diffuse light from the sky.
   c=mix(c,vec3(dot(c,vec3(.25,.65,.1))),.42)*.78;
 }
 // Give each building a structural bay module. Align spandrel
 // heights with the floor and carry the mullions through the slab.
 float module=floor(facade.x*7.);
 if(curtain){
   grid.x=detail.x/(1.17+.28*mod(module,4.));
   grid.y=world.y/(3.32+.22*mod(module,3.));
 }
 #ifdef REGIONAL
 bool cottage=kind==1.;
 #else
 bool cottage=world.x>800.&&world.x<12500.&&kind==1.;
 #ifdef BREMERTON_RIDGES
 if(world.z>1480.&&world.x<1000.&&kind==1.)cottage=true;
 #endif
 #endif
 if(cottage){
   // Index floors down from the eaves so embedded foundations
   // do not leave half windows cut off by the roof line.
   float storeys=facade.y>12.55?2.:1.;
   grid=vec2((detail.x+facade.x*4.)/(2.4+facade.x*2.8),
     (detail.y-.5*facade.y)*storeys/max(3.1,facade.y-${6 + floorRise}));
 }
 bool hall=kind==5.;
 bool concourse=kind==2.||kind==16.||hall;
 if(concourse)grid=(detail.xy+vec2(0.,2.25))/vec2(1.4425,4.5);
 if(hall)grid.y=detail.y/facade.y+.5;
 // Brick buildings along the lower waterfront alternate paired bays,
 // broad storefronts and rows of individual punched openings.
 bool shops=downtown&&!curtain&&!concourse&&facade.y>11.&&facade.y<47.;
 if(shops){
   float pitch=2.16+.49*mod(module,4.);
   grid.x=detail.x/pitch;
   grid.y=world.y/(3.08+.18*mod(module,5.));
   if(historic){
     float below=.5*facade.y-detail.y;
     grid.y=(-.09-below)/(3.39+.22*mod(module,3.));
     grid.x=detail.x/(2.04+1.82*fract(facade.x*13.));
     c*=.56+.44*smoothstep(.0,.72,below);
   }
   if(world.y<8.1)grid=vec2(detail.x/1.52,(world.y-3.47)/4.64);
 }
 if(portBlock){
   // Four metres of the shell extend below grade. Keep the upper
   // sashes between the projecting shop canopy and the cornice.
   float floors=max(1.,floor((facade.y-8.)/3.3+.5));
   grid=vec2(detail.x,
             (detail.y-.5*facade.y)*floors/max(2.,facade.y-8.));
   c*=.53+.47*smoothstep(.25,.97,.5*facade.y-detail.y);
 }
 vec2 cell=fract(grid);
 vec2 footprint=fwidth(grid);
 vec2 aa=min(vec2(.47),.5*footprint+.01);
 // Resolve room boundaries across a pixel. Keep the middle of a
 // close pane constant and integrate neighbouring suites at distance.
 vec2 reach=clamp(.62*footprint,vec2(.001),vec2(.5));
 vec2 sampleCell=floor(grid)+.5*smoothstep(1.-reach,vec2(1.),cell)
                      -.5*(1.-smoothstep(vec2(0.),reach,cell));
 float resolved=1.-smoothstep(.24,1.15,max(footprint.x,footprint.y));
 vec2 frame=mix(vec2(.15,.18),vec2(.044,.075),glassTower);
 if(ribbon)frame=vec2(.018,.164);
 else if(facade.x>.71&&facade.y<30.)frame=vec2(.215,.105);
 if(concourse)frame=vec2(.038,.051);
 if(shops){
   float jamb=mod(module,3.)==0.?.21:.11;
   frame=world.y<8.1?vec2(.043,.117):vec2(jamb,.126+.034*mod(module,3.));
   if(module==2.||module==5.)frame.x+=.12*mod(floor(grid.x),2.);
   if(historic&&world.y>=8.1){
     float arch=pow(abs(cell.x-.5)*2.,2.);
     // Only the head of the opening curves. Preserve a level sill.
     cell.y+=.24*arch*step(.46,facade.x)*step(-1.,floor(grid.y))*smoothstep(.5,.72,cell.y);
     frame.x+=.035;
   }
   float lintel=1.-smoothstep(.034,.11,abs(cell.y-.91));
   float bay=1.-smoothstep(.036,.086,abs(fract(grid.x/(2.+mod(module,4.)))-.5));
   c*=1.-.26*bay+.21*lintel;
   if(world.y<8.1)c=mix(c,vec3(.214,.183,.141),.53);
 }
 vec2 panes=smoothstep(frame-aa,frame+aa,.5-abs(cell-.5));
 float pane=panes.x*panes.y;
 // Sample the noise texel at its centre. Filtering four adjacent
 // offices together suppresses dark rooms and fully deployed blinds.
 vec2 office=sampleCell+floor(vec2(87.,153.)*facade.x);
 float variation=n(sampleCell+facade.x*87.);
 if(portBlock||downtown){
   float suite=n(vec2((office.x-1.)/3.,office.y)+.5);
   variation=mix(variation,.57*n(office+.5)+.43*suite,.84);
 }
 if(cottage){
   vec2 margin=mix(vec2(.145,.17),vec2(.31,.24),facade.x);
   panes=smoothstep(margin-aa,margin+aa,.5-abs(cell-.5));
   pane=panes.x*panes.y*smoothstep(.19,.38,variation)*step(${6 + floorRise},detail.y+.5*facade.y);
   float eave=.5*facade.y-detail.y;
   c*=.58+.42*smoothstep(.32,1.24,eave);
   float base=detail.y+.5*facade.y;
   float joint=smoothstep(.01,.075,abs(fract(detail.x*.44)-.5));
   vec3 stem=mix(vec3(.38,.34,.29),vec3(.59,.57,.52),facade.x);
   stem*=(.72+.33*wear+.16*variation)*(.84+.16*joint);
   stem*=.66+.34*smoothstep(.0,.31,abs(base-7.19));
   // Lower basement courses receive much less light under the deck.
   stem*=.39+.53*smoothstep(3.5,7.38,base);
   c=mix(stem,c,smoothstep(7.19,7.43,base));
   c*=.77+.23*smoothstep(.0,.15,fract(detail.y*3.));
 }
 float floorLight=n(vec2(sampleCell.y,facade.x*92.));
 vec3 ray=reflect(normalize(world-eye),vec3(wall.x,0.,wall.y));
 if(downtown&&curtain){
   // Small installation differences between panels bend reflected
   // rooflines. Keep the offsets fixed to the building during an orbit.
   float tilt=n(office.yx+vec2(17.5,43.5))-.5;
   ray=normalize(ray+vec3(wall.y*tilt,variation-.5,-wall.x*tilt)*.026);
 }
 float exposure=smoothstep(-.06,.22,ray.y+.07*facade.x);
 vec2 cloudPoint=ray.xz*3./(.18+abs(ray.y))+time*.006;
 float cloud=n(cloudPoint)*.68+n(cloudPoint*3.1)*.32;
 float horizon=.043+.12*n(floor(ray.xz*23.));
 float reflectedSky=smoothstep(horizon-.015,horizon+.015,ray.y);
 float reflectedWall=0.;
 if(downtown){
   vec2 hit=sightline(exterior,ray);
   reflectedWall=hit.y;
   reflectedSky=mix(.04,smoothstep(-.04,.12,ray.y),hit.x);
 }
 vec3 skyTint=mix(vec3(.35,.492,.59),mist,cloud);
 if(dusk){skyTint=mix(vec3(.34,.276,.43),vec3(1.,.56,.321),cloud);}
 if(curtain&&ray.y>.04){
   vec4 bank=skyBank(ray);
 if(dusk){skyTint=mix(skyTint,bank.rgb+(1.-bank.a)*vec3(.56,.337,.31),.89*smoothstep(.04,.27,ray.y));}else{skyTint=mix(skyTint,bank.rgb+(1.-bank.a)*vec3(.18,.34,.53),.89*smoothstep(.04,.27,ray.y));}
 }
 vec3 glass=mix(vec3(.045,.085,.113),skyTint,(.17+.53*reflectedSky)*(.47+.53*exposure));
 glass+=vec3(.09,.084,.067)*variation+.065*floorLight;
 if(dusk){glass+=vec3(1.05,.61,.24)*smoothstep(.825,.935,variation);
 glass+=vec3(1.25,.664,.22)*pow(max(dot(ray,sun),0.),160.);}else{glass+=vec3(.56,.392,.209)*smoothstep(.89,.99,variation);}
 float blinds=smoothstep(.56,.71,variation)*smoothstep(.32,.6,cell.y);
 glass=mix(glass,vec3(.61,.57,.49),blinds*.37);
 if(shops||portBlock){
   // Project the back of the masonry opening onto the front plane.
   // The visible thickness of the jamb grows at an oblique angle.
   vec3 view=normalize(eye-world);
   float depth=(.065+.05*facade.x)/max(.28,dot(view.xz,wall));
   bool marinaBlock=kind==17.||kind==18.;
   if(marinaBlock)depth*=1.44+.35*facade.x;
   if(kind==17.)depth*=1.+.84*step(1.5,mod(floor(grid.x*.5),3.));
   vec2 shift=vec2(tangentSign*dot(view.xz,vec2(wall.y,-wall.x)),view.y)*depth;
   vec2 back=smoothstep(frame-aa,frame+aa,.5-abs(cell-.5-shift));
   float head=1.-smoothstep(.0,.21,1.-frame.y-cell.y);
   if(portBlock||(shops&&world.y>=8.1)){
     vec2 inset=cell-shift;
     float suite=n(floor(office/vec2(2.,1.))+.5);
     float blind=smoothstep(.63,.74,suite)*smoothstep(.24,.44,inset.y+.42*(variation-.5));
     // Pale roller shades sit behind the sash. A narrow transom
     // catches a different reflection above the recessed window.
     float transom=smoothstep(.63-aa.y,.69+aa.y,inset.y);
     float room=n(office.yx+vec2(28.5,72.5));
     glass*=.71+.61*room;
     glass+=skyTint*(.06+.23*room)*transom;
     glass=mix(glass,vec3(.67,.64,.57),blind*.81);
     if(historic&&world.z> -4460.&&world.z< -4000.&&world.x>21620.&&world.x<22090.){
       // The brick warehouses have deep reveals. Use the same view ray
       // as the towers, but keep paired shades tied to the sash.
       float drop=.77-.53*room;
       float shade=smoothstep(.54,.76,room)*smoothstep(drop-aa.y,drop+aa.y,inset.y);
       vec3 opposite=mix(vec3(.095,.163,.187),vec3(.56,.409,.294),reflectedWall);
       glass=mix(glass,opposite,(.08+.43*suite)*(.36+.64*variation));
       glass=mix(glass,vec3(.69,.615,.498),.79*shade);
       c*=.91+.16*suite;
     }
     if(marinaBlock){
       // The head and jambs shade the room but not the outward
       // reflection. A return facing the inlet picks up cooler
       // light than a street-facing return across a brick alley.
       float facing=smoothstep(-.34,.36,dot(ray.xz,vec2(.56,.83)));
       float high=smoothstep(-.14,.075,ray.y+.049*(suite-.5));
       vec3 bank=mix(vec3(.251,.159,.133),vec3(.182,.364,.445),facing);
       vec3 horizon=mix(bank,skyTint+.11,high);
       float spec=.29+.37*pow(1.-clamp(dot(view.xz,wall),0.,1.),2.);
       glass=mix(glass,horizon*(.66+.51*room+.31*transom),spec);
       float curtain=smoothstep(.63,.78,room)*smoothstep(.09,.27,suite-inset.x*.68);
       glass=mix(glass,vec3(.71,.687,.595),.82*curtain);
       bounce=mix(bounce,1.,.64*pane*back.x*back.y);
     }
     if(kind==17.){
       // The paired sashes share a setback. Linen shades drop to
       // different heights behind the glass, fixed to individual rooms.
       float hem=.28+.35*suite;
       float linen=smoothstep(.51,.72,room)*smoothstep(hem-aa.y,hem+aa.y,inset.y);
       float sheen=smoothstep(-.22,.09,ray.y+.15*(room-.5));
       vec3 marina=mix(vec3(.119,.221,.268),skyTint,sheen);
       glass=mix(glass,marina,.2+.27*variation);
       glass=mix(glass,vec3(.85,.776,.625),linen*.88);
       bounce=mix(bounce,1.,.44*pane);
     }
     if(portBlock)pane*=smoothstep(7.8,8.12,detail.y+.5*facade.y);
     float rail=1.-smoothstep(.01,.038+aa.y,abs(inset.y-.54));
     float bar=1.-smoothstep(.01,.033+aa.x,abs(inset.x-.5));
     float sash=max(rail,bar*step(.47,suite));
     glass=mix(glass,vec3(.105,.095,.084)+.28*floorLight,
               sash*.77*(1.-smoothstep(.07,.21,max(aa.x,aa.y))));
   }
   float revealLight=marinaBlock?.18+.36*smoothstep(-.1,.31,shift.x*(cell.x-.5)*-3.):.39;
   glass=mix(c*revealLight,glass*(.93-.41*head),back.x*back.y);
 }
 if(cottage){
   float glint=.22+.28*variation+.26*smoothstep(-.3,.21,ray.y);
   glass=mix(glass,mix(vec3(.18,.31,.36),skyTint,.44+.34*cloud),glint);
   float sash=1.-smoothstep(.01,.05+aa.x,abs(cell.x-.5));
   glass=mix(glass,pigment,.53*sash*step(.24,variation));
 }
 float mullion=smoothstep(.43-aa.x,.48+aa.x,abs(cell.x-.5));
 float band=smoothstep(.32-aa.y,.48+aa.y,abs(cell.y-.5));
 c*=1.-.24*band-.14*mullion;
 if(facade.y>32.&&!masonry){
   if(facade.x<.29)pane*=1.-.52*band;
   else if(facade.x<.58)c*=.58+.57*mullion;
   else c*=.59+.61*band;
 }
 if(curtain){
   float streak=n(vec2(floor(grid.x*.45),world.y*.026));
   float reflected=clamp(.035+reflectedSky*(.64+.38*streak),0.,1.);
   vec3 azure=mix(vec3(.12,.222,.289),vec3(.84,.867,.83),reflected);
   vec3 film=mix(vec3(.65,.82,.92),vec3(1.05,.95,.82),smoothstep(.33,.71,facade.x));
   if(facade.x<.2)film=vec3(.48,.65,.69);
   if(kind==3.)film=mix(film,normalize(pigment+.04)*1.53,.62);
   glass=mix(glass,azure,.35+.51*facade.x)*film;
   // The same glazing can reflect open water, overcast sky or the
   // shadowed face of a neighboring tower. Slab edges stay opaque.
   if(downtown){
     vec3 reflectedCity=mix(vec3(.058,.084,.096),skyTint,reflectedSky);
     // Retain reflected masonry in the shadows of nearby blocks.
     // Let a floor or a corner read through a row of tinted panes.
     reflectedCity+=reflectedWall*vec3(.29,.273,.24);
     float corner=smoothstep(.34,.78,n(ray.xz*3.+world.xz*.011+facade.x*71.));
     glass+=vec3(.077,.089,.099)*corner*(.28+.72*reflectedWall);
     float grazing=pow(1.-abs(dot(ray.xz,wall)),4.);
     float clear=.39+.48*grazing;
     glass=mix(glass,film*reflectedCity,clear);
     // Thin solar control coatings and an unlit slab behind each floor.
     float coating=n(vec2(facade.x*73.,7.));
     glass*=mix(vec3(.48,.76,.91),vec3(1.12,1.03,.98),coating);
     glass+=vec3(.123,.131,.143)*reflectedSky*sunlight;
     glass*=1.-.26*(1.-smoothstep(.06,.21,cell.y));
   }
   float bay=fract((grid.x+.1)/5.);
   if(facade.x>.6)glass*=.66+.36*smoothstep(.03,.13,bay);
   if(facade.x<.39)glass*=.61+.43*smoothstep(.1,.25,cell.y);

   float column=abs(fract((grid.x+.03)/(3.+mod(module,4.)))-.5);
   float rib=smoothstep(.425,.493,column);
   float floorBand=1.-smoothstep(.08,.24,cell.y);
   if(module==0.||module==4.)glass=mix(glass,vec3(.1,.15,.18),.51*floorBand);
   if(module==2.||module==5.)glass=mix(glass,pigment*.79,.73*rib);
   if(module==3.)glass*=.65+.35*smoothstep(.09,.17,fract(grid.y*.25));
   float grouping=floor(grid.x/(2.+mod(module,5.)));
   float tenants=n(vec2(grouping+floor(43.*facade.x),sampleCell.y)+.5);
   tenants=mix(tenants,floorLight,.28);
   float shadeBottom=.89-.78*smoothstep(.44,.84,tenants);
   float shade=smoothstep(shadeBottom-aa.y,shadeBottom+aa.y,cell.y);
   float officeLight=.66+.31*floorLight+.22*tenants;
   glass=mix(glass*officeLight,vec3(.55,.52,.46)*(.54+.47*floorLight),shade*.52);
   if(downtown){
     float transmittance=(1.-shade)*(.36+.64*variation);
     glass*=1.-.31*transmittance*(1.-.76*reflectedSky);
     float blindDrop=smoothstep(.46,.72,tenants+.17*(floorLight-.5));
     glass+=vec3(.054,.049,.04)*blindDrop*shade*(1.-.74*reflectedSky);
     c*=.82+.18*reflectedSky;
   }
   glass*=.55+.46*floorLight+.182*variation;
   if(module==1.||module==6.){
     float piers=1.-smoothstep(.061-aa.x*.22,.067+aa.x*.22,abs(fract(grid.x*.25)-.5));
     glass=mix(glass,pigment*(.74+.34*facade.z),piers);
   }
   glass+=vec3(.32,.23,.13)*smoothstep(.84,.98,variation)*smoothstep(.54,.7,floorLight);
   // Blue low-e curtain walls north of Pike. Upper floors reflect open
   // sky, while surrounding roofs occlude the lower panes.
   if(kind==3.&&world.x>21270.&&world.z< -5200.){
     float openSky=reflectedSky*smoothstep(.015,.126,ray.y);
     vec3 blue=vec3(.49,.77,1.04)+vec3(.37,.19,.01)*facade.x;
     glass*=blue*(.73+.19*openSky);
     glass+=vec3(.136,.214,.31)*openSky*(.73+.39*streak);
   }
   if(ribbon)c=mix(c,vec3(.245,.246,.229),.43);
 }else if(!cottage){
   float inset=smoothstep(.01,.11,cell.x)*smoothstep(.01,.14,1.-cell.y);
   glass*=.54+.46*inset;
   float sill=1.-smoothstep(.016,.056,abs(cell.y-frame.y));
   c+=sill*vec3(.13,.12,.097);
   if(facade.x<.46&&facade.y<45.)c*=vec3(1.05,.86,.75)*(.89+.16*n(floor(world.xy*vec2(2.,7.))));
 }
 if(hall){
   glass=hallWindow(world,wall,detail.y,facade.y,mix(vec3(.16,.27,.31),skyTint,reflectedSky),sunlight);
   // The Bremerton float looks across the guardrail toward the water.
   // Project the sightline into the front seating bays and its reflection
   // back out to the rail plane, both measured from the recessed sash.
   if(world.x<200.&&facade.y<4.2){
     vec2 along=vec2(-.5548675,-.8319387);
     vec2 outward=vec2(along.y,-along.x);
     vec2 offset=world.xz-vec2(145.,37.);
     if(abs(dot(outward,offset)-13.34)<.02){
       vec3 view=normalize(eye-world);
       float cosine=clamp(dot(view.xz,outward),.16,1.);
       vec2 slope=-vec2(dot(view.xz,along),view.y)/cosine;
       vec2 entry=vec2(dot(offset,along),world.y);
       vec2 seats=entry+.86*slope;
       float blur=clamp(facePixel.x+.4*facePixel.y,.025,.23);
       float row=1.-smoothstep(1.94,2.12,abs(mod(seats.x+17.,5.77)-2.885));
       float backs=1.-smoothstep(.23-blur,.23+blur,abs(seats.y-3.85));
       float split=smoothstep(.017,.045+blur,abs(fract(seats.x/.71)-.5));
       float bay=surfaceNoise(vec2(floor(grid.x)+.5,33.5),vec2(1.));
       // Back wall behind the seating alcove. Project a return panel
       // at the entrance and vary the light from the far windows.
       vec2 rear=entry+1.28*slope;
       float jamb=1.-smoothstep(.13,.19+blur,abs(mod(rear.x+19.885,5.77)-2.885));
       float reveal=smoothstep(-30.9,-30.3,rear.x)*(1.-smoothstep(-28.8,-28.3,rear.x));
       float baseboard=1.-smoothstep(.058,.094+blur,abs(rear.y-3.29));
       // Light enters through two openings on the far side of
       // the vestibule. Keep the wall stationary behind the sash.
       float portal=min(abs(rear.x+26.1),abs(rear.x+9.7));
       vec2 frame=abs(vec2(portal,rear.y-4.46))-vec2(1.38,1.27);
       float opening=1.-smoothstep(-blur,blur,max(frame.x,frame.y));
       float upright=1.-smoothstep(.024,.082+blur,portal);
       float chair=1.-smoothstep(.15,.24+blur,abs(mod(rear.x,.76)-.38));
       float rowShade=chair*(1.-smoothstep(3.89,4.08,rear.y));
       vec3 lining=mix(vec3(.061,.117,.152),vec3(.383,.329,.257),.33+.31*sin(rear.x*1.27));
       vec3 entrance=mix(vec3(.275,.434,.523),vec3(.96,.921,.78),smoothstep(3.23,4.72,rear.y));
       lining=mix(lining,entrance*(1.-.78*upright),opening);
       lining=mix(lining,vec3(.063,.097,.122),rowShade);
       float floorHit=1.-smoothstep(2.94,3.08,rear.y);
       lining=mix(lining,vec3(.104,.135,.152),floorHit);
       glass=mix(glass*(.73+.62*bay),lining,.72);
       glass=mix(glass,mix(vec3(.077,.14,.17),vec3(.48,.57,.59),bay),.62*reveal);
       glass*=1.-.53*max(jamb,baseboard);
       float occupied=surfaceNoise(vec2(floor(seats.x/.71)+.5,78.5),vec2(1.));
       glass=mix(glass,vec3(.43,.317,.224),row*backs*(.08+.29*split)*(.21+.76*bay)*smoothstep(.01,.33,occupied));
       vec2 outer=entry+8.37*slope;
       float dist=min(abs(outer.y-4.08),min(abs(outer.y-3.71),abs(outer.y-3.37)));
       float rail=(1.-smoothstep(.018,.061+blur,dist))*
                  step(2.5,abs(outer.x+15.5))*step(-44.,outer.x)*step(outer.x,12.);
       float water=smoothstep(2.9,3.22,outer.y);
       float glint=surfaceNoise(outer*vec2(.72,7.),facePixel*vec2(.72,7.));
       // Close queue rails are visible from above even when the sight
       // line to the outer guard ends on the apron.
       vec2 queue=entry+3.06*slope;
       float rope=(1.-smoothstep(.036,.09+blur,abs(queue.y-3.86)))*step(-16.98,queue.x)*step(queue.x,7.);
       vec3 reflected=mix(vec3(.154,.216,.246),vec3(.117,.336,.438)+.25*glint,water);
       // The queue rail is dark blue with a pale sky-facing crown.
       float crown=1.-smoothstep(.018,.07+blur,abs(queue.y-3.905));
       reflected=mix(reflected,vec3(.065,.127,.186)+vec3(.39,.45,.47)*crown,rope);
       reflected=mix(reflected,vec3(.91,.895,.84),.89*rail);
       // Reflect the nearest queue positions at their actual setbacks.
       // The seated passenger is much closer to the front panes.
       if(boat.x<1000.){
         const vec3 riders[5]=vec3[5](vec3(-25.03,.65,1.18),
           ${[4,5,7,8].map(i=>{const [u,v]=bremertonQueue[i]!;return `vec3(${u},${(-v-13.34).toFixed(3)},${(1.65*queueScale(i)).toFixed(3)})`}).join(",")});
         for(int i=0;i<5;i++){
           vec2 delta=entry+riders[i].y*slope-vec2(riders[i].x,3.+riders[i].z);
           float head=length(delta)-.118;
           float torso=length(vec2(delta.x,delta.y+clamp(-delta.y,.32,.74)))-.215;
           float silhouette=1.-smoothstep(-.06,.057+.68*blur,min(head,torso));
           vec3 jacket=i==0||i==1?vec3(.43,.176,.123):i==2?vec3(.58,.54,.41):vec3(.044,.079,.111);
           reflected=mix(reflected,head<torso?vec3(.18,.127,.086):jacket,.86*silhouette);
         }
       }
       // The two front columns of the gate and the canopy fascia
       // occlude the reflected apron from oblique angles.
       vec2 columns=entry+1.76*slope;
       float postGap=abs(abs(columns.x+15.35)-2.05);
       float post=(1.-smoothstep(.065,.11+blur,postGap))*smoothstep(2.96,3.18,columns.y)*(1.-smoothstep(6.48,6.59,columns.y));
       reflected=mix(reflected,vec3(.072,.128,.152),post*.84);
       float fresnel=.26+.23*bay+.26*pow(1.-cosine,2.)-.14*opening;
       // From above, reflect the apron between the guard and sill.
       // Keep its expansion joints and opening in the same local frame.
       float apronDepth=(entry.y-3.)/max(.08,-slope.y);
       float apronU=entry.x+slope.x*apronDepth;
       float panel=surfaceNoise(vec2(floor(apronU/5.)+.5,56.5),vec2(1.));
       float floorView=(1.-smoothstep(7.7,8.4,apronDepth))*smoothstep(.02,.18,-slope.y);
       floorView*=smoothstep(-44.5,-44.,apronU)*(1.-smoothstep(12.,12.5,apronU));
       float joint=1.-smoothstep(.03,.21+blur,abs(mod(apronU+2.5,5.)-2.5));
       vec3 floorTone=mix(vec3(.166,.191,.207),vec3(.416,.436,.427),panel)*(.76+.4*bay-.23*joint);
       reflected=mix(reflected,floorTone,.38*floorView*(1.-rope));
       glass=mix(glass,reflected,fresnel+.16*rail+.13*rope);
       // Soft reflection of the bright opening between the queue
       // canopy and the wing wall. Track the angle of the sightline
       // across the full frontage rather than restarting at every pane.
       float span=entry.x+8.37*slope.x;
       float shade=1.-smoothstep(2.32,3.03,abs(entry.x+4.68*slope.x+15.35));
       float wash=smoothstep(-.7,1.44,entry.y-4.36+.53*slope.y+.22*bay);
       float aspect=cosine*clamp(1.+slope.y*.56,.18,1.);
       float bloom=exp(-.047*pow(abs(span+25.5),2.))+.74*exp(-.086*pow(abs(span+5.9),2.));
       float sheen=(.094+.46*bloom)*(.43+.57*aspect)*(.42+.58*wash);
       glass+=mix(vec3(.319,.512,.593),vec3(.511,.493,.432),floorView*.8)*sheen*(.76+.47*bay)*(1.-.94*shade)*(1.-post);
       glass+=vec3(.046,.094,.119)*(.32+.68*bay)*(1.-smoothstep(4.4,6.,entry.y));
     }
   }
   // The overhead atlas sees a roof, but daylight also enters the
   // hall from the ends and the opposite wall.
   bounce=mix(bounce,1.,pane*.78);
   c=vec3(.41,.46,.46);
 }else if(concourse){
   // A second row of mullions and ceiling strips behind the curtain wall.
   float inner=fract(grid.x+ray.z*4.9);
   float opening=mix(.84,smoothstep(.04,.12,inner)*(1.-smoothstep(.87,.97,inner)),
                     1.-smoothstep(.09,.7,footprint.x));
   float tint=smoothstep(.32,.48,cell.y+.16*ray.y+.055*variation);
   vec3 reflection=mix(vec3(.095,.174,.191),vec3(.46,.568,.61),tint);
   glass=reflection*(.48+.33*variation+.24*opening);
   // Integrate the narrow ceiling light over the pixel's height.
   float strip=cell.y-.69+ray.y;
   float halfPixel=max(.016,.5*footprint.y);
   float light=max(0.,min(strip+halfPixel,.03)-max(strip-halfPixel,-.03))/(2.*halfPixel);
   glass+=vec3(.69,.48,.22)*opening*smoothstep(.51,.84,floorLight+variation*.3)*light;
   c=vec3(.71,.73,.694);
   if(kind==16.){
     // The tangent changes around the two curved galleries. With
     // each panel reflecting its own view, water gives way to a dark
     // shore band and then sky as the camera crosses the marina.
     float slope=ray.y+.047*(variation-.5);
     float horizon=.041+.071*cloud+.036*ray.z;
     float openSky=smoothstep(horizon-.054,horizon+.042,slope);
     float water=1.-smoothstep(-.22,-.046,slope);
     vec3 inlet=mix(vec3(.094,.164,.175),vec3(.264,.445,.505),water*(.65+.45*cloud));
     vec3 image=mix(inlet,skyTint+.084,openSky);
     float lintel=1.-smoothstep(.76,.93,cell.y);
     float angle=1.-clamp(abs(dot(ray.xz,wall)),0.,1.);
     float gallery=.22+.47*variation+.22*opening;
     glass=mix(glass*gallery,image*(.66+.58*variation),.58+.29*angle);
     float reach=smoothstep(-.49,.31,ray.x+.46*ray.z);
     glass+=vec3(.126,.204,.238)*reach*(.69+.48*cloud)*opening;
     glass*=.81+.19*lintel;
     glass+=vec3(.17,.138,.079)*smoothstep(.66,.83,variation)*opening;
     bounce=mix(bounce,1.,pane*.71);
     c=vec3(.48,.519,.525);
   }
   // The six west-facing shop bays on the plaza share the concourse
   // glazing tag. Only these panes belong to the low brick frontage.
   if(abs(world.x-21674.)<1.&&abs(world.z+4395.)<22.&&world.y<8.1&&wall.x<-.9){
     float bay=floor((world.z+4416.5)*6./43.);
     float display=fract(.381966*bay+.27);
     bool entry=mod(bay,3.)==1.;
     float halfWidth=facade.y<3.? .63:3.1483;
     // Project the recessed reveal onto the shop plane. The narrow
     // entrance leaf is farther back than the flanking display glass.
     vec3 view=normalize(eye-world);
     vec2 innerPane=detail.xy-view.zy*((entry?.69:.23)/max(.29,-view.x));
     vec2 margin=vec2(halfWidth,.5*facade.y)-abs(innerPane);
     vec2 openingMask=smoothstep(-facePixel*.5-.025,facePixel*.5+.025,margin);
     vec3 lining=mix(vec3(.15,.129,.11),vec3(.54,.435,.312),display);
     float shelf=1.-smoothstep(.16,.44+facePixel.y,abs(innerPane.y+.22));
     float reflected=.17+.49*display+.17*reflectedWall;
     glass=mix(lining*(.53+.52*variation-.27*shelf),glass,reflected);
     if(entry)glass*=vec3(.48,.59,.64);
     glass=mix(vec3(.083,.069,.059),glass,openingMask.x*openingMask.y);
     c=mix(vec3(.134,.158,.154),vec3(.486,.383,.265),display);
   }
 }
 float far=smoothstep(670.,2150.,length(world-eye));
 // Keep the sky component of reflections bright on shaded faces.
 float glare=curtain?reflectedSky:0.;
 glass*=1.+.62*glare*(1.-bounce);
 if(!concourse){
   vec3 average=curtain?mix(vec3(.16,.21,.26),skyTint*.76,reflectedSky):vec3(.25,.29,.31);
   glass=mix(glass,average,.41*(1.-resolved));
   pane=mix((1.-2.*frame.x)*(1.-2.*frame.y),pane,resolved);
 }
 if(night){
   // Neighbouring offices share light. Average subpixel windows.
   float lit=smoothstep(.485,.655,.63*variation+.37*floorLight);
   float roomLight=mix(.29,lit,resolved)*pane;
   emission=mix(vec3(1.,.66,.32),vec3(.76,.86,1.),smoothstep(.54,.95,facade.z))*roomLight*(.69+.68*floorLight);
 }
 c=mix(c,glass,mix(pane,curtain?.82:.37,far*.78));
 if(world.y>18.&&length(world.xz-vec2(22153.,-4736.))<47.)c*=vec3(.48,.56,.6);
 c*=.7+.3*smoothstep(2.,32.,world.y);
 c+=vec3(.214,.151,.081)*facade.z*sunlight*(1.-(downtown?.68:.0)*pane);
 c*=.73+.41*facade.z+.17*glare;
 }
 // Bremerton. Resolve the narrow gate roof on the bench backs,
 // glazing and apron together, after the window material pass.
 if(world.x>115.&&world.x<175.&&world.z>25.&&world.z<91.&&world.y>=2.97&&world.y<6.5){
   mat2 axes=mat2(-.5548675,.8319387,-.8319387,-.5548675);
   vec2 q=axes*(world.xz-vec2(145.,37.));
   if(q.x> -44.5&&q.x<12.5&&q.y>=-22.1&&q.y< -13.27){
     vec2 base=q+vec2(15.35,17.895);
     vec2 halfRoof=vec2(2.325,3.355);
     float rim=length(max(abs(base)-halfRoof,0.));
     float shelter=1.-smoothstep(.04,3.23,rim);
     float distanceToHall=abs(q.y+13.34);
     float eave=exp(-distanceToHall*.72)*smoothstep(-31.,-30.,q.x)*(1.-smoothstep(-2.,-1.,q.x));
     vec2 light=axes*sun.xz;
     float pitch=.32/6.71;
     float travel=(6.69+base.y*pitch-world.y)/max(.14,sun.y-pitch*light.y);
     vec2 hit=abs(base+light*travel)-halfRoof;
     float directShade=(1.-smoothstep(-.14,.28,max(hit.x,hit.y)))*smoothstep(.04,.24,sun.y);
     // The glass reflects the open slip even under the canopy.
     // Let the apron return soft light onto low posts and jambs.
     float glazing=kind==5.?1.:0.;
     float indirect=1.-.29*shelter-.21*eave;
     bounce*=mix(indirect,.89,glazing)*(1.-.32*directShade*sunlight*(1.-glazing));
     float fill=shelter*(1.-smoothstep(3.18,5.42,world.y));
     c+=vec3(.077,.093,.098)*fill*(.29+.71*smoothstep(3.05,3.23,world.y));
     float exposure=smoothstep(17.2,22.,-q.y)*(1.-smoothstep(3.86,4.34,world.y));
     c+=vec3(.031,.073,.099)*exposure*(1.-.48*shelter);
   }
 }
 // Indirect light on the float comes through the two open ends
 // and the exposed side of the forecourt. The low pitched roof cuts
 // off sky in the covered aisle and the shelter shades its doorstep.
 if(world.x>112.&&world.x<186.&&world.z>21.&&world.z<93.&&world.y>=2.98&&world.y<6.35){
   vec2 q=mat2(-.5548675,.8319387,-.8319387,-.5548675)*(world.xz-vec2(145.,37.));
   if(q.x>=-46.&&q.x<=12.5&&q.y>=-22.&&q.y<4.){
     float height=world.y-3.;
     float aisle=1.-smoothstep(1.56,5.34,abs(q.y));
     float gap=length(max(abs(q+vec2(17.,10.))-vec2(15.13,4.56),0.));
     float contact=exp(-7.4*gap)*(1.-smoothstep(.12,1.74,height));
     float under=1.-smoothstep(.1,4.16,gap);
     float opening=smoothstep(1.7,7.,abs(q.y))*smoothstep(.44,6.7,gap);
     float sky=1.-.34*aisle-.105*under-.17*contact+.17*opening;
     float apronLight=smoothstep(2.3,4.22,abs(q.x+15.35))*
       smoothstep(-30.,-28.7,q.x)*(1.-smoothstep(-2.6,-1.5,q.x))*
       smoothstep(-16.28,-14.57,q.y)*(1.-smoothstep(-13.35,-13.21,q.y));
     c+=vec3(.128,.119,.107)*apronLight*smoothstep(.02,.32,height)*(1.-smoothstep(1.24,2.45,height));
     if(pavement==5&&abs(q.y+13.85)<.73&&q.x> -28.&&q.x< -6.&&q.y< -13.34&&height<.08){
       float center=mod(q.x+17.,5.77)-2.885;
       float toe=min(abs(center),abs(abs(center)-1.62));
       float shoe=length(max(abs(vec2(toe,q.y+13.85))-vec2(.06,.28),0.));
       sky*=1.-.53*exp(-6.9*shoe)*step(2.7,abs(q.x+14.115));
     }
     float glaze=kind==5.||kind==6.?.28:1.;
     float ends=smoothstep(-46.,-40.,q.x)*(1.-smoothstep(8.,12.5,q.x));
     float mask=ends*smoothstep(-22.,-21.3,q.y)*(1.-smoothstep(3.4,4.,q.y))*(1.-smoothstep(4.65,6.35,world.y));
     bounce*=mix(1.,sky,glaze*mask);
     c+=vec3(.016,.044,.069)*opening*smoothstep(2.98,3.27,world.y)*mask;
   }
 }
 // Pier 50 plaza. Resolve low seating islands below the roof
 // atlas resolution and the return into the recessed shop doorway.
 if(pavement==4&&abs(world.y-3.735)<.28&&abs(world.x-21655.)<22.&&abs(world.z+4384.)<19.){
   float row=clamp(round((world.z+4393.)/12.),0.,2.);
   vec2 island=abs(world.xz-vec2(21645.,-4393.+row*12.))-vec2(5.,1.65);
   float rim=length(max(island,0.));
   float recess=1.-smoothstep(2.7,3.3,abs(world.z+4384.25));
   float sill=(1.-smoothstep(-.3,2.5,21674.5-world.x))*(1.-smoothstep(-4373.4,-4372.8,world.z));
   c*=1.-.46*exp(-rim*2.4)-.16*exp(-rim*.67)-sill*(.39+.28*recess);
 }
 // A distant tower may reflect off a wave near the ferry. Its
 // contrast depends on the distance from that wave to the tower,
 // independently of the local hull. Premultiply before mipmapping.
 float distanceToEye=length(world-eye);
 float coverage=1.;
 if(eye.y<0.){
   float path=distanceToEye*max(0.,world.y)/max(.01,world.y-eye.y);
   // Low facades and piles retain more contrast than distant towers.
   coverage=exp(-.00142*path*mix(.27,1.,smoothstep(12.,50.,world.y)));
 }
 #ifdef BREMERTON_RIDGES
 // Open water fills the north-facing Bay Street facades. Fade into
 // the wooded slope so inland roofs retain their canopy shadows.
 if(world.z>1490.&&world.z<2900.&&world.x> -1650.&&world.x<980.){
   float fill=(1.-smoothstep(9.,53.,world.y))*smoothstep(-.06,.19,sun.y);
   bounce=mix(bounce,max(.97,bounce),fill);
   c=mix(c,pigment,.31*fill);
 }
 #endif
 vec3 litSurface=daylight(c*bounce,world,pavement==1||pavement==5);
 if(pavement==5&&world.x>21470.&&world.z> -4369.){
   // Diffuse light from the Sound fills the exposed apron. Filter
   // the projected silhouettes across a shoulder-width footprint.
   vec3 delta=vec3(.122,0.,.069);
   vec3 across=vec3(-delta.z,0.,delta.x);
   vec3 soft=daylight(c*bounce,world+delta,true)+daylight(c*bounce,world-delta,true)
            +daylight(c*bounce,world+across,true)+daylight(c*bounce,world-across,true);
   float lane=1.-smoothstep(1.42,2.34,abs(world.z+4365.6));
   lane*=1.-smoothstep(11.8,13.4,abs(world.x-21512.));
   vec3 filled=mix(.25*soft,c*bounce,.23*lane);
   litSurface=mix(litSurface,filled,.82*smoothstep(-4369.,-4368.,world.z));
 }
 color=vec4(fog(litSurface,distanceToEye)*coverage+emission*coverage*exp(-distanceToEye*.00039),coverage);
}`;
export function city(
  gl: WebGL2RenderingContext,
  device: Gpu,
  blocks: [number, number, number, number, number, number, number][],
  sections: Sections = {},
  plantings: number[] = [],
  harborScene?: typeof import("./eagleHarbor").eagleHarbor,
  ports?: (district: ReturnType<typeof boxes>) => void,
  western?: (district: ReturnType<typeof boxes>) => void,
  passenger=false,
  orchard=false,
) {
  const island = !!harborScene;
  const walls: number[] = [];
  const faces = device.program(sectionVertex, fragment);
  const roof = device.program(sectionVertex, depthOnly);
  const use = device.program(vertex, fragment);
  const depth = device.program(vertex, depthOnly);
  const district = boxes(),
    { add, anchored, data } = district,
    rand = random(417);
  if (ports) ports(district);
  else buildCentralSound();

  function buildCentralSound() {
  if(orchard)portOrchard(district);
  for (const [id, [x, z, w, d, h, pier, angle]] of blocks.entries()) {
    if (pier && x < 300 && z < 120 && x > 0) {
      harbor(add, x, z, w, d, angle,passenger);
      continue;
    }
    if(orchard && z>1490 && z<2900 && x> -1650 && x<980){
      // Replace marina roof footprints and the civic complex as units.
      if(x> -1400 && x< -780 && z>1900 &&
        (z<2060 || (x=== -1370 && z===2211) || (pier && z<2360)))continue;
      if(x=== -1038 && z===2311)continue;
      if(!pier && w && d){
        orchardBlock(district,x,z,w,d,angle);
        continue;
      }
    }
    // The long Navy piers and their berths share a sea-level datum.
    if (pier && x < 0 && navyPiers.some(([cx,start,end]) => x===cx && Math.abs(z-(start+end)/2)<2)) continue;
    if (!w || !d || w > 380 || d > 380) continue;
    if (
      pier &&
      ((x === 21399 && z === -4528) || (x === 21434 && z === -4528))
    ) {
      // Keep both faces of the divider clear of the larger Bainbridge hull.
      centerDolphin(anchored(20700, -4500), x, island ? -4526 : z, w, island && x === 21399 ? 10 : d, angle);
      continue;
    }
    if (pier && x === 21332 && z === -4979) {
      pier58(district, walls, plantings);
      continue;
    }
    if (pier && x === 21536 && z === -4367) {
      const path = anchored(20700, -4500);
      boardingFloat(path, x, z, angle);
      continue;
    }
    // This small mapped rectangle lies entirely inside Pier 48.
    if (pier && x === 21630 && z === -4298) continue;
    if (pier && x === 21606 && z === -4239) {
      pier48(district, angle);
      continue;
    }
    if (pier && pier56Walk(district, x, z, w, d, angle)) continue;
    if (pier) {
      const add = x===21492 && z===-4633 ? anchored(20700,-4500) : district.add;
      if (w * d > 410) add(x, 3.08, z, w, 0.55, d, 0x575d5b, angle);
      add(x, 2, z, w, 1.6, d, 0x918b7f, angle);
      for (const i of [-1, 1])
        for (const j of [-1, 1]) {
          const a = i * w * 0.44,
            b = j * d * 0.44;
          add(
            x + a * Math.cos(angle) - b * Math.sin(angle),
            0.8,
            z + b * Math.cos(angle) + a * Math.sin(angle),
            1.6,
            5,
            1.6,
            0x393635,
          );
        }
      continue;
    }
    if (x > 21480 && x < 21565 && z > -4585 && z < -4400) continue;
    // The replacement Alaskan Way corridor includes both exit aprons.
    if ((x === 21606 && z === -4534) || (x === 21616 && z === -4391)) continue;
    if (x === 20746 && z === -6505) continue;
    if (x === 21692 && z === -4900) {
      seneca(district);
      continue;
    }
    if (x === 243 && z === -308) continue;
    if (x === 24 && z === -146) {
      conference(district);
      continue;
    }
    if (x === -202 && z === -23) {
      yardSheds(district);
      continue;
    }
    if (
      (x === 21335 && z === -4899) ||
      (x === 21841 && z === -5222) ||
      (x === 21378 && z === -4831) ||
      (x === 21449 && z === -4758) ||
      (x === 21475 && z === -4685) ||
      (x === 21218 && z === -5049)
    )
      continue;
    if (x < 500 && z > -1500 && z < 1200) {
      if (w < d) portBlock(district, x, z, d, w, h, angle + Math.PI / 2);
      else portBlock(district, x, z, w, d, h, angle);
      continue;
    }
    const home = x > 800 && x < 12500;
    const height = home
      ? floorRise + Math.min(8.9, h || 3.3 + rand() * 4.72)
      : h || 6 + rand() * Math.min(27, w * 0.55);
    const palette = home
      ? [0xfaf7e8, 0xbebcb8, 0xa5795b, 0x879d9d, 0xe7e8db]
      : [0xa4afb3, 0x8f9598, 0xc2b29c, 0x8a7470, 0xb7b9b3];
    const shade = palette[Math.floor(rand() * palette.length)]!;
    // Replace mapped boxes after sampling the palette so other blocks retain their finishes.
    if (
      // Mapped outlines of the moving ballpark roof.
      (x === 22134 && z === -3265) ||
      (x === 22133 && z === -3263) ||
      (x === 21281 && z === -5212) ||
      (x === 21200 && z === -5090) ||
      (x === 21232 && z === -5127)
    )
      continue;
    if (x === 21417 && z === -5006) {
      // The coarse rectangular parcel extends over the bridge. Set
      // the Union face back 8 m, keeping the opposite wall fixed.
      const east = x - 4 * Math.cos(angle),
        south = z - 4 * Math.sin(angle);
      const block = anchored(x, z);
      block(
        east,
        height * 0.5 - 3,
        south,
        w - 8,
        height + 6,
        d,
        shade,
        angle,
        1,
      );
      block(east, height + 0.6, south, w - 7, 1.2, d + 1, 0x686f72, angle);
      continue;
    }
    if (x === 22069 && z === -4443) {
      add(x, 34, z, w, 78, d, 0xddd4bf, angle, 1);
      add(x, 73, z, w + 1, 1.4, d + 1, 0xf1e9dc, angle);
      continue;
    }
    if (x > 21500 && x < 21700 && westernAvenue(district, x, z, angle))
      continue;
    if (x === 21868 && z === -5697) {
      seventh(anchored(x, z), x, z, w, d, height, angle);
      continue;
    }
    if (sections[id]) {
      extrude(walls, x, z, sections[id], shade);
      towerTrim(anchored(x, z), x, z, sections[id]);
      continue;
    }
    if (
      x > 20600 &&
      x < 21320 &&
      z < -5080 &&
      z > -5800 &&
      h > 12 &&
      h <= 45 &&
      w > 60
    ) {
      terraces(district, x, z, w, d, h, angle);
      continue;
    }
    if (island && home && z < -4500 && w * d > 580) {
      const pad = anchored(x, z);
      const rise = h || 7 + rand() * 6;
      pad(x, rise / 2 - 4, z, w, rise + 8, d, shade, angle, 10);
      pad(x, rise + 0.23, z, w + 0.52, 0.46, d + 0.52, 0x555c5d, angle);
      pad(x, rise + 0.88, z, 4, 1.04, 3, 0x9a9d96, angle);
      continue;
    }
    if (home) {
      shoreHome(anchored(x, z), x, z, w, d, height, shade, angle, !h);
      continue;
    }
    const mechanical =
      x > 21600 &&
      x < 22100 &&
      z < -4000 &&
      z > -5050 &&
      Math.min(w, d) > 15 &&
      height > 10 &&
      height < 46;
    if (mechanical)
      serviceRoof(anchored(x, z), x, z, w, d, height + 1.2, angle);
    if (x > 21760 && x < 22055 && z > -4420 && z < -4000 && height < 40) {
      // Pioneer Square masonry warehouses. Cap the brick face with a
      // projecting cornice and recessed parapet on the same foundation.
      const brick = [0x9d6854, 0xc7af8f, 0x774538, 0x946054, 0xb1825f][
        palette.indexOf(shade)
      ]!;
      add(x, height * 0.5 - 3, z, w, height + 6, d, brick, angle, 7);
      const ledge = 0.6 + 0.47 * Math.sin(x + z);
      const trim = ledge < 0.53 ? 0x494a45 : 0xb7a589;
      add(x, height + 0.2, z, w + ledge, 0.45, d + ledge, trim, angle);
      if (ledge > 0.73)
        add(x, height - 0.19, z, w + 0.38, 0.37, d + 0.38, 0x856555, angle);
      add(x, height + 0.77, z, w, 0.72, d, brick, angle);
      add(x, height + 1.15, z, w + 0.14, 0.13, d + 0.14, 0x6b6760, angle);
      if (!mechanical && w > 13 && d > 13)
        add(x, height + 1.81, z, w * 0.23, 1.26, d * 0.21, 0x645c52, angle);
      continue;
    }
    add(x, height * 0.5 - 3, z, w, height + 6, d, shade, angle, 1);
    add(x, height + 0.6, z, w + 1, 1.2, d + 1, 0x686f72, angle);
    if (w > 8 && d > 8) {
      if (!mechanical)
        add(x, height + 1.38, z, w * 0.46, 1.4, d * 0.4, 0x777871, angle);
      const parapet = anchored(x, z);
      for (const sign of [-1, 1]) {
        parapet(
          x - Math.sin(angle) * d * 0.47 * sign,
          height + 1.27,
          z + Math.cos(angle) * d * 0.47 * sign,
          w,
          0.76,
          0.4,
          shade,
          angle,
        );
      }
    }
    if (height > 48) {
      // Share the foundation with the core, even for fins crossing a slope.
      const tower = anchored(x, z);
      const style = Math.abs(x * 23 + z * 13) % 5;
      if (style === 0 || style === 3) {
        for (const side of [-1, 1]) {
          const shift = side * w * 0.37;
          tower(
            x + Math.cos(angle) * shift,
            height * 0.46 - 1,
            z + Math.sin(angle) * shift,
            w * 0.21,
            height * 0.92 + 2,
            d + 2.6,
            style === 0 ? 0xc9c3ad : 0x456475,
            angle,
            1,
          );
        }
      } else if (style === 1) {
        tower(
          x,
          height * 0.19 - 2,
          z,
          w + 0.9,
          height * 0.38 + 4,
          d + 1.3,
          0x997f6b,
          angle,
          1,
        );
      }
      const interval = [28, 11, 7, 36, 18][style]!;

      for (let j = 1; j * interval < height; j++)
        tower(x, j * interval, z, w + 0.7, 0.52, d + 0.7, 0x586168, angle);
      for (let j = -1; j <= 1; j++)
        tower(
          x + Math.cos(angle) * w * 0.18 * j,
          height + 5.89,
          z + Math.sin(angle) * w * 0.18 * j,
          Math.min(w * 0.14, 4),
          3,
          Math.min(d * 0.4, 6),
          0xa4a5a1,
          angle,
        );
      if (height > 110) add(x, height + 10, z, 0.7, 18, 0.7, 0x818887);
    }
    if (height > 40) add(x, height + 2, z, w * 0.45, 6, d * 0.62, shade, angle);
  }
  marinaRows(district);
  bremerton(district);
  marinaWalk(district, plantings);
  fountainPark(district, walls, plantings);
  departure(district);
  seattle(district);
  aquarium(district, plantings);
  overlook(district, plantings);
  unionStreet(district, plantings);
  uphillBlocks(district, plantings);
  // Street trees on the east sidewalk. Leave the bridge and marked
  // crossings clear, and vary the crown sizes along each block.
  for (const z of [
    -4580, -4569, -4558, -4548, -4533, -4521, -4512, -4479, -4458, -4445, -4434,
    -4420, -4409,
  ]) {
    const x = 21619.6 + 0.52 * Math.sin(z);
    district.anchored(20700, -4500)(x, 3.53, z, 3.4, 0.32, 4.82, 0x554d40);
    plantings.push(x, z, 3.69, 7.29 + 2.28 * Math.sin(z * 0.83));
  }
  // Subpixel trunks vanish under alpha-tested canopy mipmaps. Keep the
  // connection to each elevated planter in the opaque geometry pass.
  const trunk = district.anchored(20700, -4500);
  for (let i = 0; i < plantings.length; i += 4) {
    const height = plantings[i + 3]! * 0.59;
    const base = plantings[i + 2]!;
    const stem = base < 0 ? district.add : trunk;
    stem(
      plantings[i]!,
      Math.max(0, base) + height / 2,
      plantings[i + 1]!,
      0.34,
      height,
      0.34,
      0x514239,
    );
  }
  western?.(district);
  harborScene?.(district, plantings);
  edgewater(district, walls);
  alaskanWay(district);
  landmarks(add);
  serviceFloat(district.anchored(20700, -4500));
  // Shared offshore datum keeps both transfer spans and exits level.
  terminals(anchored(340, 270), island);
  walkOnBridges(anchored(340,270));
  promenade(anchored(340, 270));
  }
  const draw = uploadDistricts(gl, device, data);
  const drawSections = upload(gl, device, walls, "triangles");
  skyline(gl, device, (western) => {
    for (const [program, render] of [
      [depth, draw],
      [roof, drawSections],
    ] as const) {
      const u = program();
      gl.uniform1i(u.coast ?? null, 1);
      gl.uniform1i(u.westernMap ?? null, western ? 1 : 0);
      gl.uniform1i(u.overhead ?? null, 1);
      render();
      gl.uniform1i(u.overhead ?? null, 0);
    }
  });
  return (apply: Apply, view: Frustum, boat?: { x: number; z: number }) => {
    const shadow = Boolean(boat);
    gl.uniform1i(apply(shadow ? depth : use).roofDepth ?? null, 8);
    draw(view, boat);
    if (walls.length) {
      gl.uniform1i(apply(shadow ? roof : faces).roofDepth ?? null, 8);
      drawSections();
    }
  };
}
