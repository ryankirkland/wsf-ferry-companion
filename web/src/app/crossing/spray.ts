import { jetStation } from "./jetStation";
import { common } from "./ocean";
import type { Gpu } from "./gpu";
import type { Apply } from "./forest";

// Reconstruct short-lived droplets directly from time. No particle state
// survives a seek, and a paused camera can still inspect the same crest.
const vertex =
  common +
  jetStation +
  `
uniform float projectionScale;
out float opacity;
out vec2 streak;
out float cloud;
float randomValue(float seed){
 return n(vec2(mod(seed,256.),floor(seed/256.))+.5);
}
void main(){
 cloud=0.;
 // Park jets use IDs above the hull spray. Sample pressure at
 // release so falling droplets continue when the pump slows down.
 if(gl_VertexID>=10240){
   int index=gl_VertexID-10240;
   float i=float(index);
   float head=float(index/3072);
   float seed=randomValue(i);
   float age=2.55*fract(time/2.55+randomValue(i+8192.));
   float pressure=.5+.5*sin((time-age)*.89+head*1.38);
   float speedUp=3.91+5.13*smoothstep(.11,.92,pressure);
   float velocity=speedUp*(.72+.36*seed);
   float dy=age*(velocity-4.905*age);
   float a=randomValue(i+16384.)*6.2831853;
   float radius=randomValue(i+24576.);
   vec2 offset=vec2(cos(a),sin(a))*(.73*sqrt(radius)+age*(.18+radius*.35));
   // A portion of the water spills over the lip and follows the
   // widening sides. Accelerate until it reaches the basin surface.
   bool film=index%5==0;
   if(film){
     float drop=fract(age/1.275);
     float fraction=drop*(.17+.83*drop);
     dy=-3.8*fraction;
     vec2 radii=mix(vec2(.86,1.27),vec2(1.44,2.27),fraction);
     offset=mat2(14.,12.,-12.,14.)*(vec2(cos(a),sin(a))*(radii+.03+.15*radius))/sqrt(340.);
   }
   vec2 p=vec2(-52.-12.*head,42.+14.*head)+offset;
   gl_Position=project(vec3(p.x,7.17+dy,p.y));
   // Fine mist scatters beyond the near-vertical water strands.
   // Broader, fainter particles overlap at the top of the plume.
   float mist=smoothstep(.61,.85,radius);
   float size=(.31+.18*radius+.83*mist)*projectionScale/max(1.,gl_Position.w);
   gl_PointSize=clamp(size,1.,25.);
   streak=normalize(vec2(.08+.45*mist,9.81*age-velocity));
   opacity=smoothstep(-3.78,-2.92,dy)*min(1.,size)*(.101+.18*seed)*(1.-.84*mist);
   if(film){
     streak=vec2(0.,1.);
     opacity=.026+.092*seed;
     gl_PointSize=clamp(.29*projectionScale/max(1.,gl_Position.w),1.,12.);
   }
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
 #ifdef PASSENGER
 bool stern=i>=4032.;
 #else
 bool stern=i>3199.;
 #endif
 float force=smoothstep(1.,7.6,speed);
 #ifdef PASSENGER
 // Emit in metres from individual outlets, including the two jets
 // in each foil boat hull. Spread droplets on both flanks rather
 // than translating every launch outward at the same speed.
 float axis=8.64*hullScale.x;
 float station,across,rise;
 float gust=n(vec2((time-age)*2.63,side*17.+floor(3.*u)));
 float burst=.67*gust+.33*randomValue(mod(i+birth*73.,65536.));
 if(stern){
   float pair=hullScale.y<.26?.34:0.;
   float offset=gl_VertexID%4<2?-pair:pair;
   // Keep most of the mist inside the rolling jet. Only small
   // droplets escape the lip and those lose upward speed quickly.
   float kick=(u-.5)*(.61+age*(4.32+3.8*gust))*force;
   across=axis+offset+kick-age*(pair>0.?.71:2.21);
   station=-50.*hullScale.y+jetInset()-.09-age*speed*(.42+.85*seed*seed+.25*gust);
   // Inboard bursts lift some drops above the collapsing plumes.
   float mistKick=smoothstep(.54,.82,seed)*smoothstep(.29,.67,burst);
   if(pair==0.){
     // A short, near-vertical fan at the inboard edge breaks into
     // ballistic spray. Different launch ages keep the lips ragged.
     float fan=(1.-smoothstep(.38,.56,seed))*(.35+.65*gust);
     station-=age*speed*.37*fan;
     across-=fan*(.62+.57*age);
     mistKick+=fan*(.27+.44*u);
   }
   across-=mistKick*(.25+age*1.56);
   float launch=(1.32+2.66*v+(pair>0.?0.:1.24*burst)+2.25*mistKick)*force*(.73+.52*burst);
   rise=.16+.22*burst+age*(launch-4.905*age);
   // Entrained air breaks out along the inboard lip. Reuse a
   // quarter of the drops, or three eighths on the four-outlet
   // foil boats. Use full groups of four to balance both sides.
   if(pair==0.&&gl_VertexID%16>=12){
     // A short fraction of the flow climbs a collapsing crest. The
     // pulse is shared by one fan and sampled at release, not each frame.
     float pocket=n(vec2((time-age)*4.3,side*7.));
     float impulse=(2.76+2.06*pocket+1.57*v)*force;
     across=axis-.34+kick*.94-age*(1.22+.64*pocket);
     station=-50.*hullScale.y-.19-speed*(.062+.57*age+.121*gust);
     rise=.21+age*(impulse-4.905*age);
   }
   if(gl_VertexID%16<4||(pair>0.&&gl_VertexID%32<8)){
     cloud=1.;
     float pulse=n(vec2((time-age)*5.1,side*21.));
     float lift=pair>0.?2.97:3.14+1.36*gust;
     across=axis+offset-(pair>0.?.2:1.05)+kick*1.15-age*.75;
     station=-50.*hullScale.y+jetInset()-.1-age*speed*(.74+.65*seed);
     if(pair==0.)station-=speed*(.22+.134*gust);
     rise=.24+age*(lift*(.49+.5*pulse+.48*v)*force-4.905*age);
   }
 }else{
   // Keep the short, lateral fan aft of the stem. The launching
   // crests break at different instants on the two demi-hulls.
   // Spray peels off the after quarter as the lifting foils unload.
   bool skirt=hullScale.y<.26&&gl_VertexID%4<2;
   float drift=fract(u+.618034*i);
   float run=hullScale.y<.26?(skirt?13.2+7.1*drift:4.9+12.4*u):.23+4.27*drift*drift;
   bool bowFan=hullScale.x<.35&&hullScale.y<.26&&!skirt&&gl_VertexID%8<4;
   if(bowFan)run=1.84+3.6*drift+.53*gust;
   float stem=50.*hullScale.y-(hullScale.y<.26?.8:1.32);
   float knuckle=2.92*hullScale.x*(1.-exp(-run*.168/hullScale.y));
   float launch=(.84+3.03*v*v)*force*(.51+.69*burst);
   rise=.16+.32*burst+age*(launch-4.905*age);
   station=stem-run-age*speed*(.43+.35*seed);
   if(hullScale.y<.26){
     rise*=.53*smoothstep(4.,10.,run);
     if(skirt){
       float pressure=smoothstep(12.,19.,run);
       // Fine ballistic streaks interleave with the continuous foam.
       // The density peak is at the water, well below the hull lettering.
       rise=.117+age*((1.24+1.73*v+.54*pressure)*force-4.905*age);
       station=stem-run-age*speed*.72;
     }
     across=axis+knuckle+age*(1.4+seed*3.7)*force;
     if(skirt)across=axis+knuckle+.074+age*(.51+seed*1.38)*force;
     // The fine cap rolls over behind the stem. Reuse droplets from
     // the midship sheet, preserving the particle count on mobile.
     if(bowFan){
       float toss=(1.14+1.31*v+.72*burst)*force;
       rise=.089+age*(toss-4.905*age);
       station=stem-run-age*speed*.62;
       across=axis+knuckle+.124+age*(.68+seed*1.94)*force;
     }
   }else across=axis+knuckle+.13+run*.22+age*(1.6+seed*4.4)*force;
 }
 #else
 float station=stern?-48.3-u*9.:50.27-11.*u*u;
 float across=stern?2.33+v*3.91:8.45+max(0.,48.-station)*.49;
 if(!stern&&station>48.)across-=pow((station-48.)*.44,3.)*v*8.;
 vec2 start=vec2(across,station);
 float burst=n(start*.47+birth*.29);
 float launch=stern?(.38+.59*burst):(.24+burst*.32);
 float rise=launch*force+age*((.72+2.45*v)*force-4.905*age);
 station*=hullScale.y;
 across*=hullScale.x;
 station-=age*speed*(stern?1.2:.73);
 across+=age*(.77+u*1.27)*force;
 #endif
 vec2 p=boat.xy+boat.zw*station+vec2(-boat.w,boat.z)*(side*across);
 vec3 pos=vec3(p.x,rise,p.y);
 gl_Position=project(pos);
 float size=(.012+.049*seed)*projectionScale/max(1.,gl_Position.w);
 #ifdef PASSENGER
 // Large isolated sprites read as snow, particularly in a low
 // stern view. Blend a soft base into the water and taper the tips.
 float mist=1.-smoothstep(.37,.94,rise);
 size*=stern?(hullScale.y<.26?1.09+1.88*mist:1.91+2.08*mist):(hullScale.y<.26?1.53:1.78);
 if(stern&&hullScale.y>=.26&&gl_VertexID%16>=12)size*=1.66;
 if(stern&&hullScale.y>.38&&hullScale.x<.477&&gl_VertexID%16>=12){
   cloud=.78;
   size=max(size,(.067+.18*v)*projectionScale/max(1.,gl_Position.w));
 }else if(cloud>.5)size=((hullScale.y<.26?.215:.145)+.184*u)*projectionScale/max(1.,gl_Position.w);
 #endif
 gl_PointSize=clamp(size,1.,8.+cloud*14.);
 streak=normalize(vec2(dot(right.xz,boat.zw)*speed,.3+9.81*age-2.45*v));
 opacity=smoothstep(.11,.48,rise)*force*min(1.,size)*(.09+.39*burst+float(stern)*.17)*sin(phase*3.14159);
 #ifdef PASSENGER
 opacity*=stern?1.06+.42*mist:1.28;
 if(cloud>.5)opacity*=(hullScale.y<.26?.51:.34)*smoothstep(.06,.24,age);
 if(stern&&hullScale.y>=.26)opacity*=smoothstep(.64,2.26,-station-50.*hullScale.y);
 #endif
}`;
const fragment = `#version 300 es
precision highp float;
in float opacity;
in vec2 streak;
in float cloud;
out vec4 color;
void main(){
 vec2 q=gl_PointCoord-.5;
 float d=length(vec2(dot(q,streak),dot(q,vec2(-streak.y,streak.x))*(1.86-.86*cloud)));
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
    if (park) gl.drawArrays(gl.POINTS, 10240, 5 * 3072);
    gl.depthMask(true);
    gl.disable(gl.BLEND);
  };
}
