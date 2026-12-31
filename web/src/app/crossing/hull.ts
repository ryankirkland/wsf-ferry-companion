import { queueMotion } from "./kingstonQueue";
import { indexMesh } from "./indexed";
import { attention, idleMotion, maxPeople } from "./idle";
import { galleryCut } from "./gallery";
import { parking } from "./pier48";
import { richPassage } from "./richPassage";
import { bakeSkylight, skyAccess } from "./skylight";
import { watch, watchMovement } from "./watch";
import { harborCruiser, tourFloat } from "./pier55";
import { museumShip } from "./museum";
import { fastVisitors, pierVisitors } from "./riders";
import { glazing } from "./glazing";
import { holdingLanes, queue } from "./vehicle";
import { common } from "./ocean";
import type { Gpu } from "./gpu";
import type { Apply } from "./forest";
import { buildFerry } from "./kitsap";
import { profileFor } from "./passengerProfile";
import { finish } from "./catamaranFinish";
import type { Model } from "./passengerRoutes";
import { surface, shipyard } from "./shipyard";

const vertex =
  common +
  `
${watch}
${attention}
${watchMovement}
${idleMotion}
${queueMotion}
layout(location=0) in vec3 position;
layout(location=1) in vec3 normal;
layout(location=2) in vec3 paint;
layout(location=3) in float kind;
uniform float heave,carStation,bridgeLift;
uniform vec4 boarding;
uniform vec2 hullOffset;
uniform vec4 bays[30];
uniform vec3 factory;
uniform highp int parked;
out vec3 world,localPoint,pigment,direction;
flat out int material;
void main(){
 material=int(kind);
 // Preserve rest coordinates so cloth grain follows the moving limbs.
 localPoint=position;
 vec3 p=position;
 vec3 norm=normal;
 if(material>=${surface.person}){
   settle(p,norm,material-${surface.person},fract(kind),parked==3);
   #ifdef NORTH_SOUND
   if(parked==3&&position.z< -25755.){
     vec3 base=people[material-${surface.person}].xyz;
     vec2 q=kingLocal(base.xz)+vec2(20.,11.4);
     float travel=queueTravel();
     vec2 shift=queueShift(q.x,travel);
     vec2 local=transpose(kingBasis)*(p.xz-base.xz);
     float height=p.y-base.y;
     if(abs(q.x-20.69)<.03){
       float stride=6.2831853*shift.y/1.32;
       float leg=sign(local.x);
       float weight=1.-smoothstep(.1,.89,height);
       float sway=sin(stride)*leg;
       float walking=smoothstep(0.,.39,-shift.y);
       float swing=.19*sway*walking;
       shift.y+=swing*(weight-.64*smoothstep(.22,.31,abs(local.x)));
       p.y+=.312*max(0.,8.74-q.y-shift.y-local.y*weight);
       p.y+=walking*(.085*weight*max(0.,leg*cos(stride))+.025*sway*sway*(1.-weight));
     }else if(q.x<19.){
       float phase=shift.x/.71;
       float leg=sign(local.y);
       float stepLift=sin(phase*3.14159);
       shift.x+=.16*leg*stepLift*(1.-smoothstep(.11,.86,height));
       p.y+=.061*stepLift*max(0.,leg*cos(phase*3.14159))*(1.-smoothstep(.1,.87,height));
     }else if(q.x>21.){
       mat2 turn=watchRotation(-.56*smoothstep(.09,.42,travel)*smoothstep(.61,1.55,height));
       p.xz=base.xz+turn*(p.xz-base.xz);
       norm.xz=turn*norm.xz;
     }
     p.xz+=kingBasis*shift;
   }
   #endif
   material=${surface.person};
 }
 if(parked==0&&(material==${surface.freeArm}||(material>=${surface.watch}&&material<=${surface.radio}&&material!=${surface.fixture}))){
   float foot=material==${surface.leftLeg}?0.:material==${surface.rightLeg}?1.:.5;
   moveWatch(p,norm,material,foot);
 }
 if(material==${surface.commuter}){
   // A small turn toward the dock, with both hands fixed to the rail.
   float neck=smoothstep(10.72,10.81,p.y);
   vec2 glance=glanceAt(time,2.89);
   float down=lookDown(time,1.08);
   float turn=neck*(.15+glance.x+.034*sin(1.26*time));
   hinge(p,norm,vec2(36.77,10.711),-.43*neck*down);
   // Settle onto one leg. The forward wrist stays fixed while the
   // shoulder drops, then follows the glance toward the dock.
   // Only the forearms reach the rail. Use the undeformed position
   // so the cap and face stay rigid even in a deep downward glance.
   float wrist=(1.-smoothstep(10.39,10.58,position.y))*smoothstep(36.83,37.026,position.z);
   float free=1.-wrist;
   float lean=free*smoothstep(9.4,10.05,p.y);
   float weight=.041*loadShift(time,1.72)-.009+.028*glance.y;
   float roll=-free*(.095+.12*glance.y)*smoothstep(10.31,10.6,position.y);
   mat2 look=mat2(cos(turn),sin(turn),-sin(turn),cos(turn));
   vec2 pivot=vec2(10.05,36.776);
   p.xz=pivot+look*(p.xz-pivot);
   norm.xz=look*norm.xz;
   mat2 tilt=watchRotation(roll);
   p.xy=vec2(10.05,10.62)+tilt*(p.xy-vec2(10.05,10.62));
   norm.xy=tilt*norm.xy;
   p.x+=lean*weight;
   float brace=lean*smoothstep(10.04,10.6,p.y);
   p.y-=brace*(.027*down+.009*abs(glance.y));
   p.z+=brace*.073*down;
   p.z+=lean*(.009*sin(time*1.36)+.031*glance.y)*smoothstep(10.16,10.72,p.y);
 }
 if(material==${surface.flag}){
  float u=-p.z-25.21;
  localPoint.y-=bridgeLift;
  p.x+=u*.14*sin(u*5.-time*3.+p.y*.53);
  p.y-=u*(.17+.053*cos(u*4.-time*2.7));
 }
 // Reposition passengers and crew by their feet without stretching their pose.
 if(parked==0){
   vec2 axis=hullScale.xy;
   #ifdef PASSENGER
   axis=vec2(1.);
   #endif
   if(material==${surface.person})p.xz+=people[int(kind)-${surface.person}].xz*(axis-1.);
   else if(material==${surface.commuter})p.xz+=vec2(10.05,37.026)*(axis-1.);
   else if(material==${surface.freeArm}||(material>=${surface.watch}&&material<=${surface.radio}&&material!=${surface.fixture}))
     p.xz+=watchPost(sign(position.z))*(axis-1.);
   else {p.xz*=axis;norm.xz/=axis;}
 }
 mat2 basis=mat2(-boat.w,boat.z,boat.z,boat.w);
 if(material==${surface.boardingGate}){
   material=${surface.enamel};
   if(boarding.z>.001&&distance(boat.xy+basis*p.xz,boarding.xy)<4.){
     p.z-=sign(p.z)*3.84*hullScale.y*smoothstep(.74,1.,boarding.z);
     p.x-=sign(p.x)*.128*smoothstep(.65,.74,boarding.z);
   }
 }
 world=vec3(boat.x,p.y+heave,boat.y);
 world.xz+=basis*p.xz;
 direction=norm;
 direction.xz=basis*norm.xz;
 pigment=paint;
 if(parked==4){
   vec4 slot=bays[gl_InstanceID];
   mat2 yaw=mat2(slot.z,slot.w,-slot.w,slot.z);
   world.xz=slot.xy+yaw*vec2(p.x,p.z-carStation);
   world.y=p.y+.44;
   if(material!=${surface.cabGlass}&&distance(paint,factory)<.001){
     float finish=fract(slot.x*.713+slot.y*.263);
     if(finish<.21)pigment=vec3(.11,.145,.171);
     else if(finish<.38)pigment=vec3(.52,.56,.55);
     else if(finish<.49)pigment=vec3(.235,.285,.21);
   }
   direction.xz=yaw*normal.xz;
   localPoint.z=-36.;
 }else if(parked==3){
  world=p;
  direction=norm;
  localPoint=vec3(16.,position.y,37.);
 }else if(parked==2){
  mat2 quay=mat2(cos(.8),sin(.8),-sin(.8),cos(.8));
  float lane=float(gl_InstanceID);
  world.xz=vec2(-49.,-26.)+quay*vec2(-4.+p.z-lane*.83,-20.-lane*3.68+p.x);
  world.y=p.y-.02;
  direction.xz=quay*normal.zx;
  localPoint.z=-36.;
 }else if(parked==1){
  const vec2 lanes[${holdingLanes.length}]=vec2[](
    ${holdingLanes.map(([x, z]) => `vec2(${x.toFixed(2)},${z.toFixed(2)})`).join(",")}
  );
  vec2 lane=lanes[gl_InstanceID];
  // Clip only in the gaps halfway between 6.25 m vehicle stations.
  float count=6.-mod(floor(lane.x),4.);
  if(p.z < -4.-6.25*(count-.5)){gl_Position=vec4(2.,2.,2.,1.);return;}
  world=vec3(lane.x-p.z,p.y+.56,lane.y+p.x);
  if(material==${surface.clearcoat}){
    float finish=fract(dot(paint,vec3(2.14,4.37,1.12))+lane.y*.054);
    if(finish<.19)pigment=vec3(.105,.146,.18);
    else if(finish<.4)pigment=vec3(.81,.817,.78);
    else if(finish<.56)pigment=vec3(.283,.327,.336);
    else if(finish<.67)pigment=vec3(.235,.285,.21);
  }
  direction=vec3(-normal.z,normal.y,normal.x);
  localPoint.z=-36.;
 }
 // Keep millimetres on the rail even 21 km from the route origin.
 if(parked==0&&!lightCamera){
   vec2 offset=hullOffset+basis*p.xz;
   gl_Position=projectRelative(vec3(offset.x,world.y-eye.y,offset.y));
 }else gl_Position=project(world);
}`;

