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
   float pane=n(floor(p.xz*.6));
   vec3 reflected=reflect(-view,normal);
   float sky=smoothstep(-.32,.22,reflected.y);
   c=mix(vec3(.059,.124,.16),vec3(.47,.64,.71),.61*sky+.26*pane);
   c+=vec3(.082,.103,.11)*pow(1.-abs(dot(view,normal)),3.);
   c+=vec3(.65,.46,.3)*pow(max(0.,dot(sun,reflected)),34.);
 }
 float ao=.83+.17*smoothstep(0.,5.,y);
 if(x<10.6&&y<8.&&z<34.5)ao*=.27+.37*smoothstep(25.,34.5,z);
 if(y>9.16&&y<12.)ao*=.86+.14*smoothstep(0.,1.,12.-y);
 if(y<2.)ao*=.71+.29*smoothstep(-.1,.9,y);
 float wear=n(vec2(p.z+p.x,y)*vec2(3.,.35));
 if(material==${surface.shell}){
   float railLine=smoothstep(.025,.085,abs(y-5.34));
   c*=.76+.24*railLine;
   ao*=.93+.07*smoothstep(.1,.5,8.-y);
 }
 c*=ao*(.955+.055*wear);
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
  const mesh = kitsap(),
    vao = gl.createVertexArray(),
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
  return (apply: Apply, heave: number, shadow = false) => {
    const u = apply(shadow ? depth : use);
    gl.uniform1f(u.heave ?? null, heave);
    gl.uniform1i(u.lettering ?? null, 4);
    gl.bindVertexArray(vao);
    gl.drawArrays(gl.TRIANGLES, 0, mesh.length / 10);
    gl.bindVertexArray(null);
  };
}
