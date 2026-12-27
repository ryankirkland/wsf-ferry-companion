import { queue } from "./vehicle";
import { common } from "./ocean";
import type { Gpu } from "./gpu";
import type { Apply } from "./forest";
import { kitsap } from "./kitsap";
import { surface } from "./shipyard";

const vertex =
  common +
  `
layout(location=0) in vec3 position;
layout(location=1) in vec3 normal;
layout(location=2) in vec3 paint;
layout(location=3) in float kind;
uniform float heave;
uniform bool parked;
out vec3 world,localPoint,pigment,direction;
flat out int material;
void main(){
 material=int(kind);
 localPoint=position;
 vec3 p=position;
 if(material==${surface.flag}){
  float u=p.z+25.21;
  p.x+=u*.14*sin(u*5.-time*3.+p.y*.53);
  p.y-=u*(.17+.053*cos(u*4.-time*2.7));
 }
 mat2 basis=mat2(-boat.w,boat.z,boat.z,boat.w);
 world=vec3(boat.x,p.y+heave,boat.y);
 world.xz+=basis*p.xz;
 direction=normal;
 direction.xz=basis*normal.xz;
 pigment=paint;
 if(parked){
  const float rows[6]=float[6](-4574.2,-4532.6,-4480.6,-4470.2,-4433.8,-4423.4);
  float lane=rows[gl_InstanceID];
  world=vec3(21497.-p.z+mod(lane,4.),p.y+.56,lane+p.x);
  direction=vec3(-normal.z,normal.y,normal.x);
  localPoint.z=-36.;
 }
 gl_Position=project(world);
}`;

const shell = `
in vec3 localPoint;
flat in int material;
bool opening(){
 float station=abs(localPoint.z);
 float y=localPoint.y;
 if(material!=${surface.shell}||station>28.33|| (y>5.4&&abs(station-6.54)<1.03))return false;
 vec2 q=abs(vec2(mod(station+1.09,2.18)-1.09,abs(y-5.37)-1.16))-vec2(.8,.54);
 return length(max(q,0.))<.16;
}
`;
const fragment =
  common +
  shell +
  `
in vec3 pigment,world,direction;
uniform sampler2D lettering;
out vec4 color;
void main(){
 if(world.y<-.2||opening())discard;
 vec3 p=localPoint;
 float z=abs(p.z),x=abs(p.x),y=p.y;
 vec3 view=normalize(eye-world);
 vec3 normal=direction;
 float facing=max(0.,dot(normal,sun));
 vec3 c=pigment;
 if(material==${surface.name}||material==${surface.operator}){
   bool side=material==${surface.operator};
   float u=side?(p.z*sign(p.x)/16.):(-p.x*sign(p.z)/5.);
   float v=side?(y-8.37)/.78:(y-13.39)/1.06;
   if(!side&&x>11.){u=(p.z-sign(p.z)*32.)*sign(p.x)/5.66;v=(y-6.57)/1.16;}
   float ink=texture(lettering,vec2(.5+u,(side?.75:.25)-v*.5)).r;
   c=mix(vec3(.012,.125,.099),c,ink);
 }else if(material==${surface.funnel}&&x>3.9){
   vec2 q=vec2(p.z,y-14.56);
   if(length(q)<1.03){
    c=vec3(.008,.29,.169);
    if(abs(q.x)<.79&&abs(q.y-.13*sin(q.x*4.))<.092)c=vec3(.93);
   }
 }else if(material==${surface.flag}){
   vec2 uv=vec2((p.z+25.21)/2.608,(21.14-y)/1.33);
   c=uv.x<.43&&uv.y<.54?vec3(.067,.13,.23):mix(vec3(.66,.072,.08),vec3(.96),mod(floor(uv.y*13.),2.));
 }else if(material==${surface.glass}){
   bool bridge=y>14.;
   bool salon=y>9.&&y<12.;
   float pane=n(floor(vec2(p.x,p.z)*.58+19.));
   vec3 reflected=reflect(-view,normal);
   float r=reflected.y+.028*(pane-.5);
   float horizon=.044+.083*n(reflected.xz*9.)+.011*n(reflected.xz*170.);
   float sky=smoothstep(horizon-.014,horizon+.014,r);
   float clouds=n(reflected.xz*3./(.19+abs(r))+time*.006);
   vec3 coastColor=mix(vec3(.23,.34,.39),vec3(.065,.119,.119),smoothstep(-.08,.01,r));
   vec3 environment=mix(coastColor,mix(vec3(.41,.57,.69),mist,clouds),sky);
   float fresnel=.13+.74*pow(1.-abs(dot(view,normal)),4.);
   float v=bridge?(y-15.)/1.33:(y-10.125)/1.37;
   float u=x>9.8&&salon?p.z/1.83:p.x/1.73;
   float frame=min(min(v,1.-v),.45-abs(fract(u+.5)-.5));
   vec3 room=vec3(.019,.048,.057);
   if(bridge||salon){
    float through=smoothstep(.2,.28,v)*(1.-smoothstep(.71,.86,v));
    through*=step(.12,fract(u+view.x*2.+view.z*1.5));
    room+=vec3(.09,.143,.153)*through*(.34+pane);
    room+=vec3(.18,.136,.083)*smoothstep(.68,.93,pane)*through;
   }
   c=mix(room,environment,sqrt(fresnel));
   if(salon)c*=.42+.58*smoothstep(.008,.045,frame);
   c+=vec3(.89,.68,.44)*pow(max(0.,dot(sun,reflected)),85.);
   color=vec4(fog(c,length(world-eye)),1.);return;
 }
 float ao=.83+.17*smoothstep(0.,5.,y);
 if(x<10.6&&y<8.&&z<34.5)ao*=.49+.32*smoothstep(25.,34.5,z);
 if(y>9.16&&y<12.)ao*=.86+.14*smoothstep(0.,1.,12.-y);
 if(y<2.)ao*=.71+.29*smoothstep(-.1,.9,y);
 if(y<2.98&&y>2.81){
   float lanes=abs(fract((x-3.43)/2.21+.5)-.5);
   ao*=1.-.64*(1.-smoothstep(.18,.63,lanes))*smoothstep(2.,3.,x)*(1.-smoothstep(42.,45.,z));
 }
 if(y>9.23&&y<10.4&&z>33.6){
    float scuff=n(p.xy*42.)*.55+n(p.xy*9.)*.45;
    c*=.87+.24*scuff;
    c+=vec3(.15,.16,.18)*pow(abs(normal.y),6.);
 }
 float wear=n(vec2(p.z+p.x,y)*vec2(3.,.35));
 if(material==${surface.shell}){
   float railLine=smoothstep(.025,.085,abs(y-5.34));
   c*=.76+.24*railLine;
   float seam=abs(fract((p.z+.3)/4.36)-.5);
   c*=.94+.06*smoothstep(.002,.023,seam);
   c*=.912+.09*smoothstep(.13,.92,wear);
   float stain=pow(n(vec2(p.z*9.,y*.36)),4.)*smoothstep(3.,7.,y);
   c-=vec3(.075,.096,.12)*stain;
   ao*=.93+.07*smoothstep(.1,.5,8.-y);
 }
 c*=ao*(.938+.074*wear);
 if(y>2.92&&y<4.96&&z>32.&&z<40.&&x<10.35){
   c+=vec3(.08,.103,.107)*max(0.,normal.y)*smoothstep(3.32,4.23,y);
   c*=.48+.52*smoothstep(3.,3.65,y);
 }
 if(y<2.75)c*=.83+.22*n(p.xz*3.7+y*.39);
 float lit=sunshine(world);
 c*=vec3(.678,.735,.781)*(.93+.15*normal.y)+vec3(.56,.467,.346)*facing*lit;
 float spec=pow(max(0.,dot(normal,normalize(sun+view))),44.);
 c+=vec3(.32,.27,.2)*spec*lit;
 color=vec4(fog(c,length(world-eye)),1.);
}`;

