import { olympics } from "./olympics";
import { basinShelter } from "./basin";
import { roofProjection, canyonLight } from "./skyline";
import { sunProjection, lighting } from "./sunlight";
export const common = `#version 300 es
precision highp float;
uniform vec3 eye,right,up,forward;
uniform vec2 lens;
uniform float time,speed,clipNear;
uniform sampler2D noiseMap, mirror;
#ifdef TILED_COAST
uniform highp sampler2DArray coast;
#else
uniform sampler2D coast;
#endif
uniform vec4 boat;
uniform vec2 hullScale;
uniform sampler2D skyTexture;
vec4 skyBank(vec3 r){
 float az=atan(r.z,r.x+.000001)*.159154943;
 float elevation=asin(clamp(r.y,0.,1.))*.63661977;
 // Drift the distant bank continuously around the horizon. Use
 // the same angular offset for the water and direct views.
 vec2 uv=vec2(az+time*.000047,elevation);
 return textureLod(skyTexture,uv,0.)*smoothstep(.04,.19,r.y);
}

${sunProjection}
${lighting}
const vec3 mist=vec3(.744,.805,.835);
float n(vec2 p){return textureLod(noiseMap,p/256.,0.).r;}
float shore(vec2 p){
 #ifdef NORTH_SOUND
 vec2 uv=(p+vec2(4000,29000))/vec2(32000,30000);
 #else
 vec2 uv=(p+vec2(4000,14000))/vec2(32000,24000);
 #endif
#ifdef TILED_COAST
 vec2 pixel=uv*vec2(6400,4800);
 vec2 tile=step(vec2(3200,2400),pixel);
 vec3 coord=vec3((pixel-tile*vec2(3199,2399))/vec2(3201,2401),tile.x+tile.y*2.);
#else
 vec2 coord=uv;
#endif
 return (textureLod(coast,coord,0.).r*255.-64.)*5.;
}
#ifdef NORTH_SOUND
// Pontoon axes, centered on the gate. Leave a clear bay for the
// boarding plate between the two adjacent ferry-side fenders.
const mat2 kingBasis=mat2(.276670,.960965,-.960965,.276670);
vec2 kingLocal(vec2 p){
 return transpose(kingBasis)*(p-vec2(9749.41,-25791.14))-vec2(20.,11.4);
}
// Match kingstonPier's two angled boardwalk runs and straight
// waiting room. Return station from the first pile and lateral offset.
vec2 kingWalk(vec2 p,out mat2 basis,out vec4 row){
 vec2 q=kingLocal(p)+vec2(20.,11.4);
 if(q.x> -95.){
   basis=kingBasis;
   row=vec4(12.,5.,1.98,.325);
   // The seaward pile is at -53 + 19. Indices increase shoreward.
   return q-vec2(-34.,12.);
 }
 bool inland=q.x< -201.;
 vec2 axis=inland?vec2(.990830,-.135113):vec2(.801812,-.597577);
 mat2 turn=mat2(axis,vec2(-axis.y,axis.x));
 basis=kingBasis*turn;
 row=vec4(8.,inland?8.:16.,1.48,.23);
 return transpose(turn)*(q-(inland?vec2(-201.,91.):vec2(-95.,12.)))+vec2(2.,0.);
}
vec2 kingFender(vec2 q){
 float bay=clamp(round(q.x/3.8),-5.,5.);
 if(q.y<0.&&bay==0.)bay=q.x<0.?-1.:1.;
 return q-vec2(bay*3.8,sign(q.y)*4.95);
}
#endif
#ifdef SOUTHWORTH
// Offset from the nearest guide pile, in world metres. Match the two
// rows and rubbing faces in guides.ts without a per-pixel loop.
vec2 southworthPile(vec2 p){
 #ifdef WESTERN_RAMP
 vec2 axis=WESTERN_AXIS;
 #else
 vec2 axis=all(equal(SOUTHWORTH,PORT_A))?AXIS_A:AXIS_B;
 #endif
 mat2 basis=mat2(axis,vec2(-axis.y,axis.x));
 vec2 q=transpose(basis)*(p-SOUTHWORTH);
 // Under the waiting room follow each bent, including the outside
 // corner where the timber meets open water.
 if(abs(q.x+50.)<12.&&abs(q.y-19.5)<11.){
   vec2 start=q-vec2(-59.,11.);
   vec2 pitch=vec2(3.,3.4);
   return basis*(start-pitch*clamp(round(start/pitch),vec2(0.),vec2(6.,5.)));
 }
 float side=sign(q.y);
 q.y=abs(q.y);
 if(q.x< -17.||q.x>108.||q.y<5.||q.y>25.)return vec2(200.);
 vec2 delta=vec2(200.);
 if(q.x<7.){
   vec2 stepUV=vec2(1.8,1.1);
   vec2 start=q-vec2(-14.,9.25);
   delta=start-stepUV*clamp(round(dot(start,stepUV)/dot(stepUV,stepUV)),0.,10.);
   vec2 pad=delta-vec2(.49,-.8);
   if(dot(pad,pad)<dot(delta,delta))delta=pad;
 }
 if(q.x>1.){
   float center=q.x<33.?12.:(q.x<78.?54.:102.);
   float halfBays=q.x<33.?2.5:(q.x<78.?1.5:1.);
   float bay=(q.x-center)/3.1+halfBays;
   vec2 post=vec2((bay-clamp(round(bay),0.,2.*halfBays))*3.1,
                  q.y-(q.y<20.5?19.02:21.98));
   vec2 pad=vec2((bay-clamp(round(bay*2.)*.5,0.,2.*halfBays))*3.1,q.y-17.66);
   if(dot(post,post)<dot(delta,delta))delta=post;
   if(dot(pad,pad)<dot(delta,delta))delta=pad;
 }
 return basis*(delta*vec2(1.,side));
}
#endif
// Shorter blue wavelengths attenuate faster along the sight line.
// Blend distant surfaces toward the same horizon value as the foothills.
vec3 fog(vec3 c,float d){
 // A shallow marine layer thickens the air path across Elliott Bay.
 // Use the same optical distance for the skyline and its reflection.
 float path=d+min(930.,max(0.,d-370.)*.77);
 vec3 transmittance=exp(-path*vec3(.000127,.000146,.000165));
 vec3 haze=dusk?vec3(.66,.404,.385)+vec3(.44,.202,.02)*pow(max(dot(forward,sun),0.),6.):
   vec3(.62,.699,.741)+vec3(.34,.204,.077)*pow(max(dot(forward,sun),0.),6.);
 if(night){
   haze=vec3(.092,.134,.214)+vec3(.043,.026,.012)*pow(max(dot(forward,sun),0.),6.);
   c=c*vec3(.251,.345,.485)+vec3(.006,.011,.022);
 }
 return mix(haze,c,transmittance);
}
// Clip the coarse five-metre terrain at the hard edge of Harborside
// Fountain Park. Match the four segments built by promenade().
bool outsideWall(vec2 p){
 if(p.y<8.||p.y>138.)return false;
 float x=-42.+28.*clamp((p.y-8.)/41.,0.,1.)
          -77.*clamp((p.y-59.)/74.,0.,1.)
          -41.*clamp((p.y-133.)/5.,0.,1.);
 return p.x>x-1.5&&p.x<140.;
}
// Pier 58 was rasterized as solid ground in the coarse shoreline.
// Follow the seawall behind the habitat opening and the plaza.
bool underPark(vec2 p){
 if(p.x<21260.||p.x>21375.||p.y< -5032.||p.y> -4925.)return false;
 float wall=21334.+(p.y+4985.)*(p.y< -4985.?37./47.:38./60.);
 return p.x<wall;
}
// Delineate Pier 54 and the fireboat basin at Pier 53.
bool underWharf(vec2 p){
 if(p.x<=21362.||p.x>=21594.||p.y<= -4713.5||p.y>= -4586.)return false;
 // Cut beneath the station slabs as well. Even a level road can
 // intersect a large terrain triangle at the outer edge of a block.
 float edge=p.y< -4691.5?21536.:p.y< -4656.5?21570.:p.y< -4636.?21584.:21594.;
 return p.x<edge;
}
// Remove the rectangular land fill beneath the gabled shed. The
// shoreward end terminates on the timber retaining wall.
bool underPier56(vec2 p){
 if(p.x<=21238.||p.y<= -4860.||p.y>= -4775.)return false;
 return p.x<(p.y< -4812.?21412.:21446.);
}
// Height and its two partial derivatives share the same dispersive
// modes. Nearby wavelengths beat in and out of phase along each fetch.
vec3 swellMode(vec2 p,vec2 k,float amplitude,float phase){
 float omega=sqrt(9.81*length(k));
 float angle=dot(p,k)+time*omega+phase;
 // Each train occupies a moving packet. The longitudinal envelope
 // travels at half the phase velocity in deep water. Offset its axis
 // across the crests, and include its derivative in the normal.
 vec2 group=.18*k+(.43+.19*cos(phase))*vec2(-k.y,k.x);
 float modulation=dot(p,group)+.09*omega*time+phase*7.;
 float envelope=.79+.51*sin(modulation);
 return amplitude*vec3(envelope*sin(angle),
   envelope*k*cos(angle)+.51*group*cos(modulation)*sin(angle));
}
vec3 swellField(vec2 p){
 return swellMode(p,vec2(.44,.17),.027,1.1)
       +swellMode(p,vec2(.21,.61),.021,4.3)
       +swellMode(p,vec2(-.42,.34),.018,2.6)
       +swellMode(p,vec2(.59,-.41),.023,.2)
       +swellMode(p,vec2(.38,-.78),.019,1.9)
       +swellMode(p,vec2(.96,-.28),.014,3.7)
       +swellMode(p,vec2(.13,-1.17),.011,5.1);
}
vec4 projectRelative(vec3 a){
 float d=dot(a,forward);
 // A long lens resolves individual windows over a kilometre away.
 // Increase depth precision there while keeping 20 km at the far end.
 return vec4(vec2(dot(a,right),dot(a,up))/lens,d+2.*clipNear*(d*.00005-1.),d);
}
vec4 project(vec3 p){
 if(lightCamera)return vec4(lightPosition(p),1.);
 return projectRelative(p-eye);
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
  roofProjection +
  canyonLight +
  `
