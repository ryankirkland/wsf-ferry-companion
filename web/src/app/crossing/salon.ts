// A close look through an end window spans several seating bays. All
// intersections use metres in the vessel frame so adjacent panes agree.
export const salon = `
vec3 seatColor(float u,float center,float z){
 float tanSeat=step(.61,n(vec2(z,floor((u+.9)/.6)+center)));
 return mix(vec3(.057,.149,.157),vec3(.48,.318,.167),tanSeat);
}
// Work forward from a seat back toward the observer, taking the
// nearest visible face of each pad. A finite slab keeps the upholstered
// edge in view even when the ray is level with the seat.
float cushionHit(vec2 origin, vec2 delta, vec2 halfSize, float run){
 vec2 safe=mix(vec2(.00001),delta,greaterThan(abs(delta),vec2(.00001)));
 vec2 t0=(-halfSize-origin)/safe,t1=(halfSize-origin)/safe;
 vec2 low=min(t0,t1),high=max(t0,t1);
 float front=min(run,min(high.x,high.y));
 return front>=max(0.,max(low.x,low.y))?front:-1.;
}
vec3 throughSalon(vec3 p,vec3 view){
 vec2 beam=vec2(-boat.w,boat.z);
 vec3 ray=-vec3(dot(beam,view.xz),view.y,dot(boat.zw,view.xz));
 // Trace toward the sides or the opposite observation bay.
 vec3 reach=(vec3(9.76,1.285,30.9)-sign(ray)*(p-vec3(0.,10.535,0.)))/max(abs(ray),vec3(.0001));
 float depth=max(0.,min(reach.x,min(reach.y,reach.z)));
 vec3 hit=p+ray*depth;
 float station=reach.x<reach.z?hit.z/1.83:hit.x/1.23;
 float jamb=abs(fract(station+.5)-.5);
 float sill=abs(hit.y-10.81);
 float opening=1.-smoothstep(.047,.071,length(max(vec2(jamb,sill)-vec2(.37,.56),0.)));
 // Through the far window the horizon moves with the vessel's heading.
 vec2 bearing=-view.xz;
 // The coast distance field controls the apparent height of the
 // treeline across the Sound. Fade into haze on the open crossing.
 float range=33.;
 for(int i=0;i<7;i++){
   float gap=-shore(boat.xy+bearing*range);
   if(gap<4.)break;
   range+=gap;
 }
 float bank=(17.+18.*n(bearing*12.)+6.*n(bearing*158.))/max(160.,range);
 bank+=.004*n(bearing*1100.);
 float trees=smoothstep(bank-.003,bank+.003,ray.y);
 // Resolve lit boughs across the slope as well as vertically.
 vec2 branch=vec2(dot(bearing,vec2(.64,.77))+bearing.x*.3,ray.y);
 float canopy=n(bearing*155.)*.31+n(branch*351.)*.38+n(branch*1173.)*.31;
 vec3 woods=mix(vec3(.065,.108,.096),vec3(.35,.405,.266),canopy);
 woods*=.61+.42*smoothstep(-11./range,bank,ray.y);
 woods+=.17*smoothstep(.6,.79,n(branch*561.)*.59+canopy*.41);
 woods=mix(woods,mist,smoothstep(430.,3100.,range));
 vec3 sound=vec3(.41,.57,.61)+.13*n(bearing*264.+ray.y*2274.+time*.37);
 vec3 outside=mix(mix(sound,woods,smoothstep(-11./range-.001,-11./range+.001,ray.y)),vec3(1.13,1.24,1.29),trees);
 vec3 wall=mix(vec3(.49,.434,.34),vec3(.068,.094,.092),smoothstep(.413,.43,jamb));
 vec3 room=mix(wall,outside,opening);
 if(reach.y<min(reach.x,reach.z)){
   vec2 uv=hit.xz;
   vec2 seam=abs(fract(uv/vec2(1.22,.61)+.5)-.5);
   float bevel=smoothstep(.003,.018,min(seam.x,seam.y));
   vec2 panel=abs(mod(uv+vec2(.61,1.525),vec2(3.66,3.05))-vec2(.61,1.525));
   float light=(1.-smoothstep(.54,.58,panel.x))*(1.-smoothstep(.267,.285,panel.y));
   float ballast=.75+.25*cos(panel.y*21.);
   vec2 stripe=abs(fract(uv/3.05+.5)-.5);
   float green=1.-smoothstep(.044,.048,min(stripe.x,stripe.y));
   vec3 tile=mix(vec3(.39,.307,.194),vec3(.12,.181,.135),green);
   tile*=.74+.21*n(uv*13.6)+.16*n(floor(uv/.61));
   tile+=vec3(.16,.161,.15)*exp(-abs(hit.x-3.51)*.56);
   // Soft contact of each chair on the deck. Preserve the aisle and
   // the cross passage where the row is absent.
   float row=clamp(floor((28.1-abs(uv.y))/3.55+.5),0.,7.);
   float offset=abs(uv.y)-(28.1-3.55*row);
   float bay=floor((abs(uv.x)+.12)/2.04);
   float du=abs(uv.x)-bay*2.04-.9;
   vec2 gap=max(vec2(abs(du)-.82,abs(offset-.13)-.26),0.);
   if(bay!=1.&&row!=3.)tile*=1.-.41*exp(-dot(gap,gap)*5.)-.41*exp(-offset*offset*53.-pow(abs(mod(du+.9,.6)-.3),2.)*96.);
   float base=length(vec2(abs(uv.x)-3.64,offset));
   tile*=1.-.71*exp(-base*6.);
   // Gloss from the opposite side windows breaks up on the textured
   // floor. Mirror the view ray at the deck before intersecting the wall.
   float wallDistance=max(0.,min(reach.x,reach.z)-reach.y);
   float reflectedHeight=9.25+wallDistance*abs(ray.y);
   float reflection=smoothstep(9.83,10.36,reflectedHeight)*(1.-smoothstep(11.27,11.96,reflectedHeight));
   float sheen=(.13+.23*n(uv*vec2(41.,6.)))*smoothstep(.07,.42,abs(du));
   tile+=vec3(.64,.783,.817)*reflection*sheen*(1.-smoothstep(.32,.53,jamb));
   vec3 ceiling=vec3(.51,.50,.45)*(.68+.32*bevel)+vec3(1.19,1.07,.74)*light*ballast;
   room=ray.y>0.?ceiling:tile*(.87+.13*bevel);
 }
 // Traverse the transverse partitions back to front. Skip the two
 // aisles. Seats, passenger silhouettes and posts occlude the far lights.
 if(abs(ray.z)>.08)for(int i=7;i>=0;i--){
   float z=sign(p.z)*(28.1-3.55*float(i));
   float t=(z-p.z)/ray.z;
   if(t<=0.||t>depth)continue;
   vec3 q=p+t*ray;
   float span=abs(q.x);
   // A solid service bulkhead and glazed access door interrupt the
   // middle rows. Leave both outboard sightlines and aisles open.
   if(i==6&&span<2.94){
     float frame=abs(span-1.83);
     room=frame<.63?vec3(.084,.139,.155):vec3(.44,.409,.357);
     if(frame<.49&&q.y>10.41&&q.y<11.23)room=vec3(.054,.084,.091);
     if(frame<.54&&frame>.46&&q.y>9.92&&q.y<10.3)room=vec3(.548,.573,.54);
     if(q.y<9.42)room*=.34;
     continue;
   }
   float u=mod(span+.12,2.04)-1.02;
   float center=span-u;
   float seed=n(vec2(floor((span+.12)/2.04)+.5,z+sign(q.x)*16.));
   float seam=abs(abs(u)-.78);
   float lift=.082*(seed-.5);
   float line=q.y-9.96-lift;
   if(abs(center-3.55)>.74&&center<9.56&&i!=3){
     float chair=mod(u+.9,.6)-.3;
     float inset=.043*smoothstep(.14,.43,line);
     float seat=length(max(abs(vec2(chair,line))-vec2(.191-inset,.346),0.));
     seat=max(seat,abs(u)-.804);
     float rim=1.-smoothstep(.079,.09,seat);
     vec3 vinyl=seatColor(u,center,z+sign(q.x));
     vinyl+=.075*exp(-abs(abs(chair)-.139)*142.);
     vinyl*=.59+.49*smoothstep(9.82,10.64,q.y);
     float edge=smoothstep(.069,.076,seat);
     float shine=.45+.55*smoothstep(.16,.55,line);
     vinyl+=vec3(.25,.26,.24)*edge*shine;
     vinyl+=vec3(.04,.041,.035)*exp(-abs(line-.41)*101.);
     vinyl*=.83+.17*smoothstep(.001,.009,seam);
     float grain=n(vec2(u*456.,line*536.))*.59+n(vec2(u*61.,line*121.))*.41;
     vinyl*=.71+.49*grain;
     float piping=abs(abs(u)-.407);
     vinyl*=.68+.32*smoothstep(.0,.009,piping);
     vinyl+=.068*exp(-abs(piping-.012)*264.);
     vinyl*=.85+.18*smoothstep(.0,.18,abs(u));
     vinyl*=.74+.26*smoothstep(.001,.015,abs(line-.405));
     vinyl*=1.-.38*smoothstep(.914,.937,abs(u));
     if(seed>.56){
       // Offset riders within each occupied bench. Profile, collar,
       // hairline and jacket use a single local coordinate system.
       float lean=seed-.76;
       vec2 face=vec2(u-lean*2.52,q.y-10.57-.49*lean);
       face.x+=.17*lean*face.y;
       float pose=sign(lean);
       float hairStyle=n(vec2(z,center)*3.25);
       face.x+=.015*pose*smoothstep(-.064,.052,face.y);
       float head=length(face*vec2(10.7,8.1));
       float ear=length((face-vec2(.086*pose,-.021))*vec2(53.,34.));
       float jaw=length((face+vec2(.025*pose,.058))*vec2(15.,14.));
       float nose=length((face+vec2(.094*pose,.021))*vec2(63.,47.));
       float profile=min(min(ear,jaw),nose);
       float crown=length((face-vec2(0.,.04))*vec2(10.-hairStyle,9.));
       crown+=.102*(n(face*65.)-.5);
       float hood=length((face+vec2(0.,.128))*vec2(6.6,9.6));
       if(hairStyle>.63)room=mix(room,vec3(.103,.136,.147),1.-smoothstep(.95,1.04,hood));
       float collar=length((face+vec2(.0,.169))*vec2(9.,14.));
       float shoulders=length((face+vec2(.0,.285))*vec2(4.15,6.1));
       vec3 coat=mix(vec3(.087,.14,.17),vec3(.325,.151,.092),smoothstep(.62,.86,seed));
       coat*=.72+.32*smoothstep(-.22,.0,face.x);
       room=mix(room,coat,1.-smoothstep(.96,1.04,shoulders));
       room=mix(room,coat*1.39,1.-smoothstep(.94,1.04,collar));
       float hair=smoothstep(-.063,-.047,face.y+.068*pose*face.x*11.+.016*n(face*46.));
       hair=max(hair,1.-smoothstep(.94,1.,crown));
       // The observer sees the back of the head, with a narrow
       // cheek and ear where a passenger has turned to the aisle.
       float strands=n(face*vec2(361.,77.));
       float cheek=smoothstep(.05,.092,-pose*face.x-.14*face.y);
       hair=mix(1.,hair,cheek);
       hair*=smoothstep(.83,1.03,min(ear,nose));
       vec3 skin=mix(vec3(.48,.29,.21),vec3(.096,.068,.047)+.37*hairStyle*hairStyle*hairStyle,hair);
       skin*=.59+.47*smoothstep(-.08,.082,face.x);
       skin*=mix(1.,.67+.56*strands,hair);
       skin*=.72+.28*smoothstep(-.11,.03,face.y);
       if(hairStyle>.79){
         float cap=length((face-vec2(.0,.065))*vec2(8.8,11.7));
         if(cap<1.&&face.y>.036)skin=coat*.72;
       }
       float outline=min(min(head,crown),profile);
       skin+=vec3(.16,.14,.12)*smoothstep(.81,.97,outline)*smoothstep(.0,.102,face.y);
       room=mix(room,skin,1.-smoothstep(.94,1.05,outline));
     }
     float plinth=(1.-smoothstep(.042,.056,abs(chair)))*(1.-smoothstep(-.35,-.32,line))*step(abs(u),.89);
     if(abs(u)<.88&&line<-.26&&line>-.41)room=vinyl*.87;
     if(abs(u)<.91&&abs(chair)>.255&&line>-.35&&line<-.022)room=vec3(.37,.323,.257);
     if(abs(u)<.9&&q.y<9.303&&abs(chair)<.21)room=vec3(.22,.235,.231);
     room=mix(room,vec3(.35,.361,.362)*(.39+.61*smoothstep(9.25,9.56,q.y)),plinth);
     room=mix(room,vinyl,rim);
     if(q.y<10.6&&q.y>9.24){
       vec2 delta=-ray.xy*vec2(sign(q.x),1.)/abs(ray.z);
       float nearest=0.;
       for(int j=0;j<3;j++){
         float pos=.6*(float(j)-1.);
         vec2 base=vec2(u-pos,q.y-9.655);
         float run=cushionHit(base,delta,vec2(.288,.079),.53);
         if(run<=nearest)continue;
         vec2 at=base+delta*run;
         float lip=length(max(vec2(abs(at.x)-.24,run-.479),0.));
         float rounding=1.-smoothstep(.044,.073,lip);
         if(rounding<.05)continue;
         float light=.52+.71*smoothstep(.049,.079,at.y);
         vec3 fabric=seatColor(pos,center,z+sign(q.x));
         fabric*=light*(.57+.53*smoothstep(.0,.25,run))*(.89+.17*n(at*347.));
         fabric+=vec3(.058)*exp(-abs(at.y-.039)*144.);
         room=mix(room,fabric,rounding);
         nearest=run;
       }
       for(int j=0;j<4;j++){
         vec2 base=vec2(u-(float(j)*.6-.9),q.y-9.915);
         float run=cushionHit(base,delta,vec2(.046,.039),.46);
         if(run<=nearest)continue;
         vec2 at=base+delta*run;
         float rim=smoothstep(.024,.043,at.y);
         room=vec3(.483,.415,.326)*(.52+.63*rim);
         room+=.069*exp(-abs(at.y-.017)*165.);
         nearest=run;
       }
     }
   }
   float post=abs(span-3.64);
   if(i%2==0){
     vec3 metal=vec3(.293,.181,.111)+.21*exp(-abs(post-.026)*157.);
     room=mix(room,metal,1.-smoothstep(.053,.061,post));
   }
   if(i==3)room=mix(room,vec3(.41,.381,.322),smoothstep(11.68,11.702,q.y));
 }
 return room*1.24+vec3(.036,.038,.042);
}
`;
