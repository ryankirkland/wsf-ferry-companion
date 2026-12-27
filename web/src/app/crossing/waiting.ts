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
 vec3 room=mix(vec3(.31,.285,.231),vec3(.83,.86,.81),daylight);
 // Warm overhead baffles and recessed linear lights.
 if(slope.y>.01){
   float depth=(height-entry.y)/slope.y;
   float beam=abs(fract((entry.x+slope.x*depth)/span)-.5);
   float light=1.-smoothstep(.06,.17,abs(mod(depth,3.3)-1.65));
   vec3 roof=mix(vec3(.26,.213,.167),vec3(.66,.466,.29),smoothstep(.02,.055,beam));
   room=mix(room,roof+vec3(.66,.59,.47)*light,1.-smoothstep(east?12.:5.,east?14.:5.9,depth));
 }
 vec2 post=entry+slope*(east?6.2:4.2);
 float pier=1.-smoothstep(.14,.22,abs(mod(post.x,span)-.5*span));
 room=mix(room,vec3(.19,.201,.196),pier*step(0.,post.y)*step(post.y,height));
 // Rows of benches with breaks at the adjoining passenger gates.
 vec2 seat=entry+2.71*slope;
 float bench=step(.18,fract(seat.x/7.))*step(0.,seat.y)*(1.-smoothstep(.81,.93,seat.y));
 room=mix(room,vec3(.074,.121,.14),bench);
 vec2 person=entry+1.63*slope;
 float id=floor(person.x/.81);
 float seed=n(vec2(id+.5,east?61.5:71.5));
 float head=1.55+.29*seed;
 float x=mod(person.x,.81)-.405+.16*(seed-.5);
 float d=min(length(vec2(x,person.y-head))-.129,
   length(vec2(x*.71,max(0.,abs(person.y-head+.56)-.26)))-.19);
 float figure=(1.-smoothstep(-.025,.047,d))*step(.49,seed)*step(.16,fract(id*.071));
 room=mix(room,mix(vec3(.053,.078,.087),vec3(.53,.24,.11),step(.89,seed)),figure);
 float fresnel=.19+.68*pow(1.-cosine,3.);
 return mix(room*(.68+.18*shade),sky,fresnel);
}
`;