in vec2 uv;
out vec4 color;
uniform sampler2D ripples;
// The braking stream travels several centimetres between frames.
// Filter features finer than that travel or the projected pixel.
// Explicit levels also work inside the local thruster branches.
float froth(vec2 p,float frequency,float footprint){
 return textureLod(noiseMap,p*(frequency/256.),log2(max(1.,frequency*footprint))).r;
}
float cloud(vec2 p){
 float a=.52,v=0.;
 for(int i=0;i<7;i++){
 v+=n(p)*a;
 p=mat2(1.64,1.24,-1.24,1.64)*p;
 a*=.52;
 }
 return v;
}
${olympics}
vec3 sky(vec3 r){
 float l=max(0.,dot(r,sun));
 float h=max(.001,r.y);
 float glow=pow(l,7.);
 vec3 gold=vec3(1.,.74,.43);
 vec3 c=mix(mist,vec3(.17,.364,.568),1.-exp(-h*4.));
 if(dusk){c=mix(vec3(1.,.52,.293),vec3(.21,.248,.455),1.-exp(-h*4.6));
 c+=vec3(.24,.105,.07)*exp(-14.*abs(h-.09));}
 vec4 bank=skyBank(r);
 // Resolve the wispy boundary at screen resolution. Perturb
 // coverage only at the edges so clear sky stays clear.
 float edge=bank.a*(1.-bank.a);
 float wisps=cloud(r.xz*12./(h+.155)+time*.024)-.54;
 float cover=clamp(bank.a+edge*(2.17*wisps-.35),0.,1.);
 c=c*(1.-cover)+bank.rgb*(cover/max(.001,bank.a));
 if(dusk){c+=vec3(.49,.215,.038)*(.52*glow+.46*pow(l,45.)+1.25*pow(l,620.))*(1.-.71*cover);
 c+=vec3(1.,.96,.66)*smoothstep(.999815,.999874,l);
 c+=vec3(.4,.18,.056)*pow(l,3800.);}else{c+=gold*(.245*glow+.38*pow(l,45.)+1.9*pow(l,620.)+6.*pow(l,18000.))*(1.-.79*cover);}
 if(dusk){c=mix(c,vec3(1.,.618,.258),(.04+.22*glow)*exp(-h*6.));}else{c=mix(c,vec3(1.,.832,.638),(.17+.53*glow)*exp(-h*6.));}
 if(night){
   vec3 blue=mix(vec3(.172,.193,.28),vec3(.009,.024,.067),1.-exp(-h*5.));
   float moon=.115*pow(l,26.)+.23*pow(l,800.)+.8*smoothstep(.99994,.99998,l);
   c=blue*(1.-cover)+bank.rgb*vec3(.18,.226,.31)+vec3(.78,.88,1.)*moon*(1.-cover);
 }
 float west=0.;
 float southShelf=0.;
 #ifdef BREMERTON_RIDGES
 vec3 clearSky=c;
 // South across Sinclair Inlet the low Kitsap hills hide the far horizon.
 southShelf=smoothstep(.54,.81,r.z)*(1.-smoothstep(2500.,6000.,length(eye.xz)));
 if(h<.13&&r.x<0.){
   float az=atan(-r.z,-r.x);
   west=(1.-smoothstep(4000.,11000.,length(eye.xz)))*
     smoothstep(-.74,-.51,az)*(1.-smoothstep(1.04,1.18,az));
 }
 #endif
 if(h<.13&&west<1.)for(int i=0;i<3;i++){
 float j=float(i);
 float ridge=(cloud(r.xz*14.+j*30.)-.17)*(.104-j*.029)*(1.-.79*southShelf);
 vec3 peak=dusk?mix(vec3(.608,.342,.339)+gold*.26*glow,vec3(.148,.168,.27),.13+j*.132):
   mix(vec3(.76,.794,.804)+gold*.14*glow,vec3(.315,.406,.49),.13+j*.132);
 float depth=max(0.,ridge-h);
 vec2 spur=r.xz*72.+j*30.+vec2(h*11.,-h*14.);
 spur+=vec2(.47,-.73)*n(spur*1.7+h*88.);
 float relief=n(spur)*.54+n(spur*2.87)*.29+n(spur*7.3)*.17;
 float snow=smoothstep(.052,.075,h+.043*(relief-.5))*(1.-smoothstep(.002,.016,depth));
 // Follow gullies down the ridge. Difference the folded height field
 // toward the sun for lit shoulders and shaded ravines within the haze.
 vec2 bearing=normalize(r.xz);
 vec2 tangent=vec2(-bearing.y,bearing.x);
 vec2 flank=bearing*109.+j*31.+tangent*(h*61.+2.7*relief)+bearing*(h*77.+relief);
 float fold=abs(n(flank)-.48);
 float facing=abs(n(flank+tangent*.24)-.48)-fold;
 float sunward=clamp(5.5*facing*dot(tangent,sun.xz),-.82,.82);
 float scale=smoothstep(.003,.029,h)*(.68+.32*smoothstep(.0,.011,depth));
 peak+=scale*(sunward*.041+(relief-.5)*.084+.067*(fold-.23));
 peak+=snow*vec3(.079,.071,.062)*(.76+.56*sunward);
 float vaporBand=exp(-h*60.)*(.19+.39*n(spur*.29+time*.004));
 peak=mix(peak,mist,vaporBand);
 if(night)peak*=vec3(.155,.205,.32);
 c=mix(c,peak,1.-smoothstep(ridge-.001,ridge+.001,h));
 }
 #ifdef BREMERTON_RIDGES
 if(west>0.)c=mix(c,olympicSky(clearSky,r,glow),west);
 #endif
 if(night)return c;
 float horizon=exp(-h*6.);
 if(dusk){c=mix(c,vec3(1.,.54,.2),horizon*(.08+glow*.39));}else{c=mix(c,vec3(.94,.867,.76),horizon*(.09+glow*.38));}
 return c;
}
// Advected, rotated wave bands. Filter subpixel capillary waves at grazing angles.
vec2 slope(vec2 p,float t,float d){
 vec2 g=vec2(0.);
 float a=.093;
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
${basinShelter}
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
  vec3 swell=vec3(0.);
  if(nearWeight>0.){
   // One evaluation supplies height and both gradients. The correction
   // below is small compared with the long-wave wavelengths.
   swell=swellField(hit.xz);
   d+=swell.x*nearWeight/r.y;
   hit=eye+d*r;
  }
  // Bremerton outer float: use the same ten-metre fender spacing
  // as landings.ts, and the adjacent row of smaller support piles.
  float floatChop=0.;
  vec2 floatSlope=vec2(0.);
  #ifndef REGIONAL
  if(d<260.&&abs(hit.x-145.)<32.&&abs(hit.z-60.)<36.){
    mat2 frame=mat2(-.5548675,-.8319387,.8319387,-.5548675);
    vec2 q=transpose(frame)*(hit.xz-vec2(145.,37.));
    vec2 pad=q-vec2(10.*clamp(round(q.x/10.),-4.,1.),-21.91);
    vec2 pile=q-vec2(10.*clamp(round((q.x+3.2)/10.),-4.,1.)-3.2,-19.8);
    float gap=length(pad)-.29-length(pile);
    vec2 radial=gap<0.?pad:pile;
    float radius=length(radial);
    if(radius<3.2){
      vec2 dir=frame*radial/max(.32,radius);
      float chop=n(hit.xz*1.64+time*.41);
      float phase=radius*8.73-time*8.91+chop*2.7+dot(hit.xz-frame*radial,vec2(.42,.71));
      floatChop=(1.-smoothstep(.48,3.2,radius))*smoothstep(.0,.58,abs(gap))*(1.-smoothstep(85.,260.,d));
      floatSlope=dir*(.087*cos(phase)*floatChop);
      // Shift the depth receiver as well as the reflected image, so
      // short wave crests meet the actual shoes at the waterline.
      d+=.012*sin(phase)*floatChop/min(-.14,r.y);
      hit=eye+d*r;
    }
  }
  #endif
  // Keep ray depth on the swell. The displaced bow sheet owns
  // the pressure ridge, even for rays nearly parallel to the surface.
  vec2 ab=hit.xz-boat.xy;
  float station=dot(ab,boat.zw)/hullScale.y;
  float beam=abs(dot(ab,vec2(-boat.w,boat.z)))/hullScale.x;
  float bow=0.;
  vec2 p=hit.xz;
  vec4 clip=project(hit);
  gl_FragDepth=min(1.,clip.z/clip.w*.5+.5);
  // Refract the short wave field through slower, crossing wind streaks.
  vec2 breeze=p*.021+vec2(.03,-.014)*time;
  // Terrain needs a hard cut, but the tidal colour must remain
  // continuous where the opening meets the surrounding water.
  float parkWater=smoothstep(21260.,21292.,p.x)*(1.-smoothstep(21374.,21391.,p.x))
    *smoothstep(-5044.,-5032.,p.y)*(1.-smoothstep(-4925.,-4915.,p.y));
  float pierWater=smoothstep(21240.,21300.,p.x)*(1.-smoothstep(21412.,21426.,p.x))
    *(1.-smoothstep(24.,43.,abs(p.y+4831.)));
  float basin=smoothstep(21350.,21410.,p.x)*(1.-smoothstep(21445.,21456.,p.x))
    *smoothstep(-4819.,-4810.,p.y)*(1.-smoothstep(-4776.,-4765.,p.y));
  float dockWater=max(basin,max(parkWater,pierWater));
  #ifdef REGIONAL
  dockWater=0.;
  #endif
  float coastDistance=mix(shore(p),-18.,dockWater);
  // Estimate open fetch against the incoming wind. A headland
  // shelters short chop in its lee, while longer swell passes through.
  vec2 upwind=vec2(.66,-.75);
  float fetch=.56*smoothstep(-12.,9.,shore(p+upwind*82.))+
              .31*smoothstep(-28.,14.,shore(p+upwind*216.))+
              .13*smoothstep(-42.,21.,shore(p+upwind*426.));
  float sheltered=fetch*(1.-smoothstep(65.,440.,-coastDistance));
  #ifndef REGIONAL
  sheltered=mix(sheltered,1.,.86*basinShelter(p));
  #endif
  float gust=(.42+.91*n(breeze)+.25*n(p*.006))*(1.-.53*sheltered);
  #ifdef PASSENGER
  // Bands of calmer water run with the prevailing wind. Reuse the
  // secondary gust sample to modulate short wave energy and colour.
  vec2 fetchUV=vec2(dot(p,upwind),dot(p,vec2(-upwind.y,upwind.x)));
  float catspaw=smoothstep(.25,.76,n(fetchUV*vec2(.016,.051)+vec2(.049,-.006)*time));
  gust*=.59+.78*catspaw;
  #else
  gust*=.81+.34*smoothstep(.28,.69,n(p*vec2(.017,.029)+.034*time));
  #endif
  vec2 warp=vec2(n(p*.073+time*.077),n(p*.092-time*.056));
  // Filter by the projected footprint. Short waves travel independently
  // across the larger swells, with a little refraction from each crest.
  vec2 waveUV=p+1.75*warp+1.5*vec2(n(p*.21+time*.087),n(p*.19-time*.11));
  vec2 longBand=texture(ripples,waveUV/57.).xy-.5;
  // Rotate the gradient back to world coordinates after sampling a
  // second fetch. Its shorter period disrupts parallel wind rows.
  mat2 turn=mat2(.6,.8,-.8,.6);
  vec2 oblique=transpose(turn)*(texture(ripples,turn*waveUV/37.2).xy-.5);
  vec2 shortBand=texture(ripples,(waveUV+.19*longBand)/8.6).zw-.5;
  vec2 g=slope((p+warp*3.7)*vec2(.92,.76),time*.88,d)*gust*.76;
  // At grazing angles the footprint stretches mainly along the view.
  // Keep a crossing capillary band resolved across the shorter axis.
  vec2 crossUV=mat2(.6,.8,-.8,.6)*(waveUV+.25*longBand)/5.76;
  float width=max(length(dFdx(crossUV)),.00391);
  vec2 crossBand=textureLod(ripples,crossUV,log2(width*256.)+.67).zw-.5;
  g+=(.158*longBand+.107*oblique+.201*shortBand+.148*crossBand*(1.-smoothstep(92.,410.,d)))*gust;
  g+=vec2(.012,.008)*sin(p.x*1.65+p.y*.58+time*3.5+8.*n(p*.23))*(1.-smoothstep(65.,210.,d));
  g-=nearWeight*swell.yz;
  g+=floatSlope+.13*floatChop*crossBand;
  vec2 rel=p-boat.xy;
  vec2 hull=abs(vec2(dot(rel,boat.zw),dot(rel,vec2(-boat.w,boat.z))))/hullScale.yx;
  float clearance=max(hull.x-50.,hull.y-12.+.31*max(0.,hull.x-35.));
  // Longer wind rows remain readable from the aerial camera.
  vec2 wind=upwind;
  float phase=dot(p,wind)*.68+time*2.6+7.8*n(p*.129)+2.1*warp.y;
  g+=wind*(.009*sin(phase)+.006*sin(phase*2.31+time))*gust*(1.-smoothstep(330.,1250.,d));
  // Diverging hull waves. Superpose stationary deep-water modes with
  // k = gravity / (speed * cos(theta))^2 along their travel directions.
  float run=49.-station;
  if(run>0.&&run<470.&&beam<27.+.43*run&&speed>1.){
    vec2 across=vec2(-boat.w,boat.z)*sign(dot(ab,vec2(-boat.w,boat.z)));
    float flank=beam-9.9;
    float drive=smoothstep(1.,6.8,speed)*smoothstep(0.,13.,run)*(1.-smoothstep(180.,470.,run));
    float jet=smoothstep(91.,102.,run)*exp(-beam*.088-(run-96.)*.016);
    g*=1.-drive*.48*jet;
    vec2 drift=p-across*time*.83;
    float packet=n(drift*.14)*.72+n(drift*.49)*.28;
    #ifdef PASSENGER
    // The shared mesh and particles supply the foam at the chines.
    // Keep the underlying pressure waves in real metres on either
    // side of the tunnel. A normalized metre would compress these
    // wavelengths differently on the 72 ft and 128 ft boats.
    flank=(beam-8.64)*hullScale.x;
    run*=hullScale.y;
    if(hullScale.x<.35&&hullScale.y<.26&&run>6.&&run<29.){
      // Residual bubbles ride the water outside the raised sheet.
      // Broaden their footprint toward the stern, then leave the
      // faster, more opaque jet wash to the wake mesh.
      float gap=flank-2.78*hullScale.x;
      float fan=smoothstep(6.,19.,run);
      if(gap>.48&&gap<5.6){
        vec2 parcel=p-across*time*.46;
        float eddy=n(parcel*.88+shortBand*.39);
        float distanceOut=gap-.52-.64*eddy;
        float decay=1.-smoothstep(.1,1.1+3.27*fan,distanceOut);
        float ripple=dot(shortBand+.68*crossBand,across);
        float lace=n(parcel*vec2(3.1,5.4)+shortBand);
        float shear=smoothstep(.49,.69,eddy+.27*(packet-.5)+.38*oblique.x);
        shear*=smoothstep(.47,.69,lace+.71*ripple);
        bow+=drive*fan*decay*shear*smoothstep(.48,1.14,gap)*
          (1.-smoothstep(20.,29.,run))*(.36+.44*shear);
      }
    }
    #else
    // Broken water follows the pressure shoulder. Away from the
    // vessel most of the wave train is visible through slope alone.
    float cap=drive*exp(-abs(flank-run*.27)/(1.4+.019*run));
    bow+=cap*.19*smoothstep(.64,.88,packet);
    // Air entrained at the chines clings to the curved waterline
    // before trailing off into thin streaks along the hull.
    float wetStation=abs(station)/.957;
    float chine=11.98-.34*clamp((wetStation-30.)/(36.-30.),0.,1.)
       -.78*clamp((wetStation-36.)/(42.-36.),0.,1.)-1.75*clamp((wetStation-42.)/(47.-42.),0.,1.)
       -1.91*clamp((wetStation-47.)/(50.-47.),0.,1.);
    float contact=beam-(chine*.974-.5);
    float shear=n(vec2(dot(p,boat.zw)*.77,contact*3.2)+warp*.5);
    float burst=smoothstep(.33,.72,.66*packet+.34*shear);
    float rim=exp(-abs(contact-.24-.91*(shear-.5))/(.24+.93*burst));
    bow+=drive*rim*burst*(.46+.63*shear)*(1.-smoothstep(86.,100.,run));
    #endif
    for(int i=0;i<6;i++){
       float theta=.52+.125*float(i);
       vec2 dir=vec2(cos(theta),sin(theta));
       float k=9.81/(speed*speed*dir.x*dir.x);
       float path=run*dir.x*dir.y/(2.-dir.x*dir.x);
       float envelope=exp(-abs(flank-path)/(4.6+.12*run));
       float crest=k*dot(vec2(-run,flank),dir);
       g+=drive*.029*envelope*(.27+1.24*packet)*(boat.zw*dir.x+across*dir.y)*
          sin(crest+warp.x*.68+2.35*(packet-.5));
    }
  }
  #ifdef NORTH_SOUND
  // Reflected wavelets at the local rubber pads, broken into short
  // arcs by incident chop. Disturb the reflection without adding foam.
  if(d<210.&&p.y< -25744.&&p.y> -25796.&&abs(p.x-9745.)<20.){
    vec2 radial=kingBasis*kingFender(kingLocal(p));
    float radius=length(radial);
    if(radius<1.57){
      float packet=n(p*2.1+warp-time*.44);
      float phase=dot(p-radial,upwind)*2.35+packet*2.4;
      float crest=sin(radius*10.5-time*9.8+phase);
      float lift=(1.-smoothstep(.31,1.57,radius))*(1.-smoothstep(72.,210.,d));
      g+=lift*(.086*crest*packet*radial/max(.28,radius)+.17*crossBand);
    }
  }
  #endif
  #if defined(SOUTHWORTH) && defined(PASSENGER)
  float pileGap=0.;
  #endif
  #ifdef SOUTHWORTH
  // Short wavelets scatter the existing mirrored piles. Break the
  // crest with the incident chop and fade before it aliases at range.
  if(d<340.&&distance(p,SOUTHWORTH)<112.){
    vec2 radial=southworthPile(p);
    float radius=length(radial);
    if(radius<2.3){
      #ifdef PASSENGER
      pileGap=smoothstep(.32,.91,radius)*(1.-smoothstep(1.39,2.3,radius))*
        (1.-smoothstep(135.,340.,d));
      #endif
      float phaseAtPile=dot(p-radial,upwind)*2.7;
      float packet=n(p*1.63+warp-time*.37);
      float amplitude=(1.-smoothstep(.48,2.3,radius))*(1.-smoothstep(115.,340.,d));
      float ring=sin(7.4*radius-time*8.52+phaseAtPile+packet*2.6);
      g+=amplitude*(.056*ring*packet*radial/max(.35,radius)+.16*crossBand);
    }
  }
  #endif
  vec3 normal=normalize(vec3(g.x,1.,g.y));
  vec3 refl=reflect(r,normal);
  float fres=.024+.976*pow(1.-clamp(dot(normal,-r),0.,1.),5.);
  vec3 reflected=dusk?mix(vec3(.93,.472,.275),vec3(.212,.214,.38),smoothstep(0.,.49,refl.y)):
   mix(mist,vec3(.4,.57,.69),smoothstep(0.,.7,refl.y));
  vec4 bank=skyBank(refl);
  reflected+=.64*(bank.rgb-reflected*bank.a);
  reflected+=vec3(.17,.102,.035)*pow(max(0.,dot(refl,sun)),6.);
  // Keep the reflected waterline tight. Break distant facades into
  // irregular bands using longer cross chop that survives mip filtering.
  float reach=smoothstep(70.,480.,d);
  vec2 chop=vec2(texture(noiseMap,(p*.117+warp-time*.21)/256.).r,texture(noiseMap,(p*.19+warp.yx+time*.17)/256.).r)-.5;
  // At grazing incidence, constrain vertical distortion by the
  // angle below the horizon. Otherwise a wave can pull the skyline
  // across a wide band of open water far from its reflection.
  float grazing=smoothstep(.0,.17,-r.y);
  vec2 scatter=(g+.41*reach*chop)*mix(vec2(.079,.31),vec2(.31,.84),reach);
  #ifdef PASSENGER
  // A narrow hull reflects across a short path. Keep the mirror close
  // to the waterline and spread it over the longer wave faces offshore.
  float keel=max((hull.x-50.)*hullScale.y,(abs(hull.y-8.64)-2.8)*hullScale.x);
  float nearHull=1.-smoothstep(.6,9.8,keel);
  // The normal field breaks reflected hull paint into facets. Keep
  // the contact line readable under the shorter, steeper wavelets.
  float contactBand=1.-smoothstep(-.21,.74,keel);
  scatter*=1.-.49*nearHull-.27*contactBand;
  // A reflected ray from high on the cabin travels farther across
  // the surface than one from the waterline. Broaden that footprint
  // along the wave slope, including beyond the beam at low angles.
  float reachHull=1.-smoothstep(6.,24.,keel);
  float spread=reachHull*smoothstep(.05,6.,keel);
  vec2 facetSlope=.48*crossBand+.71*shortBand+.47*oblique+.34*longBand;
  scatter+=(vec2(.012,.071)*nearHull*(1.-.72*contactBand)+
             vec2(.056,.294)*spread)*facetSlope;
  #endif
  float waterfront=smoothstep(38.,110.,clearance)*smoothstep(-286.,-43.,coastDistance);
  scatter.y*=mix(1.,.22+.78*grazing,reach);
  scatter+=waterfront*vec2(.013,.034)*crossBand;
  // The shoreline mask ends at dry land. At overwater piers, use
  // the roof atlas to estimate the short path from wave to facade.
  float pier=0.;
  #ifdef REGIONAL
  float portDistance=min(distance(p,PORT_A),distance(p,PORT_B));
  bool nearPier=portDistance<580.;
  #else
  bool nearPier=length(p-westOrigin-vec2(80.,-150.))<580.||
      (abs(p.x-21090.)<740.&&abs(p.y+4770.)<920.);
  #endif
  if(nearPier&&clearance>0.){
    vec2 along=r.xz*inversesqrt(max(.001,dot(r.xz,r.xz)));
    vec2 probe=p+chop*.74+g*1.73;
    vec3 seen=vec3(roofCoverage(district(probe+along*5.),.27,2.1),
                   roofCoverage(district(probe+along*14.),.27,2.1),
                   roofCoverage(district(probe+along*28.),.27,2.1));
    pier=max(seen.x,max(.76*seen.y,.41*seen.z))*smoothstep(0.,12.,clearance);
    #ifdef PASSENGER
    // Preserve short wave breakup on the sheltered side of a pier.
    float rippleMix=.37+.33*warp.x;
    scatter=mix(scatter,scatter*rippleMix+vec2(.007,.021)*chop,pier);
    #else
    scatter=mix(scatter,scatter*.095+vec2(.003,.009)*chop,pier);
    #endif
    // Short waves immediately below a pile see a much smaller
    // reflection footprint than open water at the same eye distance.
    #ifdef PASSENGER
    scatter.y*=1.-.27*pier;
    #else
    scatter.y*=1.-.57*pier;
    #endif
  }
  // Avoid smoothing away the local wakelets in the pier filter.
  scatter+=floatChop*(.018*crossBand+.012*shortBand)*vec2(1.,1.47);
  #ifndef REGIONAL
  // Project the middle of the shore fenders onto the reflection.
  // Taper the disturbance before the next pile to avoid hard seams.
  if(d<390.&&abs(p.x-68.)<58.&&abs(p.y+38.)<58.){
    vec2 axis=vec2(cos(.809),sin(.809));
    vec2 q=transpose(mat2(axis,vec2(-axis.y,axis.x)))*(p+1.91*r.xz/max(.25,-r.y)-vec2(68.,-38.));
    float index=round((q.x+46.)/7.);
    if(index>=0.&&index<=(q.y<0.?12.:13.)){
      vec2 delta=vec2(q.x+46.-7.*index,abs(q.y)-10.18);
      float spread=.5+.5*sin(index*5.11+sign(q.y));
      float lobe=length(delta*vec2(1.25-.34*spread,.46));
      float fringe=(1.-smoothstep(.41,2.92,lobe))*(1.-smoothstep(216.,390.,d));
      scatter+=fringe*(.49+.86*spread)*(vec2(.026,.064)*crossBand+vec2(.021,.032)*shortBand);
    }
  }
  #endif
  // The footprint of a reflected pile extends several metres beyond
  // its base. Follow the view ray back to the dock instead of applying
  // chop only in a small circle around the waterline.
  float berthImage=0.;
  #if defined(SOUTHWORTH) && defined(WESTERN_RAMP)
  if(d<325.&&distance(p,SOUTHWORTH)<104.){
    mat2 roomBasis=mat2(WESTERN_AXIS,vec2(-WESTERN_AXIS.y,WESTERN_AXIS.x));
    vec2 local=transpose(roomBasis)*(p+2.7*r.xz/max(.26,-r.y)-SOUTHWORTH);
    float fringe=length(max(abs(local-vec2(-50.,19.5))-vec2(10.,9.),0.));
    // Retain the individual pile images beneath the detached fender
    // groups as well as below the enclosed passenger room.
    float wing=length(max(abs(vec2(local.x,abs(local.y))-vec2(12.,20.))-vec2(8.1,2.7),0.));
    fringe=min(fringe,wing);
    berthImage=(1.-smoothstep(.43,7.,fringe))*(1.-smoothstep(187.,325.,d));
    scatter+=berthImage*(vec2(.026,.053)*crossBand+vec2(.018,.027)*shortBand);
  }
  #endif
  #ifdef NORTH_SOUND
  if(d<380.&&abs(p.x-9740.)<100.&&abs(p.y+25825.)<104.){
    vec2 q=kingLocal(p+3.36*r.xz/max(.19,-r.y))+vec2(20.,-.6);
    float reach=length(max(abs(q+vec2(48.,0.))-vec2(48.,3.52),0.));
    berthImage=(1.-smoothstep(2.,13.,reach))*(1.-smoothstep(185.,380.,d));
    scatter+=berthImage*(vec2(.024,.052)*crossBand+vec2(.016,.034)*shortBand);
  }
  #endif
  #ifndef REGIONAL
  if(d<380.&&nearPier&&berthImage==0.){
    vec2 slopeToDock=r.xz/max(.18,-r.y);
    float edgeDistance=40.;
    if(abs(p.x-145.)<61.&&abs(p.y-60.)<60.){
      vec2 q=mat2(-.5548675,.8319387,-.8319387,-.5548675)*(p+2.26*slopeToDock-vec2(145.,37.));
      vec2 delta=abs(q+vec2(16.,13.))-vec2(28.5,9.);
      edgeDistance=length(max(delta,0.))+abs(min(max(delta.x,delta.y),0.));
    }else if(abs(p.x-21534.)<85.&&abs(p.y+4362.)<62.){
      vec2 walk=abs(p+2.92*slopeToDock-vec2(21533.5,-4382.))-vec2(61.5,22.5);
      vec2 pontoon=abs(p+1.66*slopeToDock-vec2(21508.47,-4342.44))-vec2(17.83,4.57);
      edgeDistance=min(length(max(walk,0.))+abs(min(max(walk.x,walk.y),0.)),
                       length(max(pontoon,0.))+abs(min(max(pontoon.x,pontoon.y),0.)));
    }
    berthImage=(1.-smoothstep(1.6,8.,edgeDistance))*(1.-smoothstep(210.,380.,d));
    #ifdef PASSENGER
    berthImage*=1.-.76*nearHull;
    #endif
    scatter+=berthImage*(vec2(.014,.044)*crossBand+vec2(.009,.026)*shortBand+.017*chop);
    berthImage*=.26+.74*smoothstep(.27,.7,warp.x+.41*chop.y);
  }
  #endif
  // Filter the reflected radiance before distorting it. At each
  // footprint, integrate more slopes along the vertical screen axis.
  float rough=smoothstep(14.,146.,d);
  // Steep rays from above the ferry see short, rough reflected paths.
  // Fall back to the footprint average away from the base of a pile.
  float aerial=smoothstep(.19,.54,-r.y)*smoothstep(1.,12.,clearance);
  float lod=mix(.48+1.44*rough+.64*reach-.92*waterfront,.25,pier)+aerial*pier*1.64;
  #ifdef PASSENGER
  lod=mix(lod,.37,nearHull*(1.-.6*pier))+spread*.91*(1.-pier);
  #endif
  lod=mix(lod,min(lod,.73),.84*berthImage);
  vec2 blur=vec2(.0007,.0031)*exp2(lod)*(1.-.83*pier);
  #ifdef PASSENGER
  blur*=1.-.79*nearHull;
  #endif
  vec2 mid=uv+scatter*(.76-.16*rough);
  vec4 land=textureLod(mirror,mid,lod)*.4;
  land+=.24*(textureLod(mirror,mid+blur,lod)+textureLod(mirror,mid-blur,lod));
  land+=.06*(textureLod(mirror,mid+2.*blur,lod)+textureLod(mirror,mid-2.*blur,lod));
  // Short reflected paths retain individual panes, paint colours and
  // timber bands. Anisotropic ripples interrupt the vertical image
  // without averaging the wall and its shadow into the same grey.
  float harbor=max(pier,waterfront*(1.-smoothstep(25.,135.,-coastDistance)));
  if(harbor>.01){
    vec2 facet=uv+scatter*vec2(.21,.36)+vec2(.004,.029)*crossBand*(1.-.92*pier);
    vec4 quayImage=textureLod(mirror,facet,.48);
    float grey=dot(quayImage.rgb,vec3(.213,.715,.072));
    quayImage.rgb=clamp((quayImage.rgb-grey)*1.48+grey,vec3(0.),vec3(quayImage.a));
    land=mix(land,quayImage,.78*harbor*(1.-.84*aerial));
  }
  // Preserve contact reflections at both the hull and the shoreline.
  float separation=min(clearance,-coastDistance);
  float contact=1.-.94*smoothstep(36.,290.,separation)*(1.-pier);
  // At low angles the tall downtown facade still fills part of the
  // reflected hemisphere well beyond the piers. Spread that radiance
  // over distant wave facets, leaving the near-field mirror intact.
  float bay=smoothstep(18100.,20400.,p.x)*(1.-contact)*
            (1.-smoothstep(900.,2050.,-coastDistance));
  if(bay>.001){
    vec2 ripple=vec2(.017,.19)*(crossBand+chop*.28+longBand*.65);
    vec2 sampleAt=mix(mid,uv,.56)+ripple*.77;
    vec4 broken=textureLod(mirror,sampleAt,1.42);
    float grey=dot(broken.rgb,vec3(.213,.715,.072));
    broken.rgb=clamp((broken.rgb-grey)*1.86+grey,vec3(0.),vec3(broken.a));
    // Broad sky light fills the dark facets of the distant image.
    // Preserve the chroma of individual walls as their contrast falls.
    float light=dot(reflected,vec3(.213,.715,.072));
    broken.rgb+=.19*max(0.,light*broken.a-grey);
    land=mix(land,broken,.74*bay);
  }
  reflected+=(land.rgb-reflected*land.a)*(contact+.87*bay);
  // A vertical quay has no breaking beach. Fade the intertidal tint
  // and white fringe out over the man-made terminal frontage.
  #ifdef REGIONAL
  float beach=smoothstep(125.,175.,portDistance);
  #else
  float beach=smoothstep(142.,214.,length(p-vec2(0.,24.)))*
               smoothstep(135.,209.,length(p-vec2(21501.,-4494.)));
  #endif
  beach*=1.-dockWater;
  float shallow=smoothstep(-37.,2.,coastDistance)*(.43+.57*beach);
  vec3 body=mix(vec3(.043,.166,.204),vec3(.26,.405,.373),shallow);
  body*=.66+.38*n(p*.009+time*.016);
  body=mix(body,vec3(.088,.224,.215),.31*sheltered);
  body+=vec3(.042,.065,.061)*(1.-smoothstep(.64,1.1,gust));
  c=mix(body,reflected,min(1.,.18+(.82-.19*reach)*fres+
      ((waterfront*.21+pier*.32+harbor*.32)*(1.-.82*aerial)+bay*.23)*land.a));
  #ifdef PASSENGER
  c*=.943+.114*catspaw;
  float rippleGlint=smoothstep(.066,.26,dot(facetSlope,vec2(.59,.74))+.43*g.y);
  // The outer tail of the reflected hull is fragmented by waves
  // even when the mirror image itself has fallen to a coarse mip.
  float fringe=spread*land.a*(1.-pier);
  float silver=smoothstep(.06,.24,.58*facetSlope.x+.74*facetSlope.y-.23*chop.x);
  c=mix(c,reflected,.29*nearHull*land.a);
  c=mix(c,mix(body,vec3(.49,.614,.677),silver),fringe*(.43+.38*silver));
  c=mix(c,vec3(.48,.596,.641),.16*nearHull*(1.-contactBand)*rippleGlint*land.a);
  if(hullScale.x>.477){
    float skyGap=nearHull*smoothstep(.08,1.31,keel);
    float glitter=smoothstep(-.017,.147,.81*facetSlope.x+.64*g.y+.19*oblique.y);
    c=mix(c,mix(body,vec3(.46,.582,.648),glitter),skyGap*(.095+.36*glitter));
  }
  c*=1.-.32*(1.-smoothstep(-.12,1.1,keel));
  #endif
  #ifdef NORTH_SOUND
  // Reflect the near-face timber in the same local axes as each
  // reach of the walk. Fade in shallows instead of cutting at the bend.
  if(d<370.&&p.y< -25808.&&p.y> -26032.&&abs(p.x-9660.)<110.){
    mat2 basis;
    vec4 row;
    vec2 q=kingWalk(p,basis,row);
    vec2 slopeUV=transpose(basis)*r.xz/max(.24,-r.y);
    if(q.x<10.&&abs(q.y)<12.){
      float shoreFade=smoothstep(1.,13.,-coastDistance)*(1.-smoothstep(238.,370.,d));
      for(int side=-1;side<=1;side+=2){
        float nearest=clamp(round((-q.x-1.17*slopeUV.x)/row.x),0.,row.y);
        vec2 pile=vec2(-row.x*nearest,float(side)*row.z);
        vec2 delta=pile-q+.49*crossBand+.15*chop;
        float h=clamp(dot(delta,slopeUV)/max(.001,dot(slopeUV,slopeUV)),0.,3.2);
        float pileImage=1.-smoothstep(row.w*.51,row.w+.17+.075*h,length(delta-h*slopeUV));
        float amount=pileImage*(1.-smoothstep(.78,3.2,h))*shoreFade;
        c=mix(c,mix(vec3(.029,.054,.047),vec3(.154,.122,.092),smoothstep(.75,1.6,h)),.76*amount);
      }
    }
  }
  #endif
  float glint=max(0.,dot(refl,sun));
  vec3 receiver=hit+vec3(g.x,0.,g.y)*19.;
  float direct=sunshine(receiver);
  // Diffuse sky light fills the projected hull silhouette. Widen the
  // footprint with clearance while keeping contact tight at the keel.
  if(clearance>0.&&clearance<110.){
    float radius=3.65*smoothstep(0.,39.,clearance);
    vec3 a=vec3(.81,0.,.59)*radius;
    vec3 b=vec3(-a.z,0.,a.x);
    direct=.32*direct+.17*(sunshine(receiver+a)+sunshine(receiver-a)+
                           sunshine(receiver+b)+sunshine(receiver-b));
  }
  // A short march toward the sun catches pier decks, pilings and
  // roofs outside the moving hull shadow. Vary the receiver within
  // a texel with the slope of each wave to soften the tidal boundary.
  float boundary=min(length(p-westOrigin-vec2(80.,-150.))-620.,
    max(abs(p.x-21030.)-730.,abs(p.y+4900.)-1100.));
  #ifdef REGIONAL
  boundary=min(distance(p,PORT_A),distance(p,PORT_B))-620.;
  #endif
  vec3 dockLight=vec3(1.);
  if(boundary<0.){
    float quay=1.-smoothstep(-48.,0.,boundary);
    vec2 foot=p+g*3.1+chop*1.24;
    #ifdef PASSENGER
    foot=mix(p,foot,.53)+vec2(1.1,1.63)*shortBand+.91*(warp-.5);
    #endif
    vec2 at=district(foot);
    float coverage=roofCoverage(at,.27,1.55);
    // Compare each corner of the roof texel to the ray before
    // interpolating. A nearest depth tap made the shadow of a narrow
    // fender jump two metres across the ripples in overhead views.
    float shade=1.;
    float travel=4.;
    for(int sampleIndex=0;sampleIndex<8;sampleIndex++){
      float y=.17+travel*sun.y;
      float span=1.39+.043*travel;
      float hit=roofCoverage(district(foot+travel*sun.xz),y-span*.37,y+span);
      shade=min(shade,1.-hit);
      if(shade<.005)break;
      travel*=1.84;
    }
    // A tall neighboring quay blocks diffuse sky even outside its
    // direct shadow. Sample in four directions at the waterline.
    vec2 gap=vec2(3.8/6144.,3.8/4096.);
    #ifdef PASSENGER
    gap*=.41;
    #endif
    float occlusion=.25*(roofCoverage(at+vec2(gap.x,0.),.37,3.4)+
        roofCoverage(at-vec2(gap.x,0.),.37,3.4)+
        roofCoverage(at+vec2(0.,gap.y),.37,3.4)+
        roofCoverage(at-vec2(0.,gap.y),.37,3.4));
    dockLight*=1.-quay*min(.47,occlusion*.66);
    float openSky=1.-coverage;
    #ifdef PASSENGER
    // Both maps see the same roof near a berth. Blend visibility
    // estimates there, retaining the precise ship shadow at the hull.
    vec2 shadowUV=abs(lightPosition(receiver).xy);
    float outside=smoothstep(.76,.98,max(shadowUV.x,shadowUV.y));
    float roofWeight=mix(.46*(1.-nearHull),1.,outside);
    direct=mix(direct,shade*openSky,quay*roofWeight);
    #else
    direct*=mix(1.,shade*openSky,quay);
    #endif
    dockLight*=mix(vec3(.51,.59,.65),vec3(1.),mix(1.,openSky*(.67+.33*shade),quay));
    #ifdef PASSENGER
    float facets=smoothstep(.022,.168,dot(crossBand,vec2(.57,.74))+.38*shortBand.y);
    // Only gaps in the deck admit a clear image of the sky.
    facets=mix(facets,rippleGlint,.89)*smoothstep(.05,.88,openSky);
    c=mix(c,c*dockLight,.83-.4*facets);
    c+=(1.-dockLight)*vec3(.082,.117,.127)*facets;
    #else
    c*=dockLight;
    #endif
    #ifndef REGIONAL
    // The roof map has two-metre texels. Resolve the hard edge
    // separately under the exposed timber piles at Miners Landing.
    vec2 inside=vec2(81.,22.5)-abs(p-vec2(21323.,-4902.));
    vec2 shed=vec2(69.5,20.5)-abs(p-vec2(21378.,-4831.));
    float cover=smoothstep(-.34,2.38,max(min(inside.x,inside.y),min(shed.x,shed.y)));
    direct*=1.-cover;
    c*=1.-.76*cover;
    #endif
  }
  // Recover just the mirrored fascia and a few sky-facing facets
  // beneath the pier shadow. Both follow the existing wave samples.
  if(berthImage>.01){
    float fleck=smoothstep(.064,.256,dot(crossBand,vec2(.73,.54))+.51*shortBand.y);
    #ifdef PASSENGER
    fleck=mix(fleck,rippleGlint,.87)*smoothstep(.41,.93,dockLight.g);
    #endif
    c+=berthImage*(.074*land.rgb+vec3(.061,.094,.114)*fleck*(.27+.73*land.a));
  }
  // Narrow, broken patches of reflected sky remain visible where
  // the outer bents meet the shadowed channel.
  c+=vec3(.044,.072,.089)*floatChop*smoothstep(.013,.24,crossBand.x+.56*shortBand.y);
  #ifdef PASSENGER
  // Between Pier 50 and the overflow apron the wind is sheltered,
  // but short wave faces still catch skylight across the open slip.
  vec2 slip=abs(p-vec2(21529.,-4344.));
  if(slip.x<104.&&slip.y<44.&&d<340.){
    float fetch=(1.-smoothstep(52.,104.,slip.x))*(1.-smoothstep(14.,44.,slip.y));
    float lightPath=fetch*(1.-smoothstep(157.,340.,d))*(1.-.83*contactBand);
    float crest=dot(shortBand+.84*oblique,vec2(.41,.79))+.38*longBand.x+.79*g.y;
    float glimmer=smoothstep(.014,.232,crest)*(.34+.47*warp.y+.27*chop.x);
    c+=lightPath*vec3(.051,.065,.083)*(glimmer-.091)*dockLight;
  }
  // Sky reflections survive the cast shadow. Only the direct solar
  // glint below is completely cut off by the roof or bridge.
  float skylight=(1.-smoothstep(-48.,0.,boundary))*(1.-nearHull);
  float reflectedSky=skylight*(.54+.38*rippleGlint);
  c*=mix(vec3(.78,.838,.892),vec3(1.),mix(direct,1.,reflectedSky));
  #ifdef SOUTHWORTH
  // Resolve the gaps below the coarse overhead map on wave faces
  // exposed to open sky between individual guide piles.
  c+=vec3(.086,.127,.154)*pileGap*rippleGlint*(1.-direct);
  c=mix(c,body+.12*reflected,berthImage*.34*rippleGlint*(1.-direct));
  #endif
  #else
  c*=mix(vec3(.78,.838,.892),vec3(1.),direct);
  #endif
 if(dusk){c+=vec3(1.,.61,.23)*(.24*pow(glint,58.)+.62*pow(glint,420.)+7.*pow(glint,3600.))*direct;}else{c+=vec3(1.,.74,.41)*(.19*pow(glint,58.)+.48*pow(glint,420.)+4.*pow(glint,3600.))*direct;}
  float surf=coastDistance+n(p*.3)*3.+sin(time*1.4+p.x*.45);
  float wash=beach;
  if(p.x>800.&&p.x<12500.&&coastDistance> -12.){
    float runup=.56*n(p*.073)+.44*n(p*.205+time*.043);
    wash*=.07+.93*smoothstep(.36,.75,runup);
  }
  c=mix(c,vec3(.76,.8,.78),wash*smoothstep(-6.,1.,surf)*n(p*.97+time*.4));
  c*=.57+.43*smoothstep(-2.,13.,clearance);
  // Only trail the torn remnants along the hull. A second layer
  // across the pressure face would double the whitewater there.
  if(bow>0.){
    float grain=.57*n(p*2.7)+.43*n(p*1.3-time*.37);
    c=mix(c,vec3(.78,.843,.832),min(.81,bow)*smoothstep(.24,.72,grain));
  }
  // At Colman the braking jet meets the ramp and divides. Measure
  // travel around the bow, then along the straight sides. The spent
  // current broadens and slows as it runs back between the dolphins.
  #ifndef REGIONAL
  if(hullScale.y>.5&&speed>0.&&boat.z>0.&&boat.x>21376.&&station>1.&&station<62.&&beam<23.){
    float across=dot(ab,vec2(-boat.w,boat.z));
    float turn=max(0.,station-43.);
    float tail=max(0.,43.-station);
    float path=11.6*atan(beam,turn+.001)+tail;
    float radial=length(vec2(turn,beam))-11.6;
    float side=sign(across);
    float travel=path+.008*path*path;
    // A slower return stream carries the outer bubbles past the
    // fender. Give the two streams independent packet phases.
    float drift=.115*tail+1.78*(n(vec2(.15*path-.29*time,side*37.))-.5);
    vec2 uvJet=vec2(radial-drift+37.*side,(travel-2.55*time)*.66);
    vec2 rolls=vec2(n(uvJet*.29),n(uvJet*.218+11.))-.5;
    uvJet+=rolls*2.7+vec2(.32,.85)*n(uvJet*.74);
    float footprint=max(.19,d*.006);
    float boil=.56*n(uvJet*.61)+.3*n(uvJet*1.68)+.14*froth(uvJet,4.3,footprint);
    float spread=(radial-drift+rolls.x*3.8)/(2.1+.09*path);
    float backflow=exp(-spread*spread)*smoothstep(2.,13.,path)*(1.-smoothstep(22.,59.,path));
    backflow*=1.-smoothstep(20.,23.,beam);
    backflow*=smoothstep(21376.,21401.,boat.x)*(.18+.62*smoothstep(.0,.84,speed));
    float rim=1.-smoothstep(.009,.092,abs(boil-.55));
    float spray=froth(uvJet,12.,footprint);
    float air=clamp(.13+smoothstep(.49,.78,boil+.24*(spray-.5))+.41*rim*spray,0.,1.);
    vec3 churn=mix(vec3(.14,.355,.35),vec3(.86,.91,.87),air);
    c=mix(c,churn*dockLight*(.65+.24*direct+.18*spray),backflow*(.31+.65*boil));
  }
  #endif
  c=fog(c,d*.62);
  // Keep the reflected light from windows warm after atmospheric shading.
  if(night)c+=max(land.rgb-vec3(.071,.105,.154)*land.a,vec3(0.))*(contact+.87*bay)*(.99+.43*fres);
 }
 color=vec4(c*(1.-.25*dot(uv-.5,uv-.5)),1.);
}`;