const shell = `
in vec3 localPoint;
flat in int material;
${galleryCut}
uniform float launch,scaleZ;
bool opening(){
 float station=abs(localPoint.z);
 float y=localPoint.y;
 if(material!=${surface.shell})return false;
 if(launch>0.&&localPoint.x*localPoint.z>0.&&abs(station-launch)<2.79/scaleZ&&abs(y-4.08)<1.095)return true;
 if(!galleryBay(station,y))return false;
 return reveal(station,y)<0.;
}
`;
const fragment =
  common +
  shell +
  `
in vec3 pigment,world,direction;
uniform sampler2D lettering;
uniform float bridgeLift,panePitch,stackCenter;
uniform highp int parked;
${skyAccess}
${glazing}
${watch}
out vec4 color;
float ferryMark(vec2 uv,float row){
 // Fade the unused atlas margin before coarse mip levels can
 // sample the adjacent row. Use continuous UVs for derivatives.
 vec2 pos=vec2(.5+uv.x,(9.5+row-uv.y)/12.);
 float ink=1.-texture(lettering,pos).r;
 return ink*(1.-smoothstep(.36,.49,max(abs(uv.x),abs(uv.y))));
}
// Reflected view from a parked vehicle to the nearest shell.
// Project onto the actual aperture, allowing webs and the mezzanine
// to interrupt the sky reflected in adjacent car windows.
float bayReflection(vec3 p,vec3 ray){
 float outward=dot(ray.xz,vec2(-boat.w,boat.z))*sign(p.x);
 if(outward<=.02)return 0.;
 float reach=(11.815-abs(p.x))/outward;
 float y=p.y+ray.y*reach;
 float z=abs(p.z+dot(ray.xz,boat.zw)*reach);
 if(!galleryBay(z,y)||(y-5.37)*(p.y-5.37)<0.)return 0.;
 float rim=reveal(z,y);
 return (1.-smoothstep(-.13,.12,rim))*smoothstep(.02,.29,outward);
}
void main(){
 if(world.y<-.2||opening())discard;
 vec3 p=localPoint;
 float z=abs(p.z),x=abs(p.x),y=p.y;
 vec3 view=normalize(eye-world);
 vec3 normal=normalize(direction);
 float ambient=parked==0?skyAccess(p,normal):1.;
 float facing=max(0.,dot(normal,sun));
 vec3 c=pigment;
 ${finish}
 if(material==${surface.mesh}){
   // Integrate both wire families across the projected pixel.
   // At a distance each contributes its average coverage.
   vec2 uv=p.xy*12.;
   vec2 pixel=max(fwidth(uv),vec2(.0001));
   vec2 lo=uv-.5*pixel-.453, hi=uv+.5*pixel-.453;
   vec2 spans=.094*(floor(hi)-floor(lo))+min(fract(hi),.094)-min(fract(lo),.094);
   vec2 coverage=clamp(spans/pixel,0.,1.);
   float alpha=1.-(1.-coverage.x)*(1.-coverage.y);
   color=vec4(fog(c*(.65+.51*abs(dot(normal,sun))),length(world-eye)),alpha);
   return;
 }
 if(material==${surface.fixture}){
   color=vec4(fog(c,length(world-eye)),1.);
   return;
 }
 if(material==${surface.tinted}){
   vec3 reflection=reflect(-view,normal);
   float sky=smoothstep(-.12,.39,reflection.y);
   float angle=1.-abs(dot(view,normal));
   vec3 skyColor=mix(vec3(.12,.17,.185),vec3(.54,.65,.72),sky);
   c=mix(c,skyColor,.13+.57*pow(angle,3.));
   c+=vec3(.07,.09,.09)*n(vec2(world.x+world.z,world.y)*vec2(1.37,.32));
   if(parked==0&&y>9.){
     // Resolve seals and the seats behind the second row of salon windows.
     float along=dot(view.xz,boat.zw);
     float room=n(vec2(floor(p.z*1.2)+.5,5.5));
     float behind=n(vec2(p.z*2.1-along*3.2,p.y*2.74-view.y*2.));
     c+=vec3(.085,.096,.12)*(room+behind-.74);
     c+=vec3(.28,.31,.36)*sky*pow(angle,2.);
     if(night)c+=vec3(1.,.73,.37)*(.37+.5*behind+.47*room);
   }
 }else if(material==${surface.port}){
    float u=.5+(z-44.5)*sign(p.x*p.z)/4.6;
    float v=(2.71-y)/.65;
    float ink=texture(lettering,vec2(u,(v+2.)/4.)).r;
    c=mix(vec3(.94,.928,.87),c,ink);
 }else if(material==${surface.apron}){
   float track=abs(mod(x+1.32,2.64)-1.32);
   float tire=(1.-smoothstep(.027,.321,abs(track-.78+.084*n(p.xz*.63))))*(.31+.56*n(p.xz*.69));
   float scuff=texture(noiseMap,p.xz*vec2(.139,.013)).r;
   float grain=texture(noiseMap,p.xz*.424).r;
   c*=.88+.24*(grain-.5)+.21*(scuff-.5)-tire*(.22-.12*scuff);
   c*=.79+.21*smoothstep(.0,.031,abs(fract(z*.43)-.5));
   c*=.57+.43*smoothstep(.1,.56,abs(z-48.91));
   c*=.54+.46*smoothstep(.31,1.23,length(vec2(x-7.48,z-46.35)));
   c*=.49+.51*smoothstep(.18,.56,length(vec2(x-6.86,z-48.91)));
   if(z>44.&&x<7.){
     float e=sign(p.z);
     vec2 delta=(p.xz-watchPost(e))*hullScale;
     for(int foot=0;foot<2;foot++){
       // Resolve contact in the rolled boot frame.
       int j=(e<0.?1:6)+2*foot;
       vec4 ankle=joints[j];
       float pitch=ankle.w;
       float edge=pitch<0.?.186:-.084;
       vec2 facing=watchRotation(joints[j+1].w)*watchFacing(e);
       vec2 relative=(delta-ankle.xz)/watchScale(e);
       vec2 sole=vec2(dot(relative,vec2(facing.y,-facing.x)),dot(relative,facing));
       float contact=mix(.051,edge,smoothstep(0.,.34,abs(pitch)));
       sole.y-=contact*cos(pitch)+.091*sin(pitch);
       float heel=length(sole*vec2(1.,.5));
       float lift=clamp((ankle.y/watchScale(e)-.091*cos(pitch)+edge*sin(pitch))/.061,0.,1.);
       c*=1.-(.87-.68*lift)*(1.-smoothstep(.047,.117,heel));
       c*=.81+.19*smoothstep(.0,.57,length(sole));
     }
   }
   float coneZ=46.18+.34*sign(p.x);
   for(int i=0;i<2;i++){
     vec2 offset=vec2(x-6.22-.51*float(i)-sign(p.x*p.z)*.11,z-coneZ-.25*float(i));
     c*=.53+.47*smoothstep(.12,.36,max(abs(offset.x),abs(offset.y)));
   }
 }else if(material==${surface.roof}){
   float trays=abs(x-4.65);
   float seam=min(abs(fract(x*.5)-.5),abs(fract(z*.25)-.5));
   c*=.84+.16*smoothstep(.001,.016,seam);
   c*=.44+.56*smoothstep(.02,.84,trays);
   c*=.54+.46*smoothstep(0.,1.62,max(x-5.,z-4.7));
   c*=.55+.45*smoothstep(.04,.93,max(abs(x-5.9)-1.62,abs(z-20.)-3.06));
   if(z>6.2&&z<18.1)c*=.43+.57*smoothstep(.28,1.12,abs(x-8.7));
   c*=.91+.14*n(p.xz*1.16);
 }else if(material==${surface.name}||material==${surface.operator}){
   bool side=material==${surface.operator};
   float u=side?(p.z*sign(p.x)/16.):(-p.x*sign(p.z)/2.74);
   float v=side?(y-8.37)/.78:(y-bridgeLift-14.31)/.47;
   float ink=texture(lettering,vec2(.5+u,((side?1.5:.5)-v)/4.)).r;
   if(!side){
     float grain=n(vec2(p.x*2.2,y*71.));
     c*=.89+.22*grain;
   }
   c=mix(side?vec3(.012,.125,.099):vec3(.98,.852,.594),c,ink);
 }else if(material==${surface.funnel}){
   vec2 panel=vec2(p.z+p.x*.39,y);
   float streak=n(panel*vec2(5.8,.45));
   float soot=exp(-abs(y-15.91)*1.94)*(.32+.68*streak);
   float joint=abs(fract(panel.x*.62)-.5);
   c*=.94+.076*streak-.23*soot-.09*exp(-joint*78.);
   c*=.71+.29*smoothstep(.015,.31,y-13.21);
   if(x>3.9){
   vec2 q=vec2(p.z*hullScale.y,y-stackCenter);
   if(length(q)<1.03){
    c=vec3(.008,.29,.169);
    if(abs(q.x)<.79&&abs(q.y-.13*sin(q.x*4.))<.092)c=vec3(.93);
   }
   }
 }else if(material==${surface.flag}){
   vec2 uv=vec2((-p.z-25.21)/2.608,(21.14-y)/1.33);
   c=uv.x<.43&&uv.y<.54?vec3(.067,.13,.23):mix(vec3(.66,.072,.08),vec3(.96),mod(floor(uv.y*13.),2.));
 }else if(material==${surface.deck}){
   float grain=texture(noiseMap,p.xz*1.23).r;
   float grit=texture(noiseMap,p.xz*.122).r;
   float edgeZ=z-3.32*smoothstep(2.4,9.2,x);
   float post=length(vec2(mod(x+.865,1.73)-.865,edgeZ-33.76));
   float joint=abs(fract((x+.865)/1.73)-.5)*1.73;
   float groove=1.-smoothstep(.003,.012,min(joint,abs(edgeZ-33.49)));
   c*=.94+.235*(grain-.5)+.091*(grit-.5)-.32*groove;
   float abrasion=n(p.xz*3.)*.54+n(p.xz*11.)*.28+.18*grain;
   c*=.78+.34*smoothstep(.29,.68,abrasion);
   c+=vec3(.13,.113,.084)*smoothstep(.56,.77,abrasion)*smoothstep(32.8,33.72,edgeZ);
   // Foot traffic burnishes the grit in irregular patches near the
   // toe rail. Moisture lingers in the rougher edge along the curb.
   float flake=.46*n(p.xz*4.3)+.34*n(p.xz*19.2)+.2*grit;
   float worn=smoothstep(.47,.56,flake+.21*(abrasion-.5));
   float path=1.-smoothstep(.28,.93,abs(edgeZ-33.13));
   c=mix(c,vec3(.63,.607,.54)*(.72+.4*grain),worn*path*.64);
   c*=1.-.24*smoothstep(33.33,33.74,edgeZ+.17*(grit-.5));
   c*=.48+.52*smoothstep(.088,.215,post);
   c*=.58+.42*smoothstep(.03,.32,33.92-edgeZ);

   // Resolve centimetre-scale railing shadows analytically. The general
   // shadow texture has 12.5 cm texels, wider than the tubes.
   float forwardSun=dot(sun.xz,boat.zw)*sign(p.z);
   float travel=(33.76-edgeZ)/max(.01,forwardSun);
   float rayY=travel*sun.y;
   float rayX=p.x+travel*dot(sun.xz,vec2(-boat.w,boat.z));
   float rod=abs(mod(rayX+.865,1.73)-.865);
   if(rayY>.14)rod=min(rod,abs(mod(rayY-.125,.26)-.13));
   float occlusion=1.-smoothstep(.016,.046+travel*.004,rod);
   if(forwardSun>0.&&travel>0.&&rayY<1.08&&abs(rayX)<10.6)c*=1.-.34*occlusion;

   c=mix(c,vec3(.77,.618,.28),.72*(1.-smoothstep(.022,.026,abs(edgeZ-33.38))));
   vec2 shoe=abs(vec2(x-4.2,z-33.48))-vec2(.23,.185);
   c*=.29+.71*smoothstep(-.004,.074,max(shoe.x,shoe.y));
 }else if(material==${surface.glass}||material==${surface.windshield}||material==${surface.cabGlass}){
   if(material==${surface.glass}&&y>9.){
     vec3 interior=cabin(p-vec3(0.,y>14.?bridgeLift:0.,0.),view,normal);
     vec3 lit=fog(interior*(.58+.42*ambient),length(world-eye));
     if(night||dusk)lit+=vec3(1.,.794,.498)*(night?1.:.25)*(.14+1.18*interior.g)*ambient;
     color=vec4(lit,1.);
     return;
   }
   vec3 reflected=reflect(-view,normal);
   float r=reflected.y;
   float horizon=.044+.083*n(reflected.xz*9.)+.011*n(reflected.xz*170.);
   float sky=smoothstep(horizon-.014,horizon+.014,r);
   float clouds=n(reflected.xz*3./(.19+abs(r))+time*.006);
   vec3 coastColor=mix(vec3(.23,.34,.39),vec3(.065,.119,.119),smoothstep(-.08,.01,r));
   vec3 environment=mix(coastColor,mix(vec3(.41,.57,.69),mist,clouds),sky);
   float fresnel=.13+.74*pow(1.-abs(dot(view,normal)),4.);
   vec3 room=vec3(.019,.048,.057);
   if(material==${surface.windshield}||material==${surface.cabGlass}){
     float rim=smoothstep(.17,.93,abs(normal.y));
     vec3 cloudsColor=mix(vec3(.194,.281,.344),mist,clouds);
     environment=mix(environment,cloudsColor,.19+.36*rim);
     if(parked==0){
       // Reflected rays from the outer car lanes can meet the underside
       // of the passenger gallery before reaching open sky.
       float across=dot(reflected.xz,vec2(-boat.w,boat.z));
       float along=dot(reflected.xz,boat.zw);
       float ceiling=(7.34-p.y)/max(.001,r);
       vec2 hit=p.xz+vec2(across,along)*ceiling;
       float header=34.+3.32*smoothstep(2.4,9.2,abs(hit.x));
       float covered=(1.-smoothstep(header-.38,header+.38,abs(hit.y)))*
         (1.-smoothstep(9.6,10.3,abs(hit.x)))*smoothstep(.02,.12,r);
       float strip=(1.-smoothstep(.08,.24,abs(mod(hit.x,4.58)-2.29)))*
         (1.-smoothstep(1.08,1.32,abs(abs(hit.y)-32.)));
       environment=mix(environment,vec3(.134,.16,.165)+vec3(.86,.79,.61)*strip,covered);
     }
     float band=smoothstep(.045,.115,abs(reflected.y-.21));
     float tint=pigment.g;
     float horizonBand=smoothstep(.06,.35,reflected.y-.094*clouds);
     environment*= (.52+.48*band)*(.56+.57*horizonBand);
     environment+=vec3(.11,.126,.141)*smoothstep(.48,.69,clouds)*rim;
     environment*=.67+tint;
     float defrost=abs(fract(y*15.)-.5);
     environment*=1.-.19*(1.-smoothstep(.007,.043,defrost))*(1.-smoothstep(9.,22.,length(eye-world)));
     float pillar=1.-smoothstep(.024,.071,abs(fract((p.x+p.z)*.86+view.x*.23)-.5));
     room=(.23* pigment+vec3(.045,.061,.067)*rim)*(1.-.68*pillar);
     if(material==${surface.cabGlass}){
       float across=dot(view.xz,vec2(-boat.w,boat.z));
       if(parked==1)across=view.z;
       if(parked==4)across=0.;
       if(parked==2)across=dot(view.xz,vec2(-.71736,.69671));
       vec2 uv=pigment.rb;
       // Offset the seat backs more than the rear-view mirror.
       float seat=abs(uv.x-.34*across);
       float head=1.-smoothstep(.1,.164,length(vec2(seat-.402,uv.y-.59)));
       float back=(1.-smoothstep(.18,.24,abs(seat-.4)))*(1.-smoothstep(.37,.48,uv.y));
       float mirror=(1.-smoothstep(.105,.122,abs(uv.x-.07*across)))*(1.-smoothstep(.045,.068,abs(uv.y-.816)));
       float opening=smoothstep(.21,.52,uv.y)*(1.-smoothstep(.72,.99,uv.y));
       room=mix(vec3(.042,.053,.061),vec3(.29,.359,.39),opening*(.48+1.02*tint));
       room*=1.-.81*max(head,back);
       room*=1.-.88*mirror;
       environment*=.76+.46*smoothstep(.29,.86,uv.y);
     }
     fresnel=.174+.72*pow(1.-abs(dot(view,normal)),3.);
   }
   c=mix(room,environment,sqrt(fresnel))*(.54+.46*ambient);
   if(parked==0&&material==${surface.windshield}&&x>8.4&&x<10.8&&z<29.5&&y<7.35){
      float through=bayReflection(p,reflected);
      vec3 outside=mix(vec3(.23,.31,.33),vec3(.64,.73,.78),smoothstep(-.24,.18,r));
      c=mix(c*.61,outside,through*(.31+.45*fresnel));
   }
   c+=vec3(.89,.68,.44)*pow(max(0.,dot(sun,reflected)),85.);
   vec3 pane=fog(c,length(world-eye));
   if(night&&material==${surface.glass}&&y>3.)pane+=vec3(.74,.59,.37)*(.35+.44*ambient);
   color=vec4(pane,1.);return;
 }
 float ao=.83+.17*smoothstep(0.,5.,y);
 // The mezzanine shadow ends inside the curved header, not on its face.
 float underDeck=34.+3.32*smoothstep(2.4,9.2,x)-z;
 float shelter=smoothstep(.09,3.6,underDeck)*(1.-smoothstep(9.98,10.72,x))*
               (1.-smoothstep(7.37,7.89,y));
 ao*=1.-shelter*(.26+.25*smoothstep(3.,9.,underDeck));
 if(y>9.16&&y<12.)ao*=.86+.14*smoothstep(0.,1.,12.-y);
 if(y<2.)ao*=.71+.29*smoothstep(-.1,.9,y);
 if(y<2.98&&y>2.81){
   float lanes=abs(fract((x-3.43)/2.13+.5)-.5);
   float outer=p.x*p.z>0.?6.25:8.38;
   float occupied=1.-smoothstep(outer,outer+.39,x);
   ao*=1.-.72*occupied*(1.-smoothstep(.18,.63,lanes))*smoothstep(2.,3.,x)*(1.-smoothstep(37.,39.,z));
   vec2 inner=abs(vec2(x-1.14,z-36.42-.18*sign(p.x*p.z)));
   float centerGap=length(max(vec2(0.),inner-vec2(.61,1.7)));
   ao*=.21+.79*smoothstep(.06,.68,centerGap);
   // Soft chassis contact follows the three tapering apron lanes.
   float lane=clamp(floor(x/2.41),0.,2.);
   float flank=sign(p.x);
   float row=42.31-.21*lane+.24*flank+.25*sin(lane*2.+sign(p.x*p.z));
   vec2 local=abs(vec2(x-1.2-2.41*lane,z-row));
   float chassis=length(max(vec2(0.),local-vec2(.61,1.68)));
   if(lane<2.||p.x*p.z<0.)ao*=.21+.79*smoothstep(.06,.69,chassis);
 }
 bool clothing=material==${surface.person}||(parked==0&&material>=${surface.watch}&&material!=${surface.fixture}&&material!=${surface.tinted}&&material!=${surface.cabGlass});
 if(clothing){
   if(material==${surface.commuter}&&p.y>10.83){
     vec2 brim=p.xz-vec2(10.05,36.77);
     float knit=atan(brim.y,brim.x)*56.;
     c*=1.+.13*cos(knit)*(1.-smoothstep(1.,3.,fwidth(knit)));
   }
   if(material==${surface.commuter}&&p.y>10.&&p.y<10.76&&pigment.r>pigment.b*1.42&&pigment.g<pigment.b){
     // Quilted shell with compressed seams, tighter at the elbow.
     vec2 cloth=vec2(p.x-10.05,p.z-36.686);
     float crease=n(cloth*9.+p.y*3.);
     float elbow=smoothstep(10.246,10.315,p.y)*smoothstep(.183,.265,abs(cloth.x))*(1.-smoothstep(10.36,10.58,p.y));
     float height=mix(p.y-10.,.352+cloth.y-.09+.41*(p.y-10.35),elbow);
     float rib=height*10.7+(.43+.44*elbow)*crease+.4*cloth.x-.61*cloth.y;
     float join=abs(fract(rib+.5)-.5);
     float soft=min(.24,fwidth(rib));
     c*=.67+.33*smoothstep(.012,.082+soft,join)+.09*sin(rib*6.283);
     normal=normalize(normal+vec3(0.,.25*sin(rib*6.283),0.));
   }
   vec3 clothPoint=parked==3?world:p;
   float fabric=texture(noiseMap,vec2(clothPoint.x+clothPoint.z,clothPoint.y)*(97./256.)).r;
   float fold=texture(noiseMap,vec2((clothPoint.x-clothPoint.z)*11.,clothPoint.y*39.)/256.).r;
   c*=.8+.19*fabric+.22*fold;
   c+=vec3(.024,.036,.049)*(.5+.5*normal.y);
 }
 if(material==${surface.enamel}){
    float scuff=n(p.xy*42.)*.55+n(p.xy*9.)*.45;
    c*=.94+.116*scuff;
    c*=.85+.21*normal.y;
 }
if(z>48.62&&z<49.2&&y>2.94){
   vec2 uv=vec2(p.x+p.z,y);
   float chip=texture(noiseMap,uv*.21).r;
   float salt=texture(noiseMap,uv*.034).r;
   float hinge=min(abs(x-6.8),x);
   float dirt=exp(-hinge*3.2)+exp(-max(0.,y-3.07)*9.);
   c=mix(c,vec3(.255,.201,.146),smoothstep(.73,.96,chip*.6+salt*.4+dirt*.1)*.87);
   c*=.85+.19*salt-.151*dirt;
 }
 float wear=n(vec2(p.z+p.x,y)*vec2(3.,.35));
 if(material==${surface.shell}){
   float railLine=smoothstep(.025,.085,abs(y-5.34));
   c*=.76+.24*railLine;
   // Plate-to-plate gloss variation and narrow oxidized runs. Integrate
   // welds across the pixel so they do not sparkle on distant sailings.
   float station=(p.z+.3)/4.36;
   float seam=abs(fract(station)-.5)*4.36;
   float pixel=max(.005,fwidth(p.z));
   float jointMask=1.-smoothstep(.02,.046+pixel,seam);
   float panel=n(vec2(floor(station+.5),sign(p.x)*1.83));
   c*=.955+.09*panel-.18*jointMask*(.044/(.044+pixel));
   float trail=exp(-seam*6.4)*smoothstep(.41,.78,wear);
   c-=vec3(.043,.106,.153)*trail*exp(-abs(y-4.06)*.61);
   if(galleryBay(z,y)){
      float frame=reveal(z,y);
      c*=.61+.39*smoothstep(.0,.058,frame);
      c+=.056*(1.-smoothstep(.0,.026,abs(frame-.064)));
      float sill=abs(y-5.37);
      float drip=pow(n(vec2(p.z*6.71,y*.39)),3.);
      c-=vec3(.067,.086,.115)*drip*exp(-frame*2.8)*smoothstep(1.76,2.05,sill);
   }
   c*=.966+.018*smoothstep(.13,.92,wear);
   float stain=pow(n(vec2(p.z*9.,y*.36)),4.)*smoothstep(3.,7.,y);
   c-=vec3(.03,.044,.06)*stain;
   ao*=.77+.23*smoothstep(.1,.88,8.-y);
 }
 if(y>12.45&&y<12.55&&material==${surface.roof}){
   ao*=.47+.53*smoothstep(.39,.98,length(vec2(x,z-24.)));
   ao*=.56+.44*smoothstep(.0,.52,max(x-4.03,26.51-z));
 }
 if(z>23.&&y>9.2&&y<14.09){
   float shade=(1.-smoothstep(3.97,5.63,x))*smoothstep(24.6,26.61,z);
   ao*=1.-.45*shade*smoothstep(9.2,12.,y)*(1.-smoothstep(12.19,12.65,y));
   ao*=1.-.19*shade*smoothstep(13.43,14.09,y);
 }
 if(z>28.&&x<10.5&&y>2.92&&y<3.68)ao*=.6+.4*smoothstep(2.92,3.54,y);
 // Sky visibility drops quickly inside the vehicle deck, especially
 // beneath the overhang and at the sides behind the sponsons.
 if(parked==0&&y>2.89&&y<8.7&&x<9.74){
    float entry=smoothstep(29.,38.2,z);
    float occlusion=.59+.22*smoothstep(6.,9.74,x);
    ao*=mix(1.-occlusion,1.,entry);
    // Cool indirect light enters the open vehicle deck from both ends.
    c+=vec3(.078,.101,.12)*(1.-entry)*smoothstep(14.,29.,z)*smoothstep(3.,4.2,y);
 }
 // Painted deckhead above each recessed launch. Lap seams and
 // washers use the plate frame rather than screen coordinates.
 if(parked==0&&abs(y-11.82)<.002&&normal.y<-.99&&z>27.55&&x>=4.){
    vec2 panel=abs(fract((p.xz-vec2(.5,.11))/vec2(.91,1.14)+.5)-.5);
    float seam=min(panel.x,panel.y);
    float bolt=length(vec2(panel.x-.026,fract(p.z*4.+.5)-.5)*vec2(.91,.25));
    c*=.67+.33*smoothstep(.001,.005,seam);
    c+=.118*exp(-abs(seam-.008)*421.);
    c*=.61+.39*smoothstep(.01,.017,bolt);
    c+=.21*(1.-smoothstep(.006,.009,bolt));
    c*=.9+.17*n(p.xz*125.);
 }
 c*=ao*(.994+.006*wear);
 if(y>2.92&&y<4.96&&z>32.&&z<40.&&x<10.35){
   c+=vec3(.08,.103,.107)*max(0.,normal.y)*smoothstep(3.32,4.23,y);
   c*=.48+.52*smoothstep(3.,3.65,y);
 }
 // Glossy wet boot topping, plating waviness and reflected sky on
 // vertical painted steel. Keep hatch lettering and fittings legible.
 if(y<2.75){
    float wet=1.-smoothstep(.1,.96,y-.27*n(p.xz*.98));
    float scuff=texture(noiseMap,vec2(p.x+p.z,y)*vec2(.051,.014)).r;
    c*=.78+.24*scuff+.072*n(p.xz*3.7+y*.39);
    float stainLine=1.-smoothstep(.05,.34,abs(y-.36-.27*scuff));
    c=mix(c,vec3(.188,.194,.124),stainLine*.38*(.51+scuff));
    c+=wet*vec3(.036,.063,.073)*(.25+scuff);
    c+=vec3(.074,.055,.033)*smoothstep(.78,.95,scuff);
 }
 if(material==${surface.shell}||(material==${surface.steel}&&pigment.r>.88&&y>3.&&abs(normal.y)<.26)){
    float stain=n(vec2((p.z+p.x)*2.04,y*.31));
    float ripple=n(vec2((p.z+p.x)*.65,y*1.2));
    float runoff=smoothstep(.35,.87,n(vec2((p.z+p.x)*6.,y*.19)));
    float salt=exp(-abs(y-2.89)*.87);
    c*=.917+.052*stain+.05*ripple;
    c-=vec3(.068,.102,.123)*runoff*(salt+.36*exp(-abs(y-7.8)));
    // Concentrate oxidized runs under scuppers and the rub rail,
    // with finer chalk trails at the vertical plate joints.
    float scupper=min(min(abs(z-31.2),abs(z-34.6)),min(abs(z-37.2),abs(z-39.63)));
    float bleed=exp(-scupper*6.9)*smoothstep(2.73,2.87,y)*(1.-smoothstep(3.08,3.3,y));
    float joint=abs(fract(z/2.18+.5)-.5);
    float streak=exp(-joint*22.)*smoothstep(.31,.81,stain);
    c-=vec3(.172,.334,.425)*bleed*(.61+.86*ripple);
    c-=vec3(.042,.064,.093)*streak*(.25+.75*runoff);
    c*=1.-.09*exp(-pow(abs(y-3.18)/.52,2.))*stain;
    float ridge=abs(fract(y/1.73)-.5);
    c*=.956+.044*smoothstep(.0,.022,ridge);
    normal=normalize(normal+vec3(.039*(stain-.5),.055*(ripple-.5),.029*(wear-.5)));
    facing=max(0.,dot(normal,sun));
    c+=vec3(.082,.119,.143)*pow(1.-min(1.,abs(dot(normal,view))),3.);
 }
 float lit=sunshine(world);
 c*=vec3(.631,.696,.748)*(.57+.43*ambient)*(.93+.15*normal.y)+vec3(.512,.443,.33)*facing*lit;
 // Daylight reaches the outer car lanes through adjacent openings.
 // Sum both sides of each web so the reflected light falls away
 // smoothly beside the solid panel on the mezzanine.
 if(parked==0&&x>7.8&&x<11.1&&y>2.92&&y<7.3&&z<31.){
   float start=floor(p.z/ports.z)*ports.z;
   float center=bayCenter(y);
   float halfHeight=bayHalfHeight(y)+.213;
   float irradiance=0.;
   for(int i=-1;i<=2;i++){
     float station=start+float(i)*ports.z;
     if(!galleryBay(abs(station),center))continue;
     vec3 gap=vec3(11.815-x,center-y,station-p.z);
     vec2 planar=vec2(-boat.w,boat.z)*sign(p.x)*gap.x+boat.zw*gap.z;
     float light=max(0.,dot(normal,normalize(vec3(planar.x,gap.y,planar.y))));
     float solid=gap.x/pow(1.+dot(gap,gap),1.5);
     irradiance+=solid*(.31+1.16*light)*(1.-smoothstep(2.18,4.36,abs(gap.z)));
   }
   float daylight=irradiance*smoothstep(-.16,.55,y-center+halfHeight);
   c+=vec3(.83,.94,1.)*(pigment+.035)*daylight;
   if(material==${surface.clearcoat}){
     float opening=bayReflection(p,reflect(-view,normal));
     c+=vec3(.071,.094,.103)*opening;
   }
 }
 // Four finite ceiling strips illuminate the entry. The closest
 // strip is reflected in the same place on windshields above.
 if(parked==0&&z>24.&&z<39.&&x<10.&&y>2.9&&y<7.35){
   vec3 delta=vec3((x<4.58?2.29:6.87)-x,7.34-y,clamp(z,30.88,33.12)-z);
   vec3 taskLamp=vec3(-max(0.,x-.61),6.704-y,28.24-z);
   float lighting=clamp(.79-abs(z-28.27),0.,.79);
   lighting*=1.-smoothstep(1.88,2.47,x);
   if(lighting>0.){
     float reach=dot(taskLamp,taskLamp);
     c+=lighting*(.038+.64*pigment)*vec3(1.,.94,.82)/(.93+.76*reach);
   }
   float d2=dot(delta,delta);
   vec2 horizontal=vec2(-boat.w,boat.z)*sign(p.x)*delta.x+boat.zw*sign(p.z)*delta.z;
   vec3 toward=vec3(horizontal.x,delta.y,horizontal.y)*inversesqrt(max(.001,d2));
   float pool=(.26+.74*max(0.,dot(normal,toward)))/(1.+.21*d2);
   pool*=smoothstep(24.,28.,z)*(1.-smoothstep(35.,39.,z))*(1.-smoothstep(8.,10.,x));
   c+=vec3(1.,.929,.796)*(.065+.47*pigment)*pool;
 }
 float halfAngle=max(0.,dot(normal,normalize(sun+view)));
 if(material==${surface.clearcoat}||material==${surface.enamel}){
   vec3 ray=reflect(-view,normal);
   float rim=pow(1.-clamp(dot(view,normal),0.,1.),4.);
   float sky=smoothstep(.03,.19,ray.y);
   float gloss=material==${surface.clearcoat}?.19:.104;
   if(material==${surface.clearcoat}){
     // Reflect the dark band below the sky in curved side panels.
     float belt=1.-smoothstep(.035,.19,abs(ray.y+.07));
     c*=1.-.39*belt;
     gloss*=.42+.78*smoothstep(-.06,.59,ray.y);
     c+=vec3(.18,.207,.214)*exp(-abs(ray.y-.27)*41.);
   }
   vec4 bank=skyBank(ray);
   vec3 reflectedCloud=bank.rgb+(1.-bank.a)*vec3(.34,.527,.693);
   // A car inside the gallery sees the sky only through a cutout.
   float exposure=1.;
   if(material==${surface.clearcoat}&&parked==0&&x>8.4&&x<10.87&&z<29.5&&y<7.38){
     exposure=.09+.91*bayReflection(p,ray);
     c*=.71+.16*exposure;
   }
   c=mix(c,reflectedCloud,sky*ambient*(gloss+.26*rim)*exposure);
   c+=vec3(.24,.262,.273)*pow(1.-min(1.,abs(ray.y-.146)),28.)*(.5+rim)*exposure;
   c+=vec3(.67,.53,.38)*pow(halfAngle,166.)*lit*(material==${surface.clearcoat}?1.:.19);
 }
 // Rolled enamel handrails retain a broad highlight, interrupted by
 // fine chips and handling wear along the upper surface.
 if(parked==0&&y>9.16&&y<10.38&&material==${surface.enamel}&&(x>10.5||z>33.56)){
   float fleck=n(vec2((p.x+p.z)*29.,y*53.));
   float chalk=smoothstep(.74,.97,fleck)*smoothstep(.1,.81,normal.y);
   float scuff=n(vec2(p.x+p.z,y*2.)*34.)*.48+n(vec2(p.x-p.z,y*6.)*7.1)*.52;
   c=mix(c,vec3(.055,.085,.071)+pigment*.66,.42);
   c=mix(c,vec3(.58,.589,.52),max(chalk,smoothstep(.79,.92,scuff))*.71);
   c*=.86+.24*n(vec2((p.x+p.z)*3.1,y*9.));
   c+=vec3(.153,.142,.109)*pow(halfAngle,15.)*lit;
   halfAngle*=.88;
 }
 // The passenger catamaran has a fixed berth. Undo its local-to-quay
 // transform for deck cover, painted lettering and reflected light.
 if(parked==3&&world.x<300.){
   vec2 axis=vec2(cos(-2.159),sin(-2.159));
   vec2 delta=world.xz-vec2(145.,37.);
   float u=dot(delta,vec2(-axis.y,axis.x))+28.;
   float v=-dot(delta,axis)-24.;
   if(abs(u)<4.31&&abs(v)<11.1){
     if(y<2.23){
       float tunnel=1.-smoothstep(2.28,3.32,abs(u));
       c*=1.-tunnel*(.67-.32*smoothstep(7.,10.4,v));
     }
     if(material==${surface.tinted}){
       vec3 ray=reflect(-view,normal);
       // Trace a shallow plane behind the forward panes. The far
       // window posts and seat backs move independently of the glass.
       bool bridge=y>5.;
       float along=dot(normal.xz,-axis);
       float incidence=abs(dot(view,normal));
       float depth=(bridge?.73:1.14)/max(.31,incidence);
       float across=abs(along)>.51?u-depth*dot(view.xz,vec2(-axis.y,axis.x)):v+depth*dot(view.xz,axis);
       float h=(y-(bridge?5.26:2.94)-depth*view.y)/(bridge?.89:1.3);
       float station=across/(bridge?1.07:1.31)+.5;
       float bay=fract(station);
       float panel=n(vec2(floor(station)+.5,bridge?63.5:49.5));
       float post=smoothstep(.37,.49,abs(bay-.5));
       float seat=bridge?0.:.32*smoothstep(.17,.59,panel)*
          (1.-smoothstep(.1,.21,length(vec2(bay-.36-.27*panel,(h-.16)*.81))));
       float beyond=smoothstep(.11,.34,h)*(1.-smoothstep(.58,.78,h));
       vec3 room=mix(vec3(.024,.042,.056),vec3(.29,.358,.36),beyond*(1.-seat)*(1.-.51*post)*(.51+.46*panel));
       float horizon=.06+.13*n(ray.xz*8.);
       float sky=smoothstep(horizon-.07,horizon+.08,ray.y);
       vec3 reflected=mix(vec3(.058,.104,.132),vec3(.463,.542,.587),sky);
       float glare=.22+.43*pow(1.-incidence,3.);
       c=mix(mix(room,c,.25),reflected,glare);
       c*=.57+.43*smoothstep(.0,.21,(bridge?6.15:4.24)-y);
     }
     if(v>2.7&&v<3.76&&abs(u)<2.1)
       c=mix(c,vec3(.94,.92,.84),ferryMark(vec2(u/5.32,(y-4.91)/.43),0.));
     if(v>5.4&&abs(u)>3.42)
       c=mix(c,vec3(.83,.86,.83),ferryMark(vec2((8.57-v)*sign(u)/4.48,(y-2.03)/.28),1.));
     if(abs(u)>3.77&&v<4.3)
       c=mix(c,(1.4-v)*sign(u)<-.48?vec3(.075,.22,.33):vec3(.73,.253,.106),ferryMark(vec2((1.4-v)*sign(u)/6.4,(y-2.64)/.46),2.));
   }
 }
 float spec=pow(halfAngle,44.)*(clothing?.075:1.);
 c+=vec3(.32,.27,.2)*spec*lit;
 // Preserve plating contrast on sunlit white paint above the display knee.
 vec3 excess=max(c-.814,0.);
 c=c-excess+excess/(1.+excess*4.3);
 vec3 painted=fog(c,length(world-eye));
 if(night&&parked==0&&y>2.&&y<8.){
   float pool=1.-smoothstep(30.,44.,abs(p.z));
   painted+=c*vec3(.58,.47,.31)*pool*(1.-smoothstep(8.6,11.,abs(p.x)));
 }
 color=vec4(painted,1.);
}`;

