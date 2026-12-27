import { salon } from "./salon";
// Vessel space fixes the seals and interior fittings to each aperture.
// Reflect the outside in world space so orbiting changes the view through
// the glass without moving the cabin behind it.
export const glazing = `
${salon}
vec3 cabin(vec3 p, vec3 view, vec3 normal){
 // The four sloping lights look into the dark launch recess. Their
 // normals face the sky, outside the vertical salon seal coordinates.
 if(p.y>11.9&&p.y<13.5&&normal.y>.75){
   vec3 reflected=reflect(-view,normal);
   float glancing=pow(1.-clamp(dot(view,normal),0.,1.),4.);
   float sky=n(reflected.xz*6.+time*.006);
   float salt=n(p.xz*16.);
   return mix(vec3(.031,.063,.071),mix(vec3(.32,.46,.53),mist,sky),
     .13+.22*glancing+.032*salt);
 }
 bool bridge=p.y>14.;
 vec2 beam=vec2(-boat.w,boat.z);
 bool side=abs(dot(normal.xz,beam))>.7;
 vec2 tangent=side?boat.zw:beam;
 float v=bridge?(p.y-14.99)/1.34:(p.y-10.125)/1.37;
 float u=side?p.z/panePitch:p.x/1.23;
 if(!bridge && abs(p.z)>27.5 && abs(p.x)>4.32){
   tangent=normalize(beam*sign(p.x)*5.58-boat.zw*sign(p.z)*3.81);
   u=(abs(p.x)-4.34)*(4./5.58)-.5;
 }
 // Seven front lights and five side lights widen with the rake.
 // Keep the seals and reflections aligned with the physical mullions.
 if(bridge)u=side?(p.z-sign(p.z)*30.)*5./mix(5.7,6.48,v):p.x*7./mix(8.1,9.1,v);
 float pane=n(vec2(floor(u+.5)*13.+.5,(side?1.5:6.5)+(bridge?21.:0.)+
   ((side?p.x:p.z)<0.?13.:0.)));
 vec2 edge=abs(vec2(fract(u+.5)-.5,v-.5));
 bool forwardBay=!bridge&&abs(p.z)>27.5;
 float radius=forwardBay?.156:.111;
 vec2 corner=edge-vec2(side?.447:.431,.466)+radius;
 float seal=radius-length(max(corner,0.));
 float aa=clamp(fwidth(seal)*.63,.003,.035);
 float incidence=clamp(abs(dot(view,normal)),.07,1.);
 vec2 look=vec2(dot(view.xz,tangent),view.y)/incidence;
 // Parallax between the window recess, seat backs, uprights and far
 // windows. The pilot house has a shorter sightline and a deeper brow.
 vec2 nearPlane=vec2(u,v)-look*.43;
 vec2 farPlane=vec2(u,v)-look*(bridge?3.8:6.1);
 float daylight=1.-smoothstep(.34,.47,abs(fract(farPlane.x+.5)-.5));
 daylight*=1.-smoothstep(.26,.42,abs(farPlane.y-.53));
 // The seats and window reveals share the near plane. A separate
 // row of overhead strips recedes into the salon as the camera moves.
 float bay=fract(nearPlane.x*1.34+.17)-.5;
 float cushion=1.-smoothstep(.27,.37,abs(bay));
 float fabric=cushion*(1.-smoothstep(.32,.42,nearPlane.y+bay*bay*.55));
 float upright=smoothstep(.025,.068,abs(fract(nearPlane.x*.52)-.5));
 float seating=1.-smoothstep(.16,.31,nearPlane.y+.096*abs(fract(nearPlane.x*2.)-.5));
 float strip=1.-smoothstep(.009,.038,abs(nearPlane.y-.874));
 // At the observation bays use the salon ceiling grid in vessel
 // coordinates. Each visible fixture crosses panes continuously.
 if(forwardBay)strip=0.;
 vec3 interior=vec3(.026,.058,.063)+vec3(.32,.399,.393)*daylight;
 interior+=vec3(.29,.218,.13)*strip*(.38+.62*pane);
 if(!bridge){
   interior=mix(interior,vec3(.09,.169,.181)*(.52+.69*pane),fabric);
   // Seat backs sit in pairs. Aisle gaps admit daylight deeper in the
   // cabin. Head restraints and shoulders occupy different depth planes.
   vec2 row=vec2(u,v)-look*.81;
   float aisle=smoothstep(.31,.43,abs(fract(row.x*.69+.12)-.5));
   float seat=fract(row.x*1.38)-.5;
   float back=length(max(abs(vec2(seat,row.y-.29))-vec2(.23,.14),0.));
   float seatMask=(1.-smoothstep(.04,.085,back))*(1.-aisle);
   interior=mix(interior,mix(vec3(.11,.185,.18),vec3(.34,.36,.32),
       smoothstep(.38,.47,row.y)),seatMask);
   interior+=vec3(.144,.165,.162)*aisle*(.31+.69*pane);
   float lightY=v-look.y*1.51;
   float fixture=(1.-smoothstep(.011,.04,abs(lightY-.89)))*
     (1.-smoothstep(.32,.45,abs(fract((u-look.x*1.51)*.77)-.5)));
   if(forwardBay){
     float depth=(11.82-p.y)/max(.02,-view.y);
     vec2 hit=p.xz-depth*vec2(dot(view.xz,beam),dot(view.xz,boat.zw));
     vec2 panel=abs(mod(hit+vec2(.61,1.525),vec2(3.66,3.05))-vec2(.61,1.525));
     float soft=.055+.019*depth;
     fixture=(1.-smoothstep(.54-soft,.58+soft,panel.x))*
       (1.-smoothstep(.267-soft,.285+soft,panel.y))*
       (1.-smoothstep(4.,11.,depth))*(1.-smoothstep(9.2,9.76,abs(hit.x)))*
       (1.-smoothstep(30.3,30.9,abs(hit.y)));
   }
   interior+=vec3(.84,.703,.49)*fixture;
 }
 interior*=mix(.31,1.,upright)*(1.-.63*seating);
 // Watchkeeper behind the forward windscreen. The eye line and
 // shoulders shift together relative to the outer glazing.
 if(bridge&&!side&&p.z>32.){
   vec2 q=vec2(p.x-.74,v-.48)-look*.71;
   float head=length(q*vec2(8.,7.6));
   float coat=length((q+vec2(0.,.42))*vec2(3.36,3.3));
   float figure=1.-smoothstep(.86,1.08,min(head,coat));
   interior=mix(interior,vec3(.017,.028,.036),figure);
 }
 vec3 r=reflect(-view,normal);
 r.y+=.032*(pane-.5)+.006*sin(u*6.283);
 float coast=.051+.083*n(r.xz*9.)+.017*n(r.xz*136.);
 float clouds=n(r.xz*3./(.19+abs(r.y))+time*.006);
 vec3 horizon=mix(vec3(.25,.36,.42),vec3(.059,.131,.111),smoothstep(-.06,.01,r.y));
 vec3 env=mix(horizon,mix(vec3(.39,.56,.68),mist,clouds),smoothstep(coast-.014,coast+.014,r.y));
 // The glass sees the same evolving cloud bank as the Sound.
 vec4 sky=skyBank(r);
 env=mix(env,sky.rgb+(1.-sky.a)*vec3(.24,.428,.619),.79*smoothstep(.042,.25,r.y));
 float fresnel=.123+.79*pow(1.-incidence,4.);
 float proximity=1.-smoothstep(7.,19.,length(world-eye));
 float glimmer=n(vec2(floor(u+.5)+.5,side?8.5:11.5));
 env+=vec3(.091,.126,.136)*glimmer*smoothstep(-.45,.05,r.y);
 // A mix of open blinds and occupied seats changes transmission
 // between adjacent bays without changing the reflected skyline.
 float occupied=smoothstep(.54,.74,pane);
 float silhouette=length((vec2(bay,nearPlane.y-.52))*vec2(7.,8.));
 if(!bridge)interior*=1.-.74*occupied*(1.-smoothstep(.74,1.14,silhouette));
 interior+=vec3(.038,.063,.07)*pane+vec3(.174,.124,.066)*strip;
 // Uneven salt film softens the reflected sky above each lower seal.
 float residue=n(vec2(u*43.,v*3.1))*.41+n(vec2(u*14.,v*7.))*.59;
 env+=vec3(.21,.225,.214)*residue*exp(-3.4*abs(v-.07));
 float brow=1.-smoothstep(.68,1.1,v+max(0.,r.y)*.65);
 vec3 c=mix(interior,env,sqrt(fresnel)*(.69+.31*brow)*(.75+.47*pane));
 if(!bridge){
   // Vertical window reflections are mostly water in an elevated shot.
   // Broken shore light and gaps between seat backs keep the black glass
   // from reading as a row of opaque panels.
   float ripple=n(r.xz*72.+time*.27);
   float water=(1.-smoothstep(-.19,.018,r.y))*(.37+.63*ripple);
   if(r.y<-.035){
     vec2 hit=boat.xy+beam*p.x+boat.zw*p.z-r.xz*(p.y/r.y);
     vec2 slope=swellField(hit).yz;
     vec3 upRay=reflect(r,normalize(vec3(-slope.x,1.,-slope.y)));
     float sparkle=pow(max(0.,dot(upRay,sun)),68.);
     c+=water*(vec3(.12,.16,.17)*smoothstep(.01,.42,upRay.y)+
         vec3(.64,.48,.29)*sparkle);
   }
   float railReflection=1.-smoothstep(.012,.037,abs(v+r.y*1.34-.41));
   c+=vec3(.18,.19,.19)*railReflection*water;
   c+=vec3(.136,.184,.19)*water*(.54+.66*pane);
   c+=vec3(.17,.192,.194)*smoothstep(.34,.77,pane)*(.25+.75*daylight);
   c+=vec3(.23,.19,.118)*strip*upright;
 }
 c+=vec3(.95,.76,.55)*pow(max(0.,dot(sun,normalize(r))),138.)*brow;
 if(bridge){
   float post=abs(fract(u)-.5);
   c*=.65+.35*smoothstep(.0,.078,post);
   c+=vec3(.114,.154,.128)*smoothstep(.38,.91,pane)*(.48+.52*daylight);
 }
 if(bridge)c*=vec3(.83,.88,.91);
 else{
   float highSky=smoothstep(.09,.4,r.y);
   c=mix(c,c*.84+vec3(.106,.121,.13)+.12*highSky,.64*(1.-proximity));
   if(proximity>0.&&abs(p.z)>27.5){
     vec3 room=throughSalon(p,view);
     vec3 sheen=env+.08*residue;
     vec3 close=mix(room,sheen,.17+.66*fresnel);
     vec2 uv=vec2(u,v);
     float dust=n(uv*384.)*.58+n(uv*719.)*.42;
     float spots=smoothstep(.38,.78,n(uv*13.)*.6+n(uv*vec2(71.,9.))*.4);
     close+=vec3(.069,.071,.06)*spots*smoothstep(.71,.89,dust);
     c=mix(c,close,proximity);
   }
   float cover=(1.-smoothstep(3.96,5.1,abs(p.x)))*smoothstep(26.,27.47,abs(p.z));
   // The brow shades the room. Light reflected off the outer pane
   // remains visible below it at the waterline and from above.
   c*=1.-cover*(.076+.23*smoothstep(.52,1.,v));
   if(forwardBay){
     float shine=.066+.13*(1.-incidence)+.054*pane;
     vec3 wash=mix(vec3(.34,.46,.45),env,.68);
     c=mix(c,wash,shine+cover*.135);
   }
   // The lower lip catches the sky while the upper reveal casts
   // a narrow shadow onto the recessed glass at oblique angles.
   float lip=seal-dot(look,vec2(sign(fract(u+.5)-.5),sign(v-.5)))*.039;
   c*=.48+.52*smoothstep(.0,.097,lip);
   c*=.79+.31*pane+.14*daylight;
   c+=vec3(.082,.068,.042)*smoothstep(.71,.83,glimmer)*upright;
   c=mix(vec3(.022,.031,.029),c,smoothstep(.017-aa,.017+aa,seal));
   vec3 trim=vec3(.73,.76,.75)*(.78+.22*max(0.,dot(normal,sun)));
   c=mix(trim,c,smoothstep(-.016-aa,-.016+aa,seal));
   c+=vec3(.16)*(1.-smoothstep(.0,.019+aa,abs(seal+.026)))*step(v,.5);
 }
 return c;
}
`;
