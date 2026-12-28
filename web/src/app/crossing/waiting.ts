// Trace the view through the terminal curtain wall. Fixed depth planes
// keep passengers and structural bays still behind passing mullions.
import { attention } from "./idle";

export const waitingRoom =
  attention +
  `
vec3 hallWindow(vec3 pos,vec2 wall,float y,float height,vec3 sky,float shade){
 vec2 tangent=vec2(-wall.y,wall.x);
 vec3 sight=normalize(pos-eye);
 float cosine=max(.13,abs(dot(sight.xz,wall)));
 vec2 slope=vec2(dot(sight.xz,tangent),sight.y)/cosine;
 vec2 entry=vec2(dot(pos.xz,tangent),y+.5*height);
 bool east=pos.x>20000.;
 bool floatHall=!east&&height<4.2;
 vec2 pierAxis=vec2(cos(.809),sin(.809));
 bool corridor=!east&&!floatHall&&abs(height-4.9)<.01&&abs(dot(wall,pierAxis))<.01&&distance(pos.xz,vec2(68.,-38.))<49.;
 float span=east?5.77:5.8;
 vec2 rear=entry+slope*(east?14.:5.9);
 vec2 footprint=fwidth(rear);
 float gap=abs(fract(rear.x/1.45)-.5);
 float lit=mix(1.-smoothstep(.435,.49,gap),.925,smoothstep(.12,1.45,footprint.x));
 float daylight=lit*smoothstep(.36,.68,rear.y)*
   (1.-smoothstep(height-.65,height-.38,rear.y));
 vec3 room=mix(vec3(.31,.285,.231),vec3(1.07,1.12,1.08),daylight);
 if(floatHall){
   float outside=n(vec2(rear.x*.24,rear.y*.42));
   // Hold the distant roofline behind the second row of mullions.
   float block=n(vec2(floor(rear.x*.17)+.5,28.5));
   float horizon=.72+1.55*block+.18*outside;
   float skyBand=smoothstep(horizon-.28,horizon+.28,rear.y);
   float windows=smoothstep(.12,.26,abs(fract(rear.x*.83)-.5));
   vec3 shore=mix(vec3(.306,.359,.365)+.23*windows*outside,vec3(.71,.8,.83),skyBand);
   room=mix(vec3(.243,.24,.21),shore*(.82+.38*outside),daylight);
 }
 // Warm overhead baffles and recessed linear lights.
 if(slope.y>.01){
   float depth=(height-entry.y)/slope.y;
   float beam=abs(fract((entry.x+slope.x*depth)/span)-.5);
   float light=1.-smoothstep(.06,.17,abs(mod(depth,3.3)-1.65));
   vec3 roof=mix(vec3(.26,.213,.167),vec3(.66,.466,.29),smoothstep(.02,.055,beam));
   float slat=abs(fract(depth*1.42)-.5);
   roof*=.64+.48*smoothstep(.046,.15,slat);
   room=mix(room,roof+vec3(.66,.59,.47)*light,1.-smoothstep(east?12.:5.,east?14.:5.9,depth));
 }
 // Lit reveals at the far side of the waiting room and a suspended
 // service band behind the foremost column line.
 vec2 gate=entry+slope*(east?8.5:3.);
 float halfPixel=max(.02,.5*footprint.y);
 float lintel=max(0.,min(gate.y+halfPixel,height-.97)-max(gate.y-halfPixel,height-1.35))/(2.*halfPixel);
 float board=step(.28,fract(gate.x/(span*2.)));
 room=mix(room,vec3(.07,.12,.14),lintel*board);
 vec2 post=entry+slope*(east?6.2:4.2);
 float pier=1.-smoothstep(.14,.22,abs(mod(post.x,span)-.5*span));
 room=mix(room,mix(vec3(.084,.09,.09),vec3(.54,.49,.39),step(.5,fract(post.x/span))),pier*step(0.,post.y)*step(post.y,height));
 // Rows of benches with breaks at the adjoining passenger gates.
 vec2 seat=entry+2.71*slope;
 float bench=step(.18,fract(seat.x/7.))*step(0.,seat.y)*(1.-smoothstep(.81,.93,seat.y));
 if(floatHall){
   float gap=smoothstep(.023,.07,abs(fract(seat.x*1.54)-.5));
   bench*=gap*smoothstep(.32,.44,seat.y);
 }
 room=mix(room,vec3(.074,.121,.14),bench);
 for(int i=0;i<2;i++){
   vec2 person=entry+(i==0?3.62:1.56)*slope;
   float id=floor(person.x/.91);
   float seed=n(vec2(id+.5,(east?61.5:71.5)+float(i)));
   float pose=n(vec2(id+.5,91.5+float(i)));
   float head=1.42+.43*pose-(i==0&&seed<.74?.39:0.);
   float x=mod(person.x,.91)-.455+.21*(seed-.5);
   // Keep each pair of feet fixed in room space as the upper
   // body shifts. The same pose is visible through adjacent panes.
   float phase=time*(.81+.32*pose)+seed*48.;
   x+=.041*loadShift(phase,seed*7.)*smoothstep(.22,1.04,person.y);
   float lean=(pose-.5)*.14+.064*glanceAt(phase,seed*12.).x;
   float d=min(length(vec2(x+lean,person.y-head))-.124,
     length(vec2(x*.76,max(0.,abs(person.y-head+.56)-.26)))-.18);
   float figure=(1.-smoothstep(-.025,.047,d))*step(i==0?.48:.73,seed)*step(.16,fract(id*.071));
   if(floatHall||corridor){
     // A seated row behind the bench and a few standing travelers
     // between the bench and glass. Split legs below the coat hem.
     float h=(i==0&&!corridor?1.04:1.49)+.24*pose;
     // A turned shoulder, a narrower far arm and a staggered stance
     // keep neighboring silhouettes distinct through the tinted glass.
     float facing=clamp(lean*32.,-1.,1.);
     float turn=smoothstep(.02,.068,abs(lean));
     float dy=h-person.y;
     x+=lean*clamp(1.-dy,0.,1.);
     float faceX=x-.036*lean*12.;
     float face=length(vec2(faceX*1.16,dy))-.119;
     float coat=length(vec2(x*(1.+.33*turn),max(0.,abs(dy-.47)-.194)))-.18;
     float heel=h-.074;
     float leg=length(vec2(abs(x+.125*lean*dy)-.078-.047*pose,dy-clamp(dy,.72,heel)))-.074;
     float sleeve=length(vec2(abs(x-.17*lean)-.168+.036*turn-.063*pose+.12*(dy-.46),max(0.,abs(dy-.48)-.16)))-.061;
     float outline=min(min(face,coat),min(leg,sleeve));
     float alpha=(1.-smoothstep(-.017,.034,outline))*step(i==0?.57:.84,seed);
     if(corridor)alpha=(1.-smoothstep(-.032,.07,outline))*step(i==0?.65:.52,seed);
     vec3 jacket=mix(vec3(.081,.12,.14),vec3(.48,.31,.2),smoothstep(.73,.93,pose));
     float key=smoothstep(-.19,.21,x+.073*facing+.031*sin(dy*37.));
     float cloth=smoothstep(-.04,.015,coat);
     jacket=mix(jacket,vec3(.27,.325,.325),.77*smoothstep(.58,.64,seed)*(1.-smoothstep(.68,.76,seed)));
     jacket*=.64+.74*key+.31*cloth+.21*(1.-smoothstep(.22,.39,dy));
     jacket=mix(jacket,vec3(.088,.12,.141),smoothstep(.69,.79,dy));
     vec3 skin=mix(vec3(.28,.176,.112),vec3(.72,.485,.324),key);
     float hair=smoothstep(.013,.054,.03-dy-.18*faceX*facing);
     vec3 personColor=mix(jacket,mix(skin,vec3(.139,.095,.076),hair),1.-smoothstep(-.045,.018,face));
     room=mix(room,personColor,alpha*(i==0?.64:.81));
   }else room=mix(room,mix(vec3(.053,.078,.087),vec3(.53,.24,.11),step(.92,seed)),figure);
 }
 if(floatHall){
   vec3 ray=reflect(sight,vec3(wall.x,0.,wall.y));
   float level=smoothstep(-.16,.12,ray.y+.11*n(ray.xz*16.));
   float bay=n(vec2(floor(entry.x/1.4425)+.5,41.5));
   vec3 reflected=mix(vec3(.12,.24,.29),sky+.14,level);
   float cover=smoothstep(.0,.83,height-entry.y);
   // Interior light and the reflected sky remain visible below
   // the canopy even when direct sun misses the outside face.
   float fresnel=.225+.102*bay+.39*pow(1.-cosine,2.);
   float glint=smoothstep(.42,.78,n(vec2(ray.x*8.+bay*.21,ray.y*4.)));
   reflected+=vec3(.081,.096,.103)*glint;
   vec3 through=mix(room*(1.08+.26*shade),reflected,fresnel);
   return through*(.76+.24*cover);
 }
 if(corridor){
   // Match the 96 m shore pier and the fenders in harbor.ts. The
   // reflected line crosses the rail and then the outer pile faces.
   float u=dot(pos.xz-vec2(68.,-38.),pierAxis);
   vec2 gradient=vec2(dot(sight.xz,pierAxis),sight.y)/cosine;
   vec2 edge=vec2(u,pos.y)+7.18*gradient;
   float blur=clamp(.53*max(footprint.x,footprint.y),.05,.28);
   float pile=1.-smoothstep(.47-blur,.47+blur,abs(mod(edge.x+49.5,7.)-3.5));
   float limit=dot(wall,vec2(-pierAxis.y,pierAxis.x))<0.?39.:48.;
   pile*=smoothstep(0.,.19,edge.y)*(1.-smoothstep(4.16,4.38,edge.y));
   pile*=smoothstep(-48.,-47.8,edge.x)*(1.-smoothstep(limit-.2,limit,edge.x));
   vec2 guard=vec2(u,pos.y)+6.65*gradient;
   float rail=1.-smoothstep(.013,.11+blur,abs(mod(guard.y-3.38,.4)-.2));
   rail*=smoothstep(2.99,3.17,guard.y)*(1.-smoothstep(4.,4.2,guard.y));
   rail*=smoothstep(-48.,-47.8,guard.x)*(1.-smoothstep(limit-.2,limit,guard.x));
   float ripples=n(edge*vec2(.62,3.1));
   float bay=n(vec2(floor((u+44.16)/2.9)+.5,52.5));
   vec3 reflection=mix(vec3(.071,.162,.211)+.17*ripples,sky+.09,smoothstep(-.19,.09,sight.y));
   // The outside rail stands on the walkway. Distinguish reflected
   // concrete below it from the cooler basin visible over the top.
   float apron=1.-smoothstep(2.82,3.21,guard.y);
   float reach=(entry.y+.05)/max(.055,-gradient.y);
   float projected=u+gradient.x*reach;
   apron*=1.-smoothstep(47.7,48.,abs(projected));
   float paving=n(vec2(floor(projected/3.4)+.5,28.5));
   reflection=mix(reflection,vec3(.306,.283,.243)*(.78+.49*paving),apron);
   reflection=mix(reflection,vec3(.074,.066,.061),pile*(1.-apron));
   reflection=mix(reflection,vec3(.68,.73,.71),rail*.62);
   vec2 inside=vec2(u,entry.y)+1.24*gradient;
   float column=1.-smoothstep(.095,.23+blur,abs(mod(inside.x+47.06,5.8)-2.9));
   room=mix(room,vec3(.108,.15,.176),column*.77);
   float cover=smoothstep(.03,1.21,height-entry.y);
   float transom=1.-smoothstep(.02,.083+blur,abs(inside.y-2.82));
   room*=1.-.39*transom;
   return mix(room*(.43+.59*bay+.16*shade),reflection,.24+.25*bay+.32*pow(1.-cosine,2.))*(.55+.45*cover);
 }
 if(!east)room+=vec3(.14,.113,.07)*(.46+.54*daylight);
 float fresnel=.15+.68*pow(1.-cosine,3.);
 return mix(room*(.68+.18*shade),sky,fresnel);
}
`;