// Rasterize type locally so the name stays sharp at close range.
function markings(gl: WebGL2RenderingContext, name: string, fast: boolean) {
  const title = name.toUpperCase().split("").join(" ");
  const canvas = document.createElement("canvas");
  canvas.width = 2048;
  canvas.height = 1536;
  const ctx = canvas.getContext("2d")!;
  ctx.scale(2, 2);
  ctx.fillStyle = "white";
  ctx.fillRect(0, 0, 1024, 768);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "black";
  ctx.font = fast && name === "Rich Passage 1" ? "italic bold 164px sans-serif" : "bold 164px sans-serif";
  ctx.fillText(title, 512, 99, 920);
  ctx.font = "bold 68px sans-serif";
  ctx.save();
  ctx.scale(1, 2.2);
  if (fast && (name === "Enetai" || name === "Commander")) {
    ctx.font = "bold 36px sans-serif";
    ctx.fillText("Connecting", 512, 253 / 2.2);
    ctx.fillText("Communities", 512, 331 / 2.2);
  } else ctx.fillText(fast ? "Connecting Communities" : "WASHINGTON STATE FERRIES", 512, 291 / 2.2, 990);
  ctx.restore();
  ctx.font = "bold 114px sans-serif";
  ctx.fillText(title, 512, 442, 784);
  ctx.font = "bold 61px sans-serif";
  ctx.fillText(fast ? "BREMERTON WA" : "SEATTLE WA", 512, 537);
  ctx.font = "bold 54px sans-serif";
  ctx.fillText("Kitsap Transit", 512, 609);
  ctx.fillText("RICH PASSAGE 1", 512, 673);
  if (fast) {
    // Reserve the gap between the wordmarks for the round ferry emblem.
    ctx.textAlign = "right";
    ctx.fillText("Kitsap", 427, 737);
    ctx.textAlign = "left";
    ctx.fillText("Fast Ferries", 496, 737);
    ctx.beginPath();
    ctx.arc(461, 736, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "white";
    ctx.fillRect(453, 724, 16, 5);
    ctx.fillRect(448, 730, 26, 4);
    ctx.beginPath();
    ctx.moveTo(439, 736);
    ctx.lineTo(483, 736);
    ctx.lineTo(474, 745);
    ctx.lineTo(446, 745);
    ctx.fill();
    ctx.fillRect(441, 748, 40, 2);
  } else ctx.fillText("Kitsap Fast Ferries", 512, 737);
  const texture = gl.createTexture();
  gl.activeTexture(gl.TEXTURE4);
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, canvas);
  gl.texParameteri(
    gl.TEXTURE_2D,
    gl.TEXTURE_MIN_FILTER,
    gl.LINEAR_MIPMAP_LINEAR,
  );
  const anisotropic = gl.getExtension("EXT_texture_filter_anisotropic");
  if (anisotropic)
    gl.texParameterf(
      gl.TEXTURE_2D,
      anisotropic.TEXTURE_MAX_ANISOTROPY_EXT,
      Math.min(8, gl.getParameter(anisotropic.MAX_TEXTURE_MAX_ANISOTROPY_EXT)),
    );
  gl.generateMipmap(gl.TEXTURE_2D);
  return texture;
}