// Rasterize type locally so the name stays sharp at close range.
function markings(gl: WebGL2RenderingContext, device: Gpu) {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 384;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "white";
  ctx.fillRect(0, 0, 1024, 384);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "black";
  ctx.font = "bold 164px sans-serif";
  ctx.fillText("K I T S A P", 512, 99, 920);
  ctx.font = "bold 76px sans-serif";
  ctx.save();
  ctx.scale(1, 2.2);
  ctx.fillText("WASHINGTON STATE FERRIES", 512, 291 / 2.2, 990);
  ctx.restore();
  const texture = gl.createTexture();
  gl.activeTexture(gl.TEXTURE4);
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, canvas);
  gl.generateMipmap(gl.TEXTURE_2D);
  device.cleanup.push(() => gl.deleteTexture(texture));
}

export function ferry(gl: WebGL2RenderingContext, device: Gpu) {
  const depth = device.program(
    vertex,
    `#version 300 es
 precision highp float;
 ${shell}
 void main(){if(opening())discard;}`,
  );
  const use = device.program(vertex, fragment);
  const vessel = kitsap(),
    cars = queue();
  const mesh = new Float32Array(vessel.length + cars.length);
  mesh.set(vessel);
  mesh.set(cars, vessel.length);
  const vao = gl.createVertexArray(),
    buffer = gl.createBuffer();
  gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, mesh, gl.STATIC_DRAW);
  for (let i = 0; i < 4; i++) {
    gl.vertexAttribPointer(i, i === 3 ? 1 : 3, gl.FLOAT, false, 40, i * 12);
    gl.enableVertexAttribArray(i);
  }
  gl.bindVertexArray(null);
  markings(gl, device);
  device.cleanup.push(() => {
    gl.deleteVertexArray(vao);
    gl.deleteBuffer(buffer);
  });
  return (apply: Apply, heave: number, shadow = false, nearSeattle = false) => {
    const u = apply(shadow ? depth : use);
    gl.uniform1f(u.heave ?? null, heave);
    gl.uniform1i(u.lettering ?? null, 4);
    gl.bindVertexArray(vao);
    gl.uniform1i(u.parked ?? null, 0);
    gl.drawArrays(gl.TRIANGLES, 0, vessel.length / 10);
    if (nearSeattle) {
      gl.uniform1i(u.parked ?? null, 1);
      gl.drawArraysInstanced(
        gl.TRIANGLES,
        vessel.length / 10,
        cars.length / 10,
        6,
      );
    }
    gl.bindVertexArray(null);
  };
}
