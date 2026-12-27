import { common } from "./ocean";
import type { Gpu } from "./gpu";
import type { Apply } from "./forest";

// Reconstruct short-lived droplets directly from time. No particle state
// survives a seek, and a paused camera can still inspect the same crest.
const vertex =
  common +
  `
uniform float projectionScale;
out float opacity;
out vec2 streak;
float randomValue(float seed){
 return n(vec2(mod(seed,256.),floor(seed/256.))+.5);
}
void main(){
 // Park jets use IDs above the hull spray. Sample pressure at
 // release so falling droplets continue when the pump slows down.
 if(gl_VertexID>=10240){
   int index=gl_VertexID-10240;
   float i=float(index);
   float head=float(index/1536);
   float seed=randomValue(i);
   float age=2.55*fract(time/2.55+randomValue(i+8192.));
   float pressure=.5+.5*sin((time-age)*.89+head*1.38);
   float speedUp=3.1+5.87*smoothstep(.06,.91,pressure);
   float velocity=speedUp*(.72+.36*seed);
   float dy=age*(velocity-4.905*age);
   float a=randomValue(i+16384.)*6.2831853;
   float radius=randomValue(i+24576.);
   vec2 offset=vec2(cos(a),sin(a))*(.47*sqrt(radius)+age*(.24+radius*.51));
   vec2 p=vec2(-52.-12.*head,42.+14.*head)+offset;
   gl_Position=project(vec3(p.x,7.17+dy,p.y));
   float size=(.21+.33*radius)*projectionScale/max(1.,gl_Position.w);
   gl_PointSize=clamp(size,1.,25.);
   streak=normalize(vec2(.33,9.81*age-velocity));
   opacity=smoothstep(-3.78,-2.92,dy)*min(1.,size)*(.105+.23*seed);
   return;
 }
 float i=float(gl_VertexID);
 float seed=randomValue(i);
 float cycle=time*(1.32+seed*.91)+randomValue(i+10240.);
 float birth=floor(cycle);
 float u=randomValue(mod(i+birth*153.,65536.));
 float v=randomValue(mod(i*3.+birth*31.,65536.));
 float phase=fract(cycle);
 float age=phase/(1.32+seed*.91);
 float side=gl_VertexID%2==0?1.:-1.;
 bool stern=i>3199.;
 float force=smoothstep(1.,7.6,speed);
 float station=stern?-48.3-u*9.:50.27-11.*u*u;
 float across=stern?2.33+v*3.91:8.45+max(0.,48.-station)*.49;
 if(!stern&&station>48.)across-=pow((station-48.)*.44,3.)*v*8.;
 vec2 start=vec2(across,station);
 float burst=n(start*.47+birth*.29);
 float launch=stern?(.38+.59*burst):(.24+burst*.32);
 float rise=launch*force+age*((.72+2.45*v)*force-4.905*age);
 station-=age*speed*(stern?1.2:.73);
 across+=age*(.77+u*1.27)*force;
 vec2 p=boat.xy+boat.zw*station+vec2(-boat.w,boat.z)*(side*across);
 vec3 pos=vec3(p.x,rise,p.y);
 gl_Position=project(pos);
 float size=(.012+.049*seed)*projectionScale/max(1.,gl_Position.w);
 gl_PointSize=clamp(size,1.,8.);
 streak=normalize(vec2(dot(right.xz,boat.zw)*speed,.3+9.81*age-2.45*v));
 opacity=smoothstep(.11,.48,rise)*force*min(1.,size)*(.09+.39*burst+float(stern)*.17)*sin(phase*3.14159);
}`;
const fragment = `#version 300 es
precision highp float;
in float opacity;
in vec2 streak;
out vec4 color;
void main(){
 vec2 q=gl_PointCoord-.5;
 float d=length(vec2(dot(q,streak),dot(q,vec2(-streak.y,streak.x))*1.86));
 color=vec4(.898,.959,.963,opacity*(1.-smoothstep(.08,.5,d)));
}`;
export function spray(gl: WebGL2RenderingContext, device: Gpu) {
  const use = device.program(vertex, fragment);
  return (apply: Apply, scale: number, hull: boolean, park: boolean) => {
    const u = apply(use);
    gl.uniform1f(u.projectionScale!, scale);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.depthMask(false);
    if (hull) gl.drawArrays(gl.POINTS, 0, 10240);
    if (park) gl.drawArrays(gl.POINTS, 10240, 5 * 1536);
    gl.depthMask(true);
    gl.disable(gl.BLEND);
  };
}