export function ferry(
  gl: WebGL2RenderingContext,
  device: Gpu,
  pierAngle?: number,
  passenger?: typeof import("./catamaran").catamaran,
  port?: import("./passengerRoutes").Port,
) {
  const depth = device.program(
    vertex,
    `#version 300 es
 precision highp float;
 ${shell}
 void main(){if(opening())discard;}`,
  );
  const use = device.program(vertex, fragment);
  const bake = bakeSkylight(gl, device, shell);
  // Compile shared programs once. Only the active class owns a mesh and
  // skylight texture. Sister ships change just the lettering atlas.
  let selected: Model | undefined;
  let atlas: WebGLTexture | null = null;
  let active: ReturnType<typeof assemble>;
  const release: Array<() => void> = [];
  const clear = () => release.splice(0).forEach((dispose) => dispose());
  device.cleanup.push(() => {
    clear();
    gl.deleteTexture(atlas);
  });
  function select(model: Model) {
    if (selected?.slug !== model.slug) {
      clear();
      active = assemble(model);
    }
    if (selected !== model) {
      gl.deleteTexture(atlas);
      atlas = markings(gl, model.name, "design" in model);
      selected = model;
    }
    return active;
  }
  return select;

  function assemble(model: Model) {
    const profile = profileFor(model);
    const ports = new Float32Array([
      profile.lower,
      profile.upper,
      profile.pitch,
      profile.gap,
    ]);
    const people: number[] = [];
    const vessel =
        "design" in model ? passenger!(model) : buildFerry(people, profile),
      { vertices: cars, models } = queue();
    const overflow = pierAngle === undefined ? [] : parking(pierAngle);
    // Separate the translucent infill once at startup. Keep full triangles
    // together and leave the opaque vessel and car ranges contiguous.
    const net: number[] = [];
    let solid = 0;
    for (let i = 0; i < vessel.length; i += 30) {
      if (vessel[i + 9] === surface.mesh)
        net.push(...vessel.subarray(i, i + 30));
      else {
        if (i !== solid) vessel.copyWithin(solid, i, i + 30);
        solid += 30;
      }
    }
    vessel.set(net, solid);
    const passengers = shipyard(people);
    const western = port === "kingston" || port === "southworth";
    if (western) fastVisitors(passengers, port);
    else {
      pierVisitors(passengers, false);
      museumShip(passengers);
      if (!passenger) richPassage(passengers);
    }
    const westCount = passengers.vertices.length;
    pierVisitors(passengers, true);
    harborCruiser(passengers);
    tourFloat(passengers);
    if (people.length > 4 * maxPeople) throw Error("Too many passenger poses");
    const origins = new Float32Array(people);
    for (const program of [use, depth]) {
      const u = program();
      gl.uniform4fv(u["people[0]"]!, origins);
      gl.uniform4fv(u.ports!, ports);
      gl.uniform1f(u.launch!, profile.launch);
      gl.uniform1f(u.scaleZ!, profile.longitudinal);
      gl.uniform1f(u.bridgeLift ?? null, profile.bridge);
      gl.uniform1f(u.panePitch ?? null, 53.07 / (profile.panes * 2 + 1));
      gl.uniform1f(u.stackCenter ?? null, profile.stackCenter);
    }
    const visitorStart = vessel.length + cars.length;
    const mesh = new Float32Array(visitorStart + passengers.vertices.length);
    mesh.set(vessel);
    mesh.set(cars, vessel.length);
    mesh.set(passengers.vertices, visitorStart);
    const { vertices, indices } = indexMesh(mesh);
    const vao = gl.createVertexArray(),
      elements = gl.createBuffer(),
      buffer = gl.createBuffer();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, elements);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW);
    for (let i = 0; i < 4; i++) {
      gl.vertexAttribPointer(i, i === 3 ? 1 : 3, gl.FLOAT, false, 40, i * 12);
      gl.enableVertexAttribArray(i);
    }
    release.push(bake(solid / 10, ports, profile.launch, profile.longitudinal));
    gl.bindVertexArray(null);

    release.push(() => {
      gl.deleteVertexArray(vao);
      gl.deleteBuffer(buffer);
      gl.deleteBuffer(elements);
    });
    // Retain offsets only. The source arrays can be collected after upload.
    const vesselCount = vessel.length / 10,
      carCount = cars.length / 10,
      netCount = net.length / 10;
    const eastCount = mesh.length - visitorStart - westCount;
    function draw(apply: Apply, heave: number, shadow = false, east = 10000) {
      const u = apply(shadow ? depth : use);
      gl.uniform1f(u.heave ?? null, heave);
      gl.uniform1i(u.skyDepth ?? null, 12);
      gl.uniform1i(u.lettering ?? null, 4);
      gl.bindVertexArray(vao);
      gl.uniform1i(u.parked ?? null, 0);
      gl.drawElements(gl.TRIANGLES, solid / 10, gl.UNSIGNED_INT, 0);
      if (east > 20000 || east < 1000) {
        gl.uniform1i(u.parked ?? null, east > 20000 ? 1 : 2);
        gl.drawElementsInstanced(
          gl.TRIANGLES,
          carCount,
          gl.UNSIGNED_INT,
          4 * vesselCount,
          east > 20000 ? holdingLanes.length : 4,
        );
        // Pier 48 lies outside the 128 m half-width of the ship shadow
        // projection even at the easternmost point of the route.
        if (!shadow && east > 20800) {
          gl.uniform1i(u.parked!, 4);
          for (let i = 0; i < overflow.length; i++) {
            const bays = overflow[i]!;
            if (!bays.length) continue;
            const model = models[i]!;
            gl.uniform4fv(u["bays[0]"]!, bays);
            gl.uniform1f(u.carStation!, model.station);
            const paint = model.paint;
            gl.uniform3f(
              u.factory ?? null,
              (paint >> 16) / 255,
              ((paint >> 8) & 255) / 255,
              (paint & 255) / 255,
            );
            gl.drawElementsInstanced(
              gl.TRIANGLES,
              model.count,
              gl.UNSIGNED_INT,
              4 * (vesselCount + model.start),
              bays.length / 4,
            );
          }
        }
      }
      if (east > 20000 || east < 1000 || (western && east < 10500)) {
        const first = east > 20000 ? westCount : 0;
        const count = east > 20000 ? eastCount : westCount;
        gl.uniform1i(u.parked ?? null, 3);
        gl.drawElements(
          gl.TRIANGLES,
          count / 10,
          gl.UNSIGNED_INT,
          4 * ((visitorStart + first) / 10),
        );
      }
      gl.bindVertexArray(null);
    }
    function screen(apply: Apply, heave: number) {
      const u = apply(use);
      gl.uniform1f(u.heave!, heave);
      gl.uniform1i(u.parked!, 0);
      gl.bindVertexArray(vao);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      gl.depthMask(false);
      gl.drawElements(
        gl.TRIANGLES,
        netCount,
        gl.UNSIGNED_INT,
        4 * (solid / 10),
      );
      gl.depthMask(true);
      gl.disable(gl.BLEND);
      gl.bindVertexArray(null);
    }
    return { draw, screen };
  }
}
