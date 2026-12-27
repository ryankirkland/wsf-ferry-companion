// Trace the view through the terminal curtain wall. Fixed depth planes
// keep passengers and structural bays still behind passing mullions.
export const waitingRoom = `
vec3 hallWindow(vec3 pos,vec2 wall,float y,float height,vec3 sky,float shade){
 vec2 tangent=vec2(-wall.y,wall.x);
 vec3 sight=normalize(pos-eye);
 float cosine=max(.13,abs(dot(sight.xz,wall)));
 vec2 slope=vec2(dot(sight.xz,tangent),sight.y)/cosine;
 vec2 entry=vec2(dot(pos.xz,tangent),y+.5*height);
 bool east=pos.x>20000.;
 float span=east?5.77:5.8;
 vec2 rear=entry+slope*(east?14.:5.9);
 float gap=abs(fract(rear.x/1.45)-.5);
 float daylight=(1.-smoothstep(.435,.49,gap))*smoothstep(.36,.68,rear.y)*
   (1.-smoothstep(height-.65,height-.38,rear.y));
 vec3 room=mix(vec3(.31,.285,.231),vec3(1.07,1.12,1.08),daylight);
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
 float lintel=step(height-1.35,gate.y)*step(gate.y,height-.97);
 float board=step(.28,fract(gate.x/(span*2.)));
 room=mix(room,vec3(.07,.12,.14),lintel*board);
 vec2 post=entry+slope*(east?6.2:4.2);
 float pier=1.-smoothstep(.14,.22,abs(mod(post.x,span)-.5*span));
 room=mix(room,mix(vec3(.084,.09,.09),vec3(.54,.49,.39),step(.5,fract(post.x/span))),pier*step(0.,post.y)*step(post.y,height));
 // Rows of benches with breaks at the adjoining passenger gates.
 vec2 seat=entry+2.71*slope;
 float bench=step(.18,fract(seat.x/7.))*step(0.,seat.y)*(1.-smoothstep(.81,.93,seat.y));
 room=mix(room,vec3(.074,.121,.14),bench);
 for(int i=0;i<2;i++){
   vec2 person=entry+(i==0?3.62:1.56)*slope;
   float id=floor(person.x/.91);
   float seed=n(vec2(id+.5,(east?61.5:71.5)+float(i)));
   float pose=n(vec2(id+.5,91.5+float(i)));
   float head=1.42+.43*pose-(i==0&&seed<.74?.39:0.);
   float x=mod(person.x,.91)-.455+.21*(seed-.5);
   float lean=(pose-.5)*.14;
   float d=min(length(vec2(x+lean,person.y-head))-.124,
     length(vec2(x*.76,max(0.,abs(person.y-head+.56)-.26)))-.18);
   float figure=(1.-smoothstep(-.025,.047,d))*step(i==0?.48:.73,seed)*step(.16,fract(id*.071));
   room=mix(room,mix(vec3(.053,.078,.087),vec3(.53,.24,.11),step(.92,seed)),figure);
 }
 if(!east)room+=vec3(.14,.113,.07)*(.46+.54*daylight);
 float fresnel=.15+.68*pow(1.-cosine,3.);
 return mix(room*(.68+.18*shade),sky,fresnel);
}
`;
