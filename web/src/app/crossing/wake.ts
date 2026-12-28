import { jetStation } from "./jetStation";
import { common } from "./ocean";
import type { Gpu } from "./gpu";
import type { Apply } from "./forest";
import type { course } from "./course";
// Invert the integrated excess jet velocity once in shared GLSL.
// Both the displaced surface and the bubble film use these coordinates.
const transport = jetStation + `
// A slowly varying pressure imbalance and smaller individual surges
// travel with the release station. Use the same signed forcing for
// surface displacement and entrained air on both sides of the jet.
#ifdef PASSENGER
// The two wakes share a physical coordinate system. x is metres from the
// tunnel centre, aft is metres downstream of the transom. The first three
// boats have paired outlets on each demi-hull. Keep their initial split
// only until the expanding mixing layers overlap.
vec4 plume(float x,float aft,float station,float age,float load){
 float run=max(0.,aft);
 float pair=hullScale.y<.26?.34:0.;
 float throat=pair>0.?.28:.58;
 // Breaking jets entrain water rapidly at the outlets. Their outer
 // plumes expand more slowly once surface and jet speeds converge.
 float fan=1.-exp(-run*.38);
 float radius=throat+(.225*run+1.36*fan)/sqrt(1.+run*.025);
 float span=8.64*hullScale.x;
 float seam=abs(x)-span+.67*fan;
 pair*=1.-smoothstep(.15,3.6,run);
 float gap=abs(seam)-pair;
 float stream=exp(-gap*gap/(radius*radius*1.8));
 // Excess velocity decays as the jet entrains surrounding water. A
 // faster centre pulls the plume into tongues on each side of the gap.
 float carried=min(run*.53,10.8*load*(1.-exp(-age*.76)));
 vec2 uv=vec2(x,station+carried*(.36+.64*stream));
 float bend=n(uv*vec2(.39,.24)+vec2(8.3,17.1))-.5;
 float boil=n(uv*vec2(1.17,.68)+1.1*bend)-.5;
 float width=radius*(1.+.39*bend);
 float wander=min(radius*.72,2.9)*smoothstep(0.,2.4,run)*(.98*bend+.61*boil);
 float r=(abs(seam+wander)-pair)/width;
 return vec4(r,uv.y,bend,boil);
}
#else
float shaftBias(vec2 flow){
 float station=flow.y+1.72*(n(flow*.29)-.5);
 float longRoll=n(vec2(station*.037,19.7))-.5;
 float surge=n(vec2(station*.135,17.3))-.5;
 // Propeller rotation gives the outflow a preferred side even
 // while the next pressure pulse is building on the other flank.
 return clamp(.17+1.31*longRoll+.69*surge,-.67,.69);
}
vec4 jetOrigin(float side,float aft,float station,float age,float speedRatio,out float lateral){
 float load=clamp(speedRatio,0.,1.);
 // Backtrack from the observed distance to the point of release.
 // The screw accelerates the core aft. Its excess speed decays with age.
 float radius=5.7+min(age*.63,12.);
 float meander=(n(vec2(station*.072,4.7))-.5)*min(3.4,age*.96);
 lateral=side-meander;
 float core=exp(-lateral*lateral/(radius*radius));
 float accel=.68*core*load;
 float travel=age/(1.+accel);
 for(int j=0;j<2;j++){
   float decay=exp(-travel/1.48);
   travel-=(travel+1.48*accel*(1.-decay)-age)/(1.+accel*decay);
 }
 float carried=min(aft,7.5*speedRatio*(age-travel));
 float spread=1.+(1.-exp(-travel*.21))*(.41+.1*core);
 vec2 flow=vec2(lateral/spread,station+carried);
 return vec4(flow,travel,core);
}
#endif
`;
const vertex =
  common +
  transport +
  `
uniform vec4 trail[100];
uniform vec4 history[100];
out vec2 released;
out vec4 wave;
out vec2 point;
out vec3 slope;
out float relief;
float displacement(float x,float d,float distanceAtRelease,float age,float load){
 #ifdef PASSENGER
 // A dense core exits each jet, curls over a displaced rim, then
 // collapses into a widening train of irregular boils. All lengths are
 // physical so the thinner foil boats retain a separate tunnel.
 if(load<.001)return 0.;
 float run=max(0.,d+98.*hullScale.y-jetInset());
 float axis=abs(x)-8.64*hullScale.x;
 float flank=2.78*hullScale.x*(1.-exp(-.162*run/hullScale.y));
 float line=(axis-flank-.28*run)/(.51+.089*run);
 // Vary the angle and relief of the pressure ridge with incident
 // chop. The release station advects past the hull as the boat moves.
 float chopAtBow=n(vec2(x*.61,distanceAtRelease*.26));
 line+=.71*(chopAtBow-.5);
 float ridge=(.081+.21*chopAtBow)*exp(-line*line-.085*run);
 float climb=exp(-abs(axis-flank)*2.14-.052*run);
 ridge+=.118*climb*smoothstep(-.7,1.2,run);
 if(hullScale.y<.26){
   float trim=smoothstep(3.8,17.2,run);
   ridge*=.19+.38*trim;
   if(hullScale.x<.35){
     float entry=smoothstep(1.92,3.64,run)*(1.-smoothstep(4.,8.,run));
     float face=(axis-flank-.39-.31*(chopAtBow-.5))/.43;
     ridge+=entry*exp(-face*face)*(.055+.125*chopAtBow);
   }
   ridge+=.173*trim*exp(-abs(axis-flank-.35)*1.61)*(1.-smoothstep(.1,1.7,d));
 }
 if(d<-.4||age>=18.||abs(axis)>4.+.62*d)return load*ridge;
 vec4 j=plume(x,d,distanceAtRelease,age,load);
 float core=exp(-j.x*j.x);
 float rim=exp(-4.8*(j.x-.82)*(j.x-.82));
 float chop=n(vec2(x*1.83,j.y*1.16)+j.zw)-.5;
 float crest=.51*j.w+.39*j.z+.45*chop;
 float surge=.5+.5*smoothstep(-.23,.28,crest);
 float boil=1.-smoothstep(.024,.21,abs(crest-.035));
 // At the transom the pressure column breaches the surface as a
 // continuous, translucent surge. Break its lip into short facets
 // before the underlying core disperses into the spreading fan.
 float breach=exp(-max(0.,d)*.54);
 float jet=core*(.058+.41*boil+.109*surge+.58*chop);
 if(hullScale.y>=.26&&d<12.){
   float tooth=n(vec2(x*3.4,j.y*2.56)+vec2(chop,j.w)*1.83);
   jet+=sqrt(core)*(.69*tooth-.245)*smoothstep(.3,2.,d)*(1.-smoothstep(6.,12.,d));
 }
 jet+=breach*sqrt(core)*(.041+.113*surge+.21*chop);
 float inside=1.-smoothstep(-.8,.28,axis);
 float lip=rim*(.065+.34*boil)*surge*smoothstep(.1,1.8,d)*(.43+inside);
 jet+=inside*core*.21*smoothstep(.14,.3,crest)*smoothstep(.2,1.4,d);
 // The turbulent front sheds short packets from the inboard lips.
 // Decorrelation in release position prevents paired standing humps.
 float pulse=n(vec2(j.y*.69,sign(x)*4.19)+j.zw);
 float drop=1.-.49*smoothstep(.31,.82,pulse-.38*j.w);
 // Collapse the core but let shear rollers survive on the two
 // expanding margins. Their crests travel at the parcel speed.
 float train=rim*smoothstep(.07,.47,age)*smoothstep(-.21,.27,crest)*(.23+.337*boil);
 train+=rim*smoothstep(.23,.69,age)*smoothstep(.03,.32,.34*chop+j.z)*.24;
 float lift=train*exp(-.41*age)+(jet*drop+lip)*exp(-age*.89)*smoothstep(-.39,.39+.73*pulse,d);
 if(hullScale.y>=.26){
   // The outlets are submerged beneath the stern platforms. Leave
   // room for the jet to surface before the first breaking crest.
   lift*=smoothstep(.013,1.34+.89*pulse,d);
   lift+=.26*core*smoothstep(.02,.39,d)*exp(-.81*d)*(.69+.74*chop);
 }
 if(hullScale.y>.38&&hullScale.x<.477){
   // Entrain short wavelets along the leading edge of each boil.
   float chopLip=n(vec2(x*3.9,j.y*4.3)+j.zw*1.63);
   lift*=1.+.71*(chopLip-.5)*(1.-smoothstep(4.,9.,d));
   // A breaking lip sheds spray rather than rising to a rigid point.
   float cap=.32+.15*surge;
   lift=cap*tanh(lift/cap);
 }
 float exposure=hullScale.y<.26?.63:mix(.57,1.,smoothstep(.4,3.7,d));
 return load*(ridge+max(0.,lift)*exposure);
 #else
 float energy=smoothstep(92.,100.,d)*exp(-age*.185-x*x/115.);
 // Outside the jet, retain the bow term without evaluating six
 // turbulence samples for each of the five normal taps.
 float bowLift=.32*load*exp(-d*.035);
 if(energy<.001)return bowLift;
 float lateral;
 vec4 source=jetOrigin(x,max(0.,d-96.),distanceAtRelease,age,load,lateral);
 vec2 parcel=source.xy;
 // Local recirculation breaks the cross-jet pressure front into
 // staggered lobes. Use the parcel coordinate so each lobe stays
 // attached to the water released by the propeller.
 vec2 swirl=vec2(n(parcel*.29),n(parcel*.43+37.))-.5;
 // Alternating short rollers advect outwards from the shaft.
 // Offset the two sides in phase without moving the entire front.
 vec2 roller=parcel+vec2(-.74*source.z*clamp(lateral,-1.,1.),.54*lateral);
 float curl=n(roller*vec2(1.07,.73)+swirl*.62)-.5;
 parcel+=swirl*.95+vec2(-.27,.47)*curl;
 float boil=n(parcel*vec2(.57,.38))*.76+n(parcel*.91+age*.33)*.24;
 // A laterally wandering core feeds the two shoulders unequally.
 // Derive both from the same release station to keep the displaced
 // crest attached to its bubbling face through speed changes.
 // The middle of the jet outruns the edges. A station shared across
 // the whole width would pull both shoulders into one straight ridge.
 float exchange=shaftBias(source.xy);
 float offset=2.17*exchange+swirl.x;
 float flank=smoothstep(-2.,2.,lateral-offset)*2.-1.;
 float shear=abs(lateral-offset)-(3.25+.61*age+.54*flank*curl);
 // Steep outside face and a longer back on each diverging breaker.
 // Secondary crests rise inside the jet where the eddies converge.
 float face=shear+3.8*(boil-.5)+swirl.y*1.63;
 float crest=exp(-sqrt(face*face+.0625)*(.68+.54*smoothstep(-.28,.28,face)));
 float overturn=n(parcel*vec2(.37,.26)+vec2(.37*flank,-.24)*age);
 // The compressed edge of each turbulent cell rolls over in a short,
 // steep tongue. The lower back face retains entrained air.
 float front=boil+.22*swirl.x+.09*curl-.53;
 float ridge=1.-smoothstep(.016,.225,abs(front)*(.88+.32*smoothstep(-.06,.05,front)));
 float feed=clamp(.68+.78*overturn-1.04*flank*exchange,.24,1.58);
 float rollerHeight=.135+.47*crest+.19*overturn;
 // Limit steepening where independent rollers pile up. Saturate
 // continuously so the shoulder still changes as the plume evolves.
 float elevation=feed*(.019+crest*(.14+.44*overturn)+rollerHeight*ridge+
    .29*smoothstep(.43,.79,boil)*(.21+.79*overturn));
 // Pressure ridges develop on the upstream edge of a boil, then
 // collapse as the spray spreads. Each packet starts at its own
 // release station and cuts a trough directly behind the lip.
 float phase=source.z-.94*swirl.x-.46*curl;
 float burst=smoothstep(-.1,.55,phase)*(1.-smoothstep(1.2,3.9,phase));
 float edge=front+.22*curl+.14*swirl.y;
 float lip=1.-smoothstep(.013,.127,abs(edge));
 float hollow=1.-smoothstep(.019,.173,abs(edge+.19));
 float activeFoam=burst*feed*(.22+.78*source.w);
 float lift=1.13*elevation/(1.+elevation*.77);
 lift+=activeFoam*(.18*lip-.41*lift*hollow);
 // Cross-current boils break up the comparatively quiet axial trough.
 float eddy=source.w*burst*smoothstep(.52,.81,overturn+.23*curl);
 lift=mix(lift,.28*lip+.41*ridge,eddy*.69);
 // A folded shear layer rises in pulses on the two flanks. Offset
 // each front by its source eddy, then let its trailing edge collapse.
 float tongue=face+.31*front+.47*swirl.y;
 float compress=smoothstep(.16,.64,overturn+.38*curl-.19*flank*exchange);
 float shoulder=exp(-tongue*tongue*(.42+.24*smoothstep(-.25,.25,tongue)));
 float collapse=smoothstep(.06,.36,source.z)*(1.-smoothstep(1.87,5.6,source.z));
 float overturning=collapse*shoulder*(.31+.67*compress)*(.53+.54*feed);
 lift+=overturning*(.21+.16*ridge);
 // Pressure pulses from the screw break across the middle of the
 // jet. Follow the accelerated water, with a curved front and a
 // longer trough on the lee side. Leave gaps between short caps.
 float axis=source.x+.84*swirl.y;
 vec2 packet=vec2(axis*.31,source.y*.43+.064*axis*axis+.37*swirl.x);
 float shatter=n(source.xy*vec2(1.83,1.04)+swirl*.75)-.5;
 packet.y+=.49*shatter;
 float boilFront=n(packet+vec2(11.7,4.1))-.5+.12*curl;
 float breaker=exp(-axis*axis*.112)*collapse*
   smoothstep(.19,.73,overturn+.22*swirl.y);
 float crown=exp(-boilFront*boilFront*35.);
 float lee=smoothstep(.02,.24,boilFront);
 lift=lift*(1.-.69*breaker*lee)+breaker*crown*(.24+.13*ridge+.28*shatter);
 // The pressure face rises faster than the back of the roller.
 // Keep its steep side short so the cap breaks at separate points.
 float rising=smoothstep(-.19,.04,front)*(1.-smoothstep(.04,.14,front));
 lift+=collapse*feed*source.w*(.22*rising-.13*hollow)*(.71+.64*shatter);
 lift=max(0.,lift)/(1.+.26*lift*lift);
 // Crest collapse also cuts through the outer skin of the jet,
 // where neighbouring lateral plumes meet. Limit the length of
 // uninterrupted ridges by breaking their span at weak points.
 float tear=smoothstep(.02,.32,shatter+.39*curl);
 lift*=1.-.54*tear*collapse*source.w;
 return bowLift+load*energy*lift;
 #endif
}
void main(){
 // The last hull interval spans eight metres, while the next row
 // travels only about one metre. Subdivide on BOTH sides of the
 // stern so its first peak never spans the full eight metres.
 float row=float(gl_VertexID/2);
 #ifdef PASSENGER
 // Reallocate rows from the densely sampled jet to the short hull.
 // A single eight-metre interval otherwise spans multiple bow caps.
 // Spend more of the existing rows on the first few metres
 // where the pressure crest rises steeply beside the stems.
 float station=row<20.?row*.12:2.4+(row-20.)*(8.6/24.);
 if(row>=44.) station=11.+(row-44.)/12.;
 if(row>=56.) station=12.+(row-56.)/11.;
 if(row>=122.) station=18.+(row-122.)/7.;
 #else
 float station=row;
 if(row>=11.) station=11.+(row-11.)/21.;
 if(row>=32.) station=12.+(row-32.)/14.;
 if(row>=116.) station=18.+(row-116.)/8.;
 #endif
 if(row>=164.) station=24.+(row-164.)/3.;
 if(row>=176.) station=row-148.;
 int i=min(98,int(station));
 float f=station-float(i);
 vec4 a=mix(trail[i],trail[i+1],f);
 vec4 release=mix(history[i],history[i+1],f);
 // Use the historical heading at the stern. Differencing its positions
 // across a turn folds the foam where the hull meets the denser trail.
 vec2 dir=normalize(release.xy);
 released=release.zw;
 float w=34.+max(0.,a.z)*.32;
 float u=float(gl_InstanceID+gl_VertexID%2)/80.-1.;
 // Keep sub-20 cm spacing at the jet center. Move the sparser strips
 // into the broad, low-gradient outer wake instead.
 float x=u*w*(.188+.812*pow(abs(u),10.));
 #ifdef PASSENGER
 // Rows along the boat are normalized to 96 stations. Rows behind
 // it already measure metres. Convert both before interpolating them
 // so the release field stays continuous through the stern.
 // Place the dense part of each strip at the two chines. A
 // centre-biased strip otherwise spans an entire cap in one facet.
 float flankX=u*w*(.54+.46*pow(abs(u),10.));
 x=mix(flankX,x,smoothstep(60.,94.,a.z));
 released.x-=(96.-min(96.,a.z))*(1.-hullScale.y);
 x*=mix(hullScale.x,1.,smoothstep(96.,146.,a.z));
 a.z=(a.z-96.)*(a.z<96.?hullScale.y:1.)-2.*hullScale.y+jetInset();
 point=a.xy+vec2(-dir.y,dir.x)*x;
 float jetSpeed=15.;
 #else
 point=a.xy+vec2(-dir.y,dir.x)*x*mix(hullScale.x,1.,smoothstep(96.,146.,a.z));
 float jetSpeed=7.5;
 #endif
 float age=released.y;
 // Interpolate smooth normals from centered differences across the
 // prop wash. Longitudinal offsets follow the stored release times,
 // including during turns and the acceleration out of the berth.
 float rise=displacement(x,a.z,released.x,age,a.w);
 slope=vec3(0.,1.,0.);
 #ifdef PASSENGER
 if(abs(x)<16.&&a.z>-.65&&age<8.){
 #else
 if(abs(x)<20.&&a.z>88.&&age<15.){
 #endif
   float delta=.16;
   float left=displacement(x-delta,a.z,released.x,age,a.w);
   float right=displacement(x+delta,a.z,released.x,age,a.w);
   float speed=max(.45,jetSpeed*a.w);
   float dt=min(.24,delta/speed);
   float ds=dt*speed;
   float front=displacement(x,a.z-ds,released.x+ds,max(0.,age-dt),a.w);
   float back=displacement(x,a.z+ds,released.x-ds,age+dt,a.w);
   // A lip narrower than the mesh would become a single pointed
   // vertex. Spread its excess over the same stencil as the normals.
   float meanRise=.25*(left+right+front+back);
   #ifdef PASSENGER
   float taper=hullScale.y>.38&&hullScale.x<.477?.66:.29;
   rise=mix(rise,meanRise,taper);
   #else
   rise=mix(rise,meanRise,.61*exp(-x*x*.067)*smoothstep(96.,100.,a.z));
   #endif
   slope=normalize(vec3((left-right)/(2.*delta),1.,(front-back)/(2.*ds)));
 }
 relief=rise;
 #ifdef PASSENGER
 float energy=smoothstep(-.4,.4,a.z)*exp(-age*.28-x*x/68.);
 #else
 float energy=smoothstep(92.,100.,a.z)*exp(-age*.185-x*x/115.);
 #endif
 // Keep the foam film above the same swells as the ray-traced
 // water. Sparse distant rows need clearance for unsampled peaks.
 float swash=1.-smoothstep(45.,240.,length(vec3(point.x,0.,point.y)-eye));
 float base=mix(.134,.087+swash*swellField(point).x,energy);
 float lift=base+rise;
 wave=vec4(x,a.z,a.w,lift);
 gl_Position=project(vec3(point.x,lift,point.y));
}`;
const fragment =
  common +
  transport +
  `
in vec4 wave;
in vec3 slope;
in float relief;
in vec2 released;
in vec2 point;
out vec4 color;
// Use the full-resolution field for large eddies and filter fine bubbles
// across the pixel footprint, including at grazing angles.
float froth(vec2 p){
 return texture(noiseMap,p/256.).r;
}
// Backtrace through staggered counter-rotating eddies. Radius is
// bounded by the release interval so neither edge switches abruptly.
vec2 windBack(vec2 parcel,float age,float bank){
 float station=parcel.y+bank*8.5;
 float interval=bank>0.?31.:35.;
 float index=floor(station/interval);
 float seed=n(vec2(index+17.,29.+bank));
 vec2 delta=vec2(parcel.x-bank*(4.+6.*seed),
                 mod(station,interval)-interval*(.42+.16*seed));
 float weight=1.-smoothstep(1.4,12.8,length(delta));
 float angle=bank*weight*(1.23+2.3*seed)*smoothstep(1.,11.,age);
 float c=cos(angle),s=sin(angle);
 return parcel+mat2(c,s,-s,c)*delta-delta;
}
void main(){
 #ifdef PASSENGER
 // Follow a moving sheet of bubbles along each side. The wake mesh
 // stores the historical heading and distance around bends, so these
 // patterns remain in the water when the vessel moves away.
 float x=wave.x, aft=wave.y, load=clamp(wave.z,0.,1.);
 float age=released.y;
 float run=max(0.,aft+98.*hullScale.y-jetInset());
 float span=8.64*hullScale.x;
 float axis=abs(x)-span;
 vec4 j=plume(x,aft,released.x,age,load);
 float mixing=smoothstep(.2,5.4,age);
 vec2 uv=vec2(x,j.y);
 vec2 warp=j.zw*vec2(1.31,1.73);
 // Swirling eddies open darker holes in the white film. Use a
 // different advection speed for the slow aerated water below it.
 vec2 pool=vec2(x,released.x)+warp;
 vec2 curl=vec2(froth(pool*.33),froth(pool*.27+23.))-.5;
 vec2 parcel=uv+warp*.68+curl*(.52+2.84*mixing);
 float rolling=froth(parcel*vec2(.55,.34)+age*.19);
 float cloud=.61*rolling+.39*froth(parcel*1.13-age*.11);
 vec2 filaments=parcel+curl*.32+vec2(.47,-.28)*relief;
 float cells=.52*froth(filaments*vec2(2.7,1.83))+
             .31*froth(filaments*5.15+age*.37)+.17*froth(filaments*11.7);
 float fleck=.63*froth(filaments*15.1)+.37*froth(filaments*31.7);
 float lace=1.-smoothstep(.008,.074,abs(cells-.54+.17*(cloud-.5)));
 float strands=froth((uv+.57*curl+.31*warp)*vec2(5.3,1.1));
 float thread=1.-smoothstep(.008,.064,abs(strands-.49));
 float holes=smoothstep(.52,.81,cloud+.16*j.z+.28*(cells-.5));
 float grain=.62*cells+.38*fleck;
 // Pressure water tracks the widening knuckle. Break it into
 // separated caps on the outside and a much fainter inner trace.
 float flare=2.78*hullScale.x*(1.-exp(-.162*run/hullScale.y));
 // Sample along the release station so separated patches pass aft
 // with the water, rather than sticking to the vessel like a stripe.
 float pulse=froth(vec2(x*.81+.37*warp.y,released.x*.213)+curl*.58);
 float patchiness=smoothstep(.29,.71,.58*pulse+.42*rolling+.19*(grain-.5));
 float chine=abs(axis)-flare+.46*curl.x+.13-.33*patchiness;
 float contact=exp(-abs(chine-.13)/(.23+.28*cloud));
 float crossSlope=(axis-flare-.249*run+1.15*curl.y+.51*(pulse-.5))/(.39+.098*run);
 float cap=exp(-crossSlope*crossSlope-.078*run);
 float broken=smoothstep(.21,.72,grain+.43*(rolling-.5)+.48*j.z);
 float edgeFroth=smoothstep(.27,.68,.58*grain+.28*thread+.26*cloud+.11*j.w);
 // A drawn-out turbulent streak is stretched along the hull.
 // Use the same footprint as the bubbles so it softens at a distance.
 float shear=froth(vec2(4.73*chine+.81*uv.y,.46*uv.y)+curl*.97);
 float fiber=1.-smoothstep(.021,.17,abs(shear-.5+.17*(cells-.5)));
 float shell=contact*(.88+.97*edgeFroth)*(.75+.71*lace+.41*thread);
 // Accumulated bubbles swept outward along the waterline, strongest
 // where the film peeling off the bow meets the widening jet fan.
 float laceBand=exp(-abs(chine-.37)/(.31+.35*broken));
 shell+=laceBand*(.25+.74*broken+.43*lace+.29*thread);
 shell*=mix(.42,1.,smoothstep(-.8,.11,axis));
 float fanOut=smoothstep(-5.,.14,aft);
 float streaks=smoothstep(.24,.77,strands+.38*curl.x);
 shell*=mix(1.,.083+(.35+.85*streaks)*patchiness+.32*fanOut*broken,smoothstep(1.4,6.2,run));
 float peel=cap*(.14+.83*broken)*(.33+.59*lace+.41*thread);
 if(hullScale.y>=.26){
   float spraySheet=exp(-abs(chine-.16)/(.25+.13*run));
   float pressure=1.-smoothstep(3.,12.,run);
   shell=mix(shell,spraySheet*(.41+.62*fiber+.51*thread+.82*shear)*(.49+.93*pulse),pressure);
   peel*=.28+.81*shear;
 }
 float flank=(shell+peel)*smoothstep(.28,1.51,run)*(1.-smoothstep(-.9,3.4,aft));
 if(hullScale.y<.26){
   float build=smoothstep(3.1,18.,run);
   float trailing=exp(-abs(chine-.23-.4*build)/(.15+.49*build+.34*cloud));
   flank*=.091+.58*build;
   float skirt=smoothstep(9.,19.,run)*(1.-smoothstep(-.46,2.,aft));
   flank+=skirt*exp(-abs(chine-.13)/.38)*(.59+.39*cloud+.36*thread);
   float skim=smoothstep(.97,2.4,run)*(1.-smoothstep(6.5,10.,run));
   skim*=hullScale.x>.35?.22:smoothstep(.18,.75,pulse+.33*(cloud-.5));
   flank+=skim*exp(-abs(chine-.31)/.245)*(.4+.73*broken+.51*lace+.31*thread);
   flank+=build*trailing*(.44+.66*lace+.73*broken+.48*thread)*(1.-smoothstep(-.7,4.7,aft));
   if(hullScale.x<.35){
     // A short aerated pressure ridge behind each foil bow.
     float push=smoothstep(1.19,2.77,run)*(1.-smoothstep(4.41,8.7,run));
     float knuckle=abs(chine-.353-.22*curl.y)/(.23+.22*broken);
     flank+=push*exp(-knuckle*knuckle)*(.21+.48*broken+.38*thread+.31*lace);
     float opening=smoothstep(1.79,3.32,run+.56*curl.x);
     float aeration=smoothstep(.22,.69,.55*cells+.45*rolling+.26*(pulse-.5));
     flank*=mix(opening*(.21+.53*aeration),1.,smoothstep(4.,9.,run));
     flank+=smoothstep(2.72,5.7,run)*(1.-smoothstep(8.,12.,run))*
       exp(-abs(chine-.19)/.29)*(.19+.36*lace+.25*thread);
     float pocket=smoothstep(.25,.73,cloud+.36*(pulse-.5)+.16*curl.x);
     flank*=.49+.55*pocket+.17*thread;
     float fan=smoothstep(3.,23.,run+2.8*curl.x);
     float stream=exp(-abs(chine-.18-1.48*fan+.91*curl.y)/(.29+.82*fan));
     flank+=stream*(.33*lace+.48*thread+.65*broken)*build*
       (1.-smoothstep(-.93,3.6,aft))*(.39+.58*pocket);
     // Thin out the saturated overlap of the two foam envelopes
     // on the foil boats. Channels in the film stretch along the flow.
     float streak=froth(vec2(3.4*chine+.69*rolling,.73*released.x+.39*cells)+.77*curl);
     float seamAir=smoothstep(.21,.75,streak+.28*(cloud-.5));
     float density=1.-exp(-flank*(.61+.89*seamAir));
     flank=mix(flank,density*(.46+.72*seamAir+.38*lace+.19*thread),smoothstep(6.,13.,run));
     flank+=.39*seamAir*stream*smoothstep(2.,8.,run)*(1.-smoothstep(8.,17.,run));
     // Fold the inboard edge of the sheet into the fan in short
     // crosswise bursts instead of leaving a parallel trough.
     float eddy=smoothstep(.31,.72,.54*pulse+.46*cloud+.42*(cells-.5));
     float sheet=exp(-abs(chine-.51-.39*curl.y)/(.34+.42*eddy));
     float shed=build*(1.-smoothstep(-.73,2.4,aft));
     // The sheet loses air outboard. A parcel may tear free but
     // cannot keep the opacity of the continuously fed inner film.
     float offHull=max(0.,abs(axis)-flare);
     float drift=offHull/(.45+.46*fan+.23*eddy);
     float cling=exp(-.87*drift*drift);
     flank*=mix(1.,.21+.64*cling+.17*thread,build);
     // Small torn curls follow the transverse pressure gradient
     // beyond the main sheet. Keep water visible through the tips.
     // Density falls continuously from the contact sheet. A second
     // peak outboard made a detached stripe at low viewing angles.
     float reach=.63+fan*(1.36+.71*curl.y+.53*rolling);
     float fade=exp(-offHull*offHull/(reach*reach));
     float trailingLine=froth(vec2(2.13*offHull-.57*run,.4*released.x)+curl);
     float fingers=smoothstep(.41,.72,trailingLine+.42*(cells-.5));
     float wisps=(.26+.44*thread+.43*lace)*(.26+.82*fingers);
     flank+=shed*fade*wisps*(.32+.53*broken);
     flank+=shed*(sheet*(.29*lace+.41*eddy)*(.29+.53*broken)+
                   cling*(.21+.38*thread+.29*broken));
   }
 }
 // Each stream starts at the nozzle and fractures at its edge.
 // The dark tunnel closes only when the inner margins actually meet.
 float exit=hullScale.y<.26?smoothstep(-.34,.39,aft):
    smoothstep(.21,1.33+.73*rolling,aft);
 if(hullScale.y>=.26){
   float spill=smoothstep(.24,.69,.45*cloud+.24*grain+.31*pulse+.37*curl.x);
   float feather=smoothstep(.05,.99,chine);
   flank*=mix(.34+.61*spill+.31*thread,.063+1.15*spill*spill+.31*thread,feather);
   // Draw out fine lines from the crest along the wetted side.
   // At midships, lose the solid edge as air leaves the sheet.
   float ribbon=exp(-abs(chine-.35-.17*curl.x)/(.23+.29*broken));
   float fadeLine=smoothstep(9.,18.,run);
   flank*=1.-.58*fadeLine*(1.-spill);
   flank+=ribbon*(.39+.56*fiber+.44*thread)*smoothstep(1.,4.,run)*
     (1.-smoothstep(10.,21.,run))*(1.-smoothstep(-3.,0.,aft));
   flank*=1.-smoothstep(-1.21,.23,aft)*(1.-exit);
 }
 float r=j.x+.34*curl.x+.34*(grain-.5);
 float core=exp(-r*r);
 float rim=4.*core*(1.-core);
 float crest=smoothstep(.16,.64,relief+.32*(grain-.5)+.19*j.w);
 float tongue=(.26+.52*broken+.32*thread+.31*lace+.33*crest);
 // Thin white filaments sit over aerated blue water. Taper each
 // tongue independently so the core never turns into a white tube.
 float spritz=froth(vec2(x+j.z*.24,j.y*.65-relief*.88)*11.4+curl);
 float spray=.44*spritz+.36*fleck+.2*strands;
 float filmBreak=smoothstep(.29,.76,spray+.16*(grain-.5));
 // Shear churns a lighter, aerated layer below the visible foam.
 // Carry broken patches of film downstream beyond the spray plume.
 float boil=exit*exp(-.079*max(0.,aft))*sqrt(core);
 float foam=core*tongue*(1.-.68*holes)*(.24+.59*filmBreak);
 foam+=boil*(.11+.23*broken+.15*lace+.22*thread);
 foam+=rim*broken*(.26+.49*lace+.36*thread)*(.38+.62*filmBreak);
 // Foam overlaps in the tunnel downstream. Curl old parcels around
 // each margin, leaving islands of dark water in the expanding wake.
 vec2 rolled=windBack(windBack(pool,age,1.),age,-1.);
 float bank=froth(rolled*vec2(.088,.048)+curl*.57);
 float eddy=froth(rolled*vec2(.19,.11)+curl*1.13);
 float width=span+1.76+2.42*sqrt(age);
 float edge=abs(rolled.x)+(bank-.5)*min(10.,age*.76);
 float skin=1.-smoothstep(.68,1.4,edge/width);
 float fold=1.-smoothstep(.021,.14,abs(eddy-.48+.11*(cells-.5)));
 float tail=skin*(.36*lace+.67*fold+.34*thread+.29*broken)*
   smoothstep(.26,.72,bank+.41*curl.y);
 float film=mix(foam,tail,mixing)*(1.-.51*mixing)*exp(-.031*age);
 float submerged=mix(core+.24*rim,skin*(.19+.56*bank),mixing)*exp(-.08*age);
 float power=smoothstep(.025,.69,load);
 float fade=1.-smoothstep(596.,756.,aft);
 float air=exit*fade*power;
 // Narrow torn filaments dragged under the tunnel bridge join the
 // two plumes. They start behind the transoms and fade before the tail.
 float tunnel=exp(-abs(x)*.39)*smoothstep(-.03,2.34,aft)*exp(-.115*max(aft,0.));
 float wash=tunnel*(.42*thread+.64*lace+.5*broken)*(.32+.86*cloud)*(hullScale.y<.26?1.75:1.);
 float gaps=smoothstep(.33,.79,cloud+.36*curl.y+.18*(grain-.5));
 float entrained=exp(-.046*max(0.,aft))*sqrt(core)*(.37+.79*broken+.39*thread+.45*lace);
 entrained*=1.-smoothstep(.09,.51,age)*gaps*.89;
 // A translucent aerated seam starts at the outlet. It widens
 // into the breaking crest but the channel between hulls stays dark.
 float seam=0.;
 if(hullScale.y>=.26){
   float spread=.81+.41*max(0.,aft)+.22*grain;
   float offset=axis+.19*max(0.,aft)+.28*curl.x;
   float trace=exp(-abs(offset)/spread);
   seam=trace*smoothstep(-.44,.08,aft)*(1.-exit)*power*(.71+1.19*thread+.82*broken+.81*lace);
 }
 if(hullScale.y>.38&&hullScale.x<.477){
   float foldback=smoothstep(.3,.69,spritz+.39*(grain-.5));
   float rimBreak=smoothstep(.24,.58,relief)*(1.-smoothstep(3.,11.,aft));
   film*=1.-.77*rimBreak*foldback;
   entrained*=1.-.73*rimBreak*foldback;
 }
 float white=seam+flank*smoothstep(.08,.75,load)+air*(film+wash+entrained);
 float depth=air*(submerged+.31*tunnel)+.35*seam;
 float alpha=clamp(white+.67*depth,0.,.976);
 // Shade the vertical roller face separately from bubbles in the
 // trough. Filter the fine breakup above with the noise mip pyramid.
 vec3 light=vec3(dot(sun.xz,vec2(-boat.w,boat.z)),sun.y,-dot(sun.xz,boat.zw));
 float sunward=max(0.,dot(light,normalize(slope)));
 vec3 oxygen=mix(vec3(.094,.232,.267),vec3(.44,.645,.636),cloud);
 oxygen=mix(oxygen,vec3(.52,.706,.744),.81*boil);
 vec3 capColor=vec3(.87,.938,.948)*(.53+.19*sunward+.19*spray+.12*grain+.11*crest);
 float coverage=smoothstep(.065,.81,white+.11*crest+.29*(spray-.5));
 // Break up the forward face of the roll using sub-metre turbulence
 // projected onto its height. Leave blue shade beneath its rim.
 float efflux=air*boil;
 float fracture=.44*filmBreak+.28*spray+.28*broken;
 coverage=mix(coverage,.47+.52*fracture,efflux);
 capColor*=1.+.19*air+.12*min(flank,1.);
 vec3 c=mix(oxygen,capColor,coverage);
 c*=1.+efflux*(.31*(spray-.5)+.14*(grain-.5)-.16*(1.-crest));
 #else
 float d=wave.y, aft=max(0.,d-96.), side=wave.x;
 float age=released.y;
 float load=clamp(wave.z,0.,1.);
 float stern=smoothstep(91.,99.,d);
 float lateral;
 vec4 parcel=jetOrigin(side,aft,released.x,age,wave.z,lateral);
 vec2 flow=parcel.xy;
 float travel=parcel.z,core=parcel.w;
 vec2 bubbles=vec2(side,released.x+min(aft,2.8*(1.-exp(-age*.72))));
 float breaking=smoothstep(1.4,7.,travel);
 // A pair of shearing mixing layers grows from the single jet. Sources
 // vary by release station, so they keep their identity around bends.
 vec2 curl=vec2(froth(flow*vec2(.22,.109)),froth(flow*.143+63.))-.5;
 float handed=2.*smoothstep(-1.6,1.6,side)-1.;
 // Irregular, short-lived swirls from a stream function. Rotate
 // its gradient by 90 degrees to stir the foam without radial sinks.
 vec2 q=flow+curl*1.64;
 vec2 eddy=q*vec2(.46,.32)+vec2(handed*.7,.23)*travel*.34;
 vec2 gradient=vec2(froth(eddy+vec2(.29,0))-froth(eddy-vec2(.29,0)),
                    froth(eddy+vec2(0,.29))-froth(eddy-vec2(0,.29)));
 float spin=(1.-exp(-travel*1.4))*exp(-travel*.23)*3.15;
 vec2 p=q+spin*vec2(-gradient.y,gradient.x);
 vec2 roll=vec2(froth(p*.49+vec2(.23,-.12)*travel),froth(p*.58+vec2(.07,.21)*travel+23.))-.5;
 p+=roll*.85+curl*min(travel*.49,1.61);
 p=mix(p,bubbles+curl*2.1+roll*.6,.68*breaking);
 float field=froth(p*.41-travel*.19)*.42+froth(p*1.23+travel*.18)*.29+
             froth(p*3.36-travel*.27)*.19+froth(p*8.5)*.1;
 // Warp narrow filaments over the underlying billows. Nested ridges
 // leave pockets of undisturbed water even inside the propeller jet.
 vec2 fibre=mix(p,bubbles,.33)+roll*.24+vec2(froth(p*2.19+travel*.37),froth(p*2.74-travel*.51))*.22;
 float cells=froth(fibre*2.16-travel*.33)*.6+froth(fibre*6.04+travel*.46)*.27+froth(fibre*16.)*.13;
 float lace=1.-smoothstep(.008,.069,abs(field-.51));
 float threads=1.-smoothstep(.006,.061,abs(cells-.49));
 float speck=froth(p*11.37+travel*.37);
 float tuft=clamp(.51+2.56*(field-.5)+.32*roll.y+.28*(speck-.5),0.,1.);
 // Lateral entrainment accumulates downstream. Coherent patches
 // share a drift, while opposite banks sample independent eddies.
 float old=smoothstep(1.6,12.,travel);
 vec2 rolled=windBack(windBack(bubbles,travel,1.),travel,-1.);
 float transport=froth(rolled*vec2(.049,.025)+curl*.39+23.);
 // Near the screw the mixing length is small. Shear stretches these
 // smaller billows along the flow before the broad eddies take over.
 float early=stern*smoothstep(.12,1.7,travel)*exp(-travel*.21);
 float billow=froth(flow*vec2(.28,.17)+.51*curl+.39*roll)-.5;
 float distorted=lateral+(rolled.x-side)*.89+curl.x*(2.2+min(age*.63,9.))+roll.y*.92+
   early*(6.32*billow+3.71*gradient.y)+
   (transport-.5)*min(16.,travel*.86)*old;
 float crossWake=abs(distorted);
 float width=3.34+min(16.8,travel*(.52+old*(.19+.63*curl.y)));
 float exchange=shaftBias(flow);
 float pulse=.5+exchange*.8;
 float shift=handed*2.17*exchange*(1.-old);
 // Vortex pairs shed from the shear layer at unequal intervals.
 // Keep the energetic margin broad as the weaker one folds inwards.
 float surge=froth(flow*vec2(.085,.072)+curl*.46);
 float turn=handed*exchange;
 float reach=width*(.98+.28*(surge-.5)+.21*turn);
 float arm=abs(crossWake-shift-reach);
 // The two margins of the jet roll up at different strengths.
 // Follow the released foam so the dominant side changes downstream.
 float bias=handed*(.11+1.12*exchange);
 float spread=1.37+.17*age+1.12*max(0.,-turn);
 float prop=exp(-arm/spread)*(.72+.56*tuft)*max(.08,1.07-bias);
 prop*=mix(1.,.11+.79*smoothstep(.28,.68,transport+roll.x*.42),old);
 float jet=exp(-pow(crossWake/width,2.));
 float thrust=.57*exp(-travel*.29);
 float wash=stern*((.23+thrust)*jet+1.19*prop)*exp(-travel*.047);
 float margin=10.5+age*.45+(transport-.5)*min(age*1.3,6.)+1.7*roll.y;
 float vortices=exp(-abs(crossWake-margin)/(1.39+age*.16))*
   (.22+1.24*smoothstep(.21,.77,transport+.64*roll.x));
 float shoulder=exp(-abs(crossWake-11.91)/1.94)*(1.-smoothstep(87.,138.,d));
 // The train along the shell reforms in short patches when
 // released water overtakes a local trough in the incident chop.
 float contact=froth(bubbles*vec2(.25,.16)+curl*.67);
 shoulder*=mix(.12+1.08*smoothstep(.28,.69,contact+.26*roll.y),1.,stern);
 float bow=crossWake-7.2-min(4.3,d*.34)-d*.19;
 float crest=exp(-abs(bow)/(2.67+d*.022))*(.23+.93*tuft);
 float edge=(crest*.18*smoothstep(.38,.91,load)+shoulder*(.12+.71*smoothstep(.31,.69,field+.31*curl.x)))*exp(-d*.009);
 float white=wash+edge+stern*vortices*.62*exp(-age*.052);
 float boil=froth(bubbles*.54+roll*.62);
 white+=stern*jet*exp(-travel*.37)*smoothstep(.46,.81,boil)*.73;
 float drift=exp(-crossWake/(10.+age*.63))*stern*exp(-age*.022);
 float density=smoothstep(.035,.68,white+.21*drift);
 // Include vertical travel in the foam coordinates so streaks
 // retain fine structure on the steep side of a folding roller.
 vec2 fizz=bubbles+.32*curl+.087*roll+vec2(.43,-.86)*relief;
 float micro=froth(fizz*24.+.61*travel)*.53+froth(fizz*43.-travel)*.47;
 float spray=smoothstep(.65,.88,micro)*density;
 float filaments=(lace*.31+threads*.24)*(.34+speck*.75+.38*micro);
 float mass=clamp(white*(.38+tuft*.51)+.21*(cells-.5),0.,.91);
 float breaks=smoothstep(.31,.74,cells*.6+field*.4);
 float foam=clamp(mass*(.34+.78*breaks)+density*filaments*.81,0.,1.);
 foam=foam*(.46+.89*micro+.13*speck)+.55*spray;
 foam*=1.-.38*breaking;
 foam+=density*.48*smoothstep(.47,.73,boil*.43+micro*.57);
 // Clear-water pockets rise through the freshly aerated core. Keep
 // the bubbles below visible where the opaque surface film ruptures.
 float pockets=stern*exp(-age*.33)*smoothstep(.22,.71,core)*
     smoothstep(.32,.69,.6*froth(bubbles*.83+roll)+.4*speck);
 // Light scattered below the surface survives longer than the
 // torn film. Eddy depth and curl modulate the self-shadowed troughs.
 float depth=stern*exp(-pow(crossWake/(width+3.2),2.))*exp(-travel*.066);
 float laceEdge=smoothstep(.23,.7,prop);
 foam*=1.-.56*pockets;
 foam*=1.-depth*(.39-.42*laceEdge);
 // Intersecting pressure ridges turn the shear layers over in
 // short, asymmetric bursts. Preserve the darker lee of each crest.
 vec2 shearFront=flow*vec2(.62,.26)+.94*roll+2.1*curl;
 float overturn=.67*froth(shearFront)+.33*froth(shearFront*2.83+gradient);
 float ridge=depth*(.19+.81*laceEdge)*smoothstep(.41,.74,overturn)*(.32+.68*tuft);
 foam+=ridge*(.47+.49*lace)*(.55+.64*micro);
 foam+=.095*drift*threads*(.35+.65*tuft);
 // Stretch thin strings of old foam around clear water outside the
 // propeller wash. These filaments drift more slowly than its core.
 vec2 rim=bubbles*vec2(.74,.43)+roll*.34+curl*1.85+.15*travel*vec2(handed,.18);
 float envelope=froth(rim)*.53+froth(rim*2.73)*.32+froth(rim*7.1)*.15;
 float filament=1.-smoothstep(.004,.05,abs(envelope-.49+.045*(micro-.5)));
 float skirt=width+4.8+min(14.,travel*.29)*(.62+.71*pulse+.18*handed);
 float fringe=stern*exp(-travel*.048)*exp(-abs(crossWake-skirt)/5.13);
 foam+=fringe*filament*tuft*.92*(.35+.76*speck+.53*micro);
 foam*=1.-.47*depth*core*(1.-laceEdge);
 // Anisotropic foam filaments stream along the two turbulent
 // shear layers. Preserve dark clearings between their broken caps.
 vec2 shreds=(bubbles+.48*roll+.91*curl)*vec2(4.7,1.74);
 float strands=.51*froth(shreds)+.32*froth(shreds*2.83)+.17*froth(shreds*6.3);
 // Break foam into patches above rising plumes, leaving streaks in
 // the shear. Advect submerged air with the faster propeller current.
 vec2 plume=(flow+1.71*curl+.43*roll)*vec2(.63,.25);
 float air=.63*froth(plume)+.37*froth(plume*2.84);
 float eruption=smoothstep(.35,.68,air+.21*(boil-.5));
 float vein=smoothstep(.51,.72,strands+.19*(micro-.5));
 float fresh=depth*exp(-travel*.22);
 float split=smoothstep(.13,.59,prop);
 foam*=1.-fresh*(.39-.34*split);
 foam+=fresh*(.28+.6*split)*vein*(.53+.88*speck);
 foam+=fresh*(.42+.43*split)*eruption*(.32+.68*strands+.47*micro);
 // Aerated streaks wind around the low-pressure core. Brighten
 // narrow curling borders instead of filling in their interiors.
 float seam=1.-smoothstep(.009,.074,abs(overturn+.09*(field-.5)-.52));
 foam+=depth*split*seam*(.19+.66*tuft+.38*micro);
 foam*=1.-.39*depth*(1.-split)*core;
 // Opposing eddies pull torn sheets back across the low-pressure
 // centre at different ages, leaving open water between the sheets.
 float returning=smoothstep(.45,.76,air+.22*roll.x-.12*curl.y);
 foam+=core*depth*returning*(.51*seam+.27*threads+.39*lace)*(.42+tuft);
 // Short oblique crests in the jet. Shear folds each ridge toward
 // its neighbour. Break the lip into threads as it loses energy.
 vec2 crestUV=vec2(p.x*.18,p.y*.56+.22*p.x)+.49*roll;
 float front=froth(crestUV)+.32*(cells-.5)+.19*gradient.y;
 float lip=1.-smoothstep(.012,.105,abs(front-.54));
 float lobe=depth*core*exp(-travel*.26)*smoothstep(.24,.6,boil+.22*curl.y);
 foam+=lobe*(.92*lip+.45*threads+.27*lace)*(.67+.65*micro);
 foam+=fringe*filament*(.37+.53*speck);
 // Older foam accumulates in the convergent margins of the
 // outward-moving vortices. Follow the released parcel through turns.
 float spreadAge=sqrt(max(0.,age));
 float border=6.2+spreadAge*(2.68+1.27*pulse+1.68*(surge-.5))+3.47*roll.x;
 float bank=exp(-abs(crossWake-border)/(1.51+.54*spreadAge));
 float fork=smoothstep(.39,.58,envelope+.13*curl.y);
 float folding=bank*stern*smoothstep(.4,3.7,travel)*exp(-age*.033);
 folding*=mix(1.,.064+1.13*smoothstep(.38,.69,transport+curl.y*.68),old);
 folding*=clamp(.91-turn+.72*(surge-.5),.09,1.38);
 foam+=folding*(.31*fork+.68*filament+.52*threads)*(.46+.86*tuft);
 // Burst bubbles expose deep troughs between breaking lips.
 float hole=smoothstep(.47,.72,air-.26*roll.x+.2*gradient.y);
 foam*=1.-.56*hole*fresh;
 foam+=fresh*(.42*threads+.56*filament+.39*seam)*(.59+.74*micro);
 foam+=old*drift*returning*(.63*lace+.74*threads+.24*tuft);
 // Keep the torn film on the rising lip. Between breakers the viewer
 // sees green water through the submerged cloud of entrained air.
 float lipHeight=relief+.32*(cells-.5)+.25*(micro-.5)+.14*(tuft-.5);
 float jetZone=depth*exp(-travel*.1);
 float top=smoothstep(.29,.79,lipHeight);
 float trough=jetZone*(1.-smoothstep(.055,.28,lipHeight));
 foam=foam*(1.-.51*trough)+top*(.26+.37*tuft+.42*threads);
 // The thin film opens as adjacent eddies diverge. Concentrate air
 // at the jagged edge of each opening, moving with the same plume.
 float rupture=air+.32*(cells-.5)+.19*gradient.x+.14*(micro-.5);
 float splitFilm=jetZone*smoothstep(.47,.71,rupture);
 float tornLip=jetZone*(1.-smoothstep(.009,.063,abs(rupture-.51)));
 foam*=1.-.63*splitFilm;
 foam+=tornLip*(.26+.59*threads+.47*vein);
 // Thin interlocking streaks at the edges of newly released bubbles.
 float fringeLine=1.-smoothstep(.008,.05,abs(strands+.11*gradient.x-.52));
 foam+=jetZone*fringeLine*(.17+.51*tuft+.45*seam);
 // A sheet of whitewater drapes over the loaded shoulder. The
 // opposite bank sheds narrow lace around pockets of darker water.
 float shoulderAir=depth*smoothstep(.13,.76,prop);
 float entrain=shoulderAir*smoothstep(.23,.68,overturn+.24*roll.y);
 foam=foam*(1.-.43*jetZone*core*(1.-shoulderAir))+
      entrain*(.61+.56*threads+.36*breaks+.41*micro);
 foam+=jetZone*core*smoothstep(.57,.83,overturn+.18*curl.x)*(.29*lace+.61*lip+.21*micro);
 // Entrained air rolls across the axial trough in broken sheets.
 // Fade each tongue before the slow outer wake takes over.
 float tongue=stern*exp(-travel*.104)*core*
    smoothstep(.34,.72,surge+.32*curl.y+.22*roll.x);
 // As the fast jet slows, its margins roll inwards and overlap.
 // Accumulate torn foam on the upstream face of these eddies.
 // Backtraced ribbons shear toward the centre as their momentum
 // drops. Open intermittent gaps on the outward-moving side.
 float slack=stern*smoothstep(2.,8.,travel)*exp(-age*.038);
 float fold=froth(rolled*vec2(.082,.058)+.5*curl);
 float ribbon=exp(-abs(rolled.x+7.2*(fold-.5))/(3.2+.32*age));
 foam*=1.-slack*.83*smoothstep(.46,.79,fold+.24*roll.x);
 float convergence=slack*ribbon*
    smoothstep(.21,.61,1.-fold+.23*curl.x-.22*gradient.y);
 float bend=froth(rolled*vec2(.19,.123)+1.12*curl+.43*roll);
 float eddyEdge=1.-smoothstep(.011,.144,abs(bend-.53));
 foam+=convergence*(.54+1.28*eddyEdge)*(.33+.81*threads+.6*lace+.77*tuft);
 float inner=early*core*smoothstep(.03,.36,billow+.52*gradient.x+.17*curl.x);
 foam+=inner*(.51+.87*seam+.53*threads+.82*lace);
 float frothy=clamp(.19+.54*threads+.36*lace+.81*vein+.32*seam,0.,1.);
 foam+=tongue*frothy*(.37+.82*tuft);
 float suspended=.16*convergence+.23*tongue+.25*folding+((.49+.16*split)*depth+drift*.36+white*.22)*(.59+tuft*.4)*(1.-.27*pockets);
 // A screw under load stirs the slip before the vessel reaches cruise.
 float power=mix(load,smoothstep(0.,.24,load),stern*exp(-travel*.19));
 float strength=smoothstep(0.,6.,d)*(1.-smoothstep(610.,780.,d))*power;
 strength*=1.-.47*smoothstep(14.,36.,age);
 float filmEdge=smoothstep(5.,12.,crossWake)*fresh;
 float veil=1.-jetZone*(.29+.38*hole);
 float alpha=clamp(foam*.89+suspended*veil,0.,.96)*strength*(1.-filmEdge*.68);
 alpha*=(1.-.48*pockets)*(1.-.43*fresh*hole);
 alpha=mix(alpha,.89,top*strength)*(1.-.39*splitFilm);
 vec3 oxygen=mix(vec3(.107,.188,.201),vec3(.342,.462,.428),tuft);
 vec3 caps=vec3(.68,.722,.721)+.128*speck+.108*micro+.072*tuft;
 oxygen+=vec3(.139,.21,.17)*depth*(.65+air)*(1.-.58*core);
 caps*=.82+.22*boil+.12*roll.y+.14*vein;
 vec3 normal=normalize(slope);
 vec3 light=vec3(dot(sun.xz,vec2(-boat.w,boat.z)),sun.y,-dot(sun.xz,boat.zw));
 float churn=depth*smoothstep(.1,.64,wave.w);
 float sunward=max(0.,dot(light,normal));
 caps*=mix(1.,.59+.51*sunward+.085*top,depth);
 oxygen*=mix(1.,.49+.77*sunward,depth)*(1.-.42*trough);
 vec3 c=mix(oxygen,caps,smoothstep(.115,.83,foam+.13*breaks+churn*(.112+.31*micro)));

 // Optically thick broken water masks sun glitter. Project the
 // bright foam onto the advancing lip and leave the lee face green.
 float nearJet=stern*load*exp(-travel*.117-lateral*lateral/87.);
 float pressure=lipHeight+.12*normal.z+.26*(tuft-.5)+.14*(strands-.5);
 float fracture=smoothstep(.21,.48,pressure+.27*(speck-.5));
 float edgeFoam=smoothstep(.38,.74,.65*threads+.47*lace+.46*vein);
 float aerated=exp(-travel*.33)*smoothstep(.6,2.8,crossWake)*(1.-smoothstep(4.,8.,crossWake));
 float capFilm=aerated*(.21+.58*edgeFoam+.41*threads+.36*tuft);
 float foamCover=clamp(.61*edgeFoam+.23*filament+capFilm,0.,1.);
 // Small cap fragments survive a collapsing roller. Keep the
 // gaps between them translucent in the low-pressure channel.
 float flecks=smoothstep(.42,.81,.41*lace+.52*vein+.53*threads);
 float scatter=exp(-travel*.17-lateral*lateral/32.)*flecks;
 // Foam fragments can overlap. Combine their covered areas so
 // the downstream face retains detail even under a spilling crest.
 float broken=1.-(1.-fracture*(.51+.49*edgeFoam))*
    (1.-foamCover*(.79+.21*top))*(1.-.46*scatter);
 vec3 deep=vec3(.063,.174,.166)+vec3(.094,.125,.134)*tuft;
 vec3 spindrift=vec3(.81,.865,.856)*(.83+.18*sunward+.17*micro);
 vec3 turbulent=mix(deep,spindrift,broken);
 turbulent*=.91+.16*sunward+.09*top;
 // Aerated rollers are optically thick even on the shaded flank.
 // White crests occlude the smooth specular surface beneath them.
 float roller=nearJet*smoothstep(.18,.66,relief+.27*(cells-.5));
 float sheets=smoothstep(.19,.73,tuft+.34*roll.x+.23*threads);
 float brokenFace=froth(fizz*vec2(5.8,7.2)+roll)*.58+.42*micro;
 float tipping=clamp(roller*(.86+.47*sheets)+nearJet*prop*.46,0.,1.);
 tipping*=.14+.86*smoothstep(.34,.69,brokenFace+.12*threads+.29*roll.x);
 vec3 frothColor=spindrift*(.61+.26*sunward+.11*speck+.23*brokenFace);
 turbulent=mix(turbulent,frothColor,tipping);
 c=mix(c,turbulent,nearJet*.75);
 c=mix(c,frothColor,tipping*.69);
 // Let the geometry expose dark water immediately under a spilling
 // crest, even when the surface film would otherwise be continuous.
 float channel=nearJet*exp(-parcel.x*parcel.x*.071);
 float spill=smoothstep(.21,.47,relief+.21*(brokenFace-.5)+.087*normal.z);
 float shadowed=(1.-smoothstep(.07,.24,relief))*(1.-.68*flecks);
 c=mix(c,deep,.68*channel*shadowed);
 float perforation=smoothstep(.27,.72,brokenFace+.56*roll.x+.19*threads);
 c=mix(c,spindrift,channel*spill*perforation*.76);
 c=mix(c,deep,.56*channel*spill*(1.-perforation));
 float foamGap=nearJet*smoothstep(.12,.49,relief)*
    smoothstep(.36,.69,air+.28*gradient.x+.39*roll.y+.27*(cells-.5));
 c=mix(c,deep,foamGap*(.81-.49*threads));
 alpha=mix(alpha,max(alpha,.59+.36*broken),nearJet);
 alpha=mix(alpha,.97,tipping);
 float scatterLight=nearJet*(.37*tongue+.56*split)*frothy;
 scatterLight+=(1.-scatterLight)*roller*(.39+.61*vein)*(.32+.68*tuft);
 c=mix(c,spindrift,scatterLight);
 // Steep backs occlude the low sun. Newly exposed lips retain
 // a broken line of bubbles above the shaded trough.
 float curlLight=nearJet*smoothstep(.09,.37,relief);
 float crestRim=curlLight*smoothstep(.34,.74,normal.y+.27*(cells-.5));
 c=mix(c,spindrift,crestRim*(.29+.33*threads+.25*vein));
 float leeShade=curlLight*(1.-smoothstep(.02,.69,sunward));
 c=mix(c,deep,leeShade*(.42-.21*vein));
 c=mix(c,spindrift,curlLight*smoothstep(.38,.82,.62*tuft+.41*vein+.26*threads));
 #endif
 c*=.8+.2*sunshine(vec3(point.x,wave.w,point.y));
 color=vec4(fog(c,length(eye-vec3(point.x,.1,point.y))),alpha);
}`;
// Rows 0..12 span the hull. Successive rows store the historical
// stern position, heading, release distance and age in simulated seconds.
// Reuse both buffers and reconstruct from the route on every seek.
export function wakeTrail(track: ReturnType<typeof course>) {
  const samples = new Float32Array(400),
    history = new Float32Array(400);
  return (seconds: number, longitudinal = 1) => {
    const b = track.at(seconds);
    for (let i = 0; i < 100; i++) {
      const age = Math.min(
          seconds,
          i <= 12 ? 0 : 0.12 * (i - 12) + 0.0147 * (i - 12) ** 2,
        ),
        p = age ? track.past(seconds, age) : b,
        ahead = 48 - Math.min(i, 12) * 8;
      // Continue the distance coordinate under the hull without a seam.
      history.set([p.dx, p.dz, p.s + ahead + 48, age], 4 * i);
      samples.set(
        [
          p.x + ahead * longitudinal * p.dx,
          p.z + ahead * longitudinal * p.dz,
          b.s - p.s + 48 - ahead,
          (p.propulsion * p.speed) / (longitudinal < 0.5 ? 15 : 7.5),
        ],
        i * 4,
      );
    }
    return { samples, history };
  };
}

export function wake(
  gl: WebGL2RenderingContext,
  device: Gpu,
  track: ReturnType<typeof course>,
) {
  const use = device.program(vertex, fragment),
    sample = wakeTrail(track);
  return (apply: Apply, seconds: number, longitudinal = 1) => {
    const u = apply(use),
      { samples, history } = sample(seconds, longitudinal);
    gl.uniform4fv(u["trail[0]"]!, samples);
    gl.uniform4fv(u["history[0]"]!, history);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.depthMask(false);
    // 100 physical history rows plus 148 refinements along the hull and jets.
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 2 * (100 + 148), 160);
    gl.depthMask(true);
    gl.disable(gl.BLEND);
  };
}
