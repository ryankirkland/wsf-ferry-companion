export const common = `#version 300 es
precision highp float;
uniform vec3 eye,right,up,forward;
uniform vec2 lens;
uniform float time;
uniform sampler2D noiseMap, coast, mirror;
uniform vec4 boat;
const vec3 sun=vec3(.79,.325,-.519);
const vec3 mist=vec3(.744,.805,.835);
float n(vec2 p){return textureLod(noiseMap,p/256.,0.).r;}
float shore(vec2 p){return (textureLod(coast,(p+vec2(4000,14000))/vec2(32000,24000),0.).r*255.-64.)*5.;}
// Shorter blue wavelengths attenuate faster along the sight line.
// Blend distant surfaces toward the same horizon value as the foothills.
vec3 fog(vec3 c,float d){
 vec3 transmittance=exp(-d*vec3(.000127,.000146,.000165));
 return mix(vec3(.607,.689,.749),c,transmittance);
}
vec4 project(vec3 p){
 vec3 a=p-eye;
 float d=dot(a,forward);
 return vec4(vec2(dot(a,right),dot(a,up))/lens,d*1.00002-.4,d);
}
`;
export const plane =
  common +
  `
out vec2 uv;
void main(){
 uv=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
 gl_Position=vec4(uv*2.-1.,1.,1.);
}`;
export const ocean =
  common +
  `
in vec2 uv;
out vec4 color;
float cloud(vec2 p){
 float a=.52,v=0.;
 for(int i=0;i<7;i++){
 v+=n(p)*a;
 p=mat2(1.64,1.24,-1.24,1.64)*p;
 a*=.52;
 }
 return v;
}
vec3 sky(vec3 r){
 float l=max(0.,dot(r,sun));
 float h=max(.001,r.y);
 vec3 c=mix(mist,vec3(.29,.49,.68),1.-exp(-h*3.2));
 vec2 p=r.xz*1.35/(h+.065)+time*.006;
 float f=cloud(p);
 float light=cloud(p+sun.xz*.23);
 vec3 vapor=mix(vec3(1.,.976,.912),vec3(.51,.57,.635),smoothstep(.42,.84,f*.58+light*.42));
 vapor+=clamp((light-f)*.7,-.06,.08);
 c=mix(c,vapor,smoothstep(.29,.58,f)*smoothstep(.015,.17,h));
 c+=vec3(1.,.83,.62)*(.23*pow(l,10.)+.5*pow(l,180.)+2.*pow(l,1800.))*(1.-smoothstep(.44,.68,f));
 for(int i=0;i<3;i++){
 float j=float(i);
 float ridge=(cloud(r.xz*14.+j*30.)-.22)*(.13-j*.034);
 c=mix(c,mix(mist,vec3(.39,.51,.61),.12+j*.10),1.-smoothstep(ridge-.001,ridge+.001,h));
 }
 return c;
}
// Advected, rotated wave bands. Filter subpixel capillary waves at grazing angles.
vec2 slope(vec2 p,float t,float d){
 vec2 g=vec2(0.);
 float a=.114;
 for(int i=0;i<6;i++){
 vec2 q=(p+vec2(t,.34*t))/256.;
 float lod=max(0.,log2(d*.0016));
 vec2 b=vec2(textureLod(noiseMap,q,lod).r,textureLod(noiseMap,q+.41,lod).r)-.5;
 g+=a*b;
 p=mat2(1.79,1.72,-1.72,1.79)*p;
 t*=1.57; d*=2.49;a*=.89;
 }
 return g;
}
void main(){
 vec3 r=normalize(forward+right*lens.x*(uv.x*2.-1.)+up*lens.y*(uv.y*2.-1.));
 float d=-eye.y/min(-.000001,r.y);
 vec3 c;
 if(r.y>=0.||d>18000.){
  c=sky(r);
  gl_FragDepth=1.;
 }else{
  vec3 hit=eye+d*r;
  // Solve the ray against long swells before adding the finer normal bands.
  float nearWeight=1.-smoothstep(45.,240.,d);
  if(nearWeight>0.){
   vec2 k=hit.xz;
   float swell=.087*sin(dot(k,vec2(.49,.24))+time*2.33)+.045*sin(dot(k,vec2(.73,-.54))+time*2.98);
   d+=swell*nearWeight/r.y;
   hit=eye+d*r;
  }
  vec2 p=hit.xz;
  vec4 clip=project(hit);
  gl_FragDepth=min(1.,clip.z/clip.w*.5+.5);
  vec2 g=slope(p*vec2(.72,.28),time*.88,d);
  g+=vec2(.032,.019)*sin(p.x*1.65+p.y*.58+time*3.5+8.*n(p*.23))*(1.-smoothstep(65.,210.,d));
  g-=nearWeight*(vec2(.043,.021)*cos(dot(p,vec2(.49,.24))+time*2.33)+vec2(.033,-.024)*cos(dot(p,vec2(.73,-.54))+time*2.98));
  vec2 rel=p-boat.xy;
  vec2 hull=abs(vec2(dot(rel,boat.zw),dot(rel,vec2(-boat.w,boat.z))));
  float clearance=max(hull.x-50.,hull.y-12.+.31*max(0.,hull.x-35.));
  vec3 normal=normalize(vec3(g.x,1.,g.y));
  vec3 refl=reflect(r,normal);
  float fres=.024+.976*pow(1.-clamp(dot(normal,-r),0.,1.),5.);
  vec3 reflected=mix(mist,vec3(.4,.57,.69),smoothstep(0.,.7,refl.y));
  vec2 skyPoint=refl.xz*1.35/(max(.015,refl.y)+.065)+time*.006;
  reflected+=.14*(n(skyPoint)-.5)*smoothstep(.05,.4,refl.y);
  vec4 land=texture(mirror,uv+g*vec2(.042,.19));
  reflected=reflected*(1.-land.a)+land.rgb;
  float shallow=smoothstep(-37.,2.,shore(p));
  vec3 body=mix(vec3(.075,.2,.238),vec3(.26,.405,.373),shallow);
  body*=.77+.4*n(p*.009+time*.016);
  c=mix(body,reflected,.18+.82*fres);
  float glint=max(0.,dot(refl,sun));
  c+=vec3(1.,.87,.68)*(.31*pow(glint,68.)+3.*pow(glint,1600.));
  float surf=shore(p)+n(p*.3)*3.+sin(time*1.4+p.x*.45);
  c=mix(c,vec3(.76,.8,.78),smoothstep(-6.,1.,surf)*n(p*.97+time*.4));
  c*=.57+.43*smoothstep(-2.,13.,clearance);
  c=fog(c,d*.62);
 }
 color=vec4(c*(1.-.16*dot(uv-.5,uv-.5)),1.);
}`;
