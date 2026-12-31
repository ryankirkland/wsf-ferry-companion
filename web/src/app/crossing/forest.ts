import { uphillMarkings } from "./uphill";
import { stones } from "./stones";
import { unionMarkings } from "./unionStreet";
import { avenueFrame } from "./alaskan";
import { canyonLight, roofProjection } from "./skyline";
import { groveSize, visibleGroves, type Frustum } from "./groves";
import { canopy, canopyColumns, clearings } from "./canopy";
import { common } from "./ocean";
import type { Gpu } from "./gpu";

// Keep the land surface and vegetation below the fixed pier decks.
export const pier57 = `
uniform sampler2D streets;
#ifdef WESTERN_RAMP
uniform sampler2D westernRoads;
float westernStreet(vec2 p,bool filterRoad){
 vec2 delta=(p-WESTERN_RAMP)*vec2(WESTERN_SCALE,1.);
 float edge=max(abs(delta.x),abs(delta.y));
 if(edge>1020.)return 0.;
 vec2 uv=delta/2048.+.5;
 float weight=1.-smoothstep(940.,1020.,edge);
 #ifdef SOUTHWORTH
 // A road texel spans two metres. Filter the classified shoulder
 // pixels on the ground only. Tree culling still uses the raw mask.
 if(filterRoad){
   vec2 offset=vec2(.65,.65)/1024.;
   return weight*.25*(textureLod(westernRoads,uv+offset,0.).r+
     textureLod(westernRoads,uv-offset,0.).r+
     textureLod(westernRoads,uv+vec2(offset.x,-offset.y),0.).r+
     textureLod(westernRoads,uv+vec2(-offset.x,offset.y),0.).r);
 }
 #endif
 return textureLod(westernRoads,uv,0.).r*weight;
}
#endif
#ifdef SOUTHWORTH
// Inverse of the shore-side queue frame. The three mapped parking
// aisles share one surface, rounded where the last aisle turns back.
vec2 southworthPlaza(vec2 p){
 return mat2(.9992001,-.0399893,.0399893,.9992001)*(p-SOUTHWORTH-vec2(-163.,116.));
}
float southworthLot(vec2 q){
 vec2 corner=abs(q-vec2(-36.,17.))-vec2(77.,32.);
 return length(max(corner,vec2(0.)))+min(0.,max(corner.x,corner.y))-13.;
}
#endif
vec2 parcelUV(vec2 p){
 #ifdef NORTH_SOUND
 return (p+vec2(4000,28500))/vec2(32768,32768);
 #elif defined(WESTERN_RAMP)
 return (p+vec2(4000,8750))/vec2(32768,16384);
 #else
 return (p + vec2(4000,12000))/vec2(32768,16384);
 #endif
}
#ifdef REGIONAL
float localStreet(vec2 p){
 bool first=distance(p,PORT_A)<distance(p,PORT_B);
 vec2 delta=p-(first?PORT_A:PORT_B);
 vec2 uv=delta/vec2(2048.,4096.)+vec2(.5,first?.25:.75);
 return textureLod(streets,uv,0.).r*(1.-smoothstep(940.,1020.,max(abs(delta.x),abs(delta.y))));
}
#endif
vec2 roadUV(vec2 p){
 return (p.x>10000.?p-vec2(18432.,-6800.):p+vec2(1380.,2048.))/4096.;
}
bool inTown(vec2 p){
#ifdef REGIONAL
 return false;
#endif
 return (p.x>20482.&&p.x<22525.&&p.y> -6795.&&p.y< -2706.)||
        (p.x> -1376.&&p.x<665.&&abs(p.y)<2043.);
}
vec2 overflowPier(vec2 p){
 return abs(mat2(.999532,-.030588,.030588,.999532)*(p-vec2(21606.,-4239.)));
}
// Grade the industrial shoreline separately from the West Seattle bluff.
float portEdge(vec2 p){
 vec2 yards=abs(p-vec2(20680.,-1740.))-vec2(1190.,1460.);
 vec2 wharf=abs(p-vec2(21521.,-3630.))-vec2(331.,500.);
 vec2 west=abs(p-vec2(19420.,-1630.))-vec2(510.,920.);
 return min(max(west.x,west.y),min(max(yards.x,yards.y),max(wharf.x,wharf.y)));
}
bool pier57(vec2 p){return p.x>=21240.&&p.x<=21405.&&p.y>=-4940.&&p.y<=-4878.;}
`;
export const relief =
  common +
  pier57 +
  `
${avenueFrame}
uniform sampler2D lots;
uniform vec2 origin;
uniform float stepSize;
uniform float qualityStep;
#if defined(REGIONAL) || defined(WESTERN_RAMP)
float slipGap(vec2 p,vec2 axis,float reach){
 vec2 q=abs(vec2(dot(p,axis)+reach*.5+43.,dot(p,vec2(-axis.y,axis.x))));
 return max(q.x-reach*.5-57.,q.y-31.);
}
float grade(vec2 p){
 #ifdef SOUTHWORTH
 float apron=smoothstep(0.,114.,southworthLot(southworthPlaza(p)));
 #else
 float apron=1.;
 #endif
 #ifdef WESTERN_RAMP
 // Preserve the level apron, then blend the approach into the hillside
 // across a full block so the road does not fold at the toll booths.
 return apron*smoothstep(0.,146.,slipGap(p-WESTERN_RAMP,WESTERN_AXIS,WESTERN_REACH));
 #else
 return apron*smoothstep(0.,42.,min(slipGap(p-PORT_A,AXIS_A,REACH_A),slipGap(p-PORT_B,AXIS_B,REACH_B)));
 #endif
}
#endif
float elevation(vec2 p,float d){
 float rise=.11+.23*n(p*.002)+.085*n(p*.018);
 float city=smoothstep(20200.,21400.,p.x)+1.-smoothstep(200.,1200.,length(p));
 float hills=(1.-exp(-max(0.,d-10.)*.003))*rise*360.;
 #ifdef EAGLE_HARBOR
 // Low benches around Winslow, with a gradual climb inland.
 hills*=mix(.38,1.,smoothstep(250.,840.,length(p-vec2(8510.,-6820.))));
 #endif
 float height=min(d*.14,1.4)+hills*mix(1.,.39,city);
 // Suppress random lumps under the city. Downtown climbs east
 // from the waterfront, with a flatter apron south of Pioneer Square.
 #ifdef WESTERN_RAMP
 height=mix(min(2.8,height),height,grade(p));
 #endif
 #ifdef REGIONAL
 return mix(min(2.8,height),min(d*.14,1.4)+hills*.68,grade(p));
 #endif
 if(inTown(p)){
   float streetRise=max(0.,p.x-21610.-min(0.,p.y+4500.)*.45);
   float cityHeight=3.51+min(66.,streetRise*.086)*(1.-smoothstep(-4400.,-3650.,p.y));
   // Pioneer Square occupies a low shelf south of the downtown
   // slope. Ease toward the steeper grade beyond Third Avenue.
   float shelf=smoothstep(-4700.,-4390.,p.y)*(1.-smoothstep(22060.,22440.,p.x));
   cityHeight=mix(cityHeight,3.51+min(streetRise,480.)*.011*(1.-smoothstep(-4200.,-3710.,p.y)),shelf);
   if(p.x<1000.)cityHeight=2.9+min(31.,max(0.,d-30.)*.091);
   vec2 border=p.x>10000.?vec2(1020.,2042.)-abs(p-vec2(21504.,-4752.)):vec2(1020.,2042.)-abs(p-vec2(-356.,0.));
   float coastBlend=smoothstep(0.,18.,d);
   height=mix(height,cityHeight,coastBlend*smoothstep(0.,360.,min(border.x,border.y)));
 }
 // Keep the fountain park plaza level up to the shipyard retaining
 // wall, then spread the grade change over the next two blocks.
 float plaza=max(abs(p.x+84.)-53.,abs(p.y-54.)-57.);
 height=mix(min(height,2.92),height,smoothstep(0.,88.,plaza));
 // Carry the grade under adjacent foundations as well as terrain.
 vec2 parking=overflowPier(p);
 float pier=max(parking.x-134.,parking.y-79.);
 height=mix(min(height,3.12),height,smoothstep(41.,125.,pier));
 // The diagonal apron is fixed at 3.60 m. Include the full
 // diagonal of a 40 m terrain cell so neither triangle covers it.
 if(p.x>21200.&&p.x<21810.&&p.y< -4400.&&p.y> -5200.){
   vec2 curb=northAvenue(p)-vec2(11.,174.);
   // Past the north end of the flat traffic deck, recover the
   // original slope by Western Avenue at the Union Street bridge.
   float along=smoothstep(57.,p.y< -4784. ? 78. : 127.,curb.y);
   float across=smoothstep(57.,127.,curb.x);
   height=mix(min(height,3.51),height,max(across,along));
 }
 #ifdef BREMERTON_RIDGES
 // Low Bay Street bench, rising to the county campus. Keep the eastern
 // bluff steeper and the creek valley below the surrounding ridge.
 if(p.y>1380.&&p.y<4300.&&abs(p.x)<2400.&&d>0.){
   float local=smoothstep(1380.,1510.,p.y)*(1.-smoothstep(3000.,4300.,p.y))*
     (1.-smoothstep(1500.,2400.,abs(p.x)));
   float east=smoothstep(-170.,210.,p.x);
   float valley=1.-smoothstep(20.,265.,abs(p.x+425.));
   float grade=smoothstep(0.,mix(590.,520.,east),max(0.,d-mix(69.,4.,east)));
   float relief=grade*(50.+east*7.-valley*21.+13.*(n(p*.005)-.5));
   height=mix(height,min(3.3,d*.19)+relief,local);
 }
 #endif
 float margin=portEdge(p);
 if(margin<180.)height=mix(min(height,2.76),height,smoothstep(0.,180.,margin));
 return height;
}
#ifdef EAGLE_HARBOR
float terminalGrade(vec2 p){
 vec2 q=abs(mat2(.91,-.414,.414,.91)*(p-vec2(8550.,-6780.)));
 vec2 road=abs(mat2(.758,-.652,.652,.758)*(p-vec2(8445.,-6837.)));
 return smoothstep(0.,83.,min(max(q.x-112.,q.y-60.),max(road.x-59.,road.y-19.)));
}
#endif
float bankLevel(vec2 p,float d){
 float detailHeight=max(0.,n(p*.16)-.39)*4.*smoothstep(-6.,2.,d);
 if(p.x>800.&&p.x<12500.){
   // Keep ungraded rock outcrops off the prepared house pads.
   float plot=textureLod(lots,parcelUV(p),0.).r;
   float bluff=smoothstep(.37,.76,n(p*.039)*.68+.32*n(p*.011));
   detailHeight+=bluff*2.53*smoothstep(1.,10.,d)*(1.-smoothstep(12.,30.,d));
   // Shallow beaches roll up to a steeper scarp. Retain the same
   // triangle interpolation for roots, shoreline stones and shadows.
   float shelf=(1.-bluff)*smoothstep(-1.,4.,d)*(1.-smoothstep(10.,20.,d));
   detailHeight=mix(detailHeight,.035*d-.14*min(10.,d),shelf);
   detailHeight*=1.-smoothstep(.16,.82,plot);
 }
 float h=elevation(p,d)+(inTown(p)?0.:detailHeight);
 #ifndef REGIONAL
 if(portEdge(p)<0.)h=min(h,2.8);
 #endif
 #ifdef EAGLE_HARBOR
 h=mix(min(2.83,h),h,terminalGrade(p));
 #endif
 #if defined(REGIONAL) || defined(WESTERN_RAMP)
 h=mix(min(h,2.85),h,grade(p));
 #endif
 #ifdef SOUTHWORTH
 // Keep the approach just below the fixed crosswalk and pier deck.
 h=mix(h,3.39,smoothstep(5.,15.,d)*(1.-smoothstep(15.,32.,southworthLot(southworthPlaza(p)))));
 #endif
 return h;
}
// Interpolate the actual land triangle under small plants. Sampling
// relief at the stem alone can bury a crown between two high vertices.
float triangleHeight(vec2 p,float cell){
 vec2 base=floor(p/cell)*cell;
 vec2 f=(p-base)/cell;
 if(f.x+f.y>1.){base+=cell;cell=-cell;f=1.-f;}
 vec2 east=base+vec2(cell,0.),south=base+vec2(0.,cell);
 return bankLevel(base,shore(base))*(1.-f.x-f.y)+
        bankLevel(east,shore(east))*f.x+bankLevel(south,shore(south))*f.y;
}
float bankRoot(vec2 p){return triangleHeight(p,10.*qualityStep);}
float streetGrade(vec2 p){
 // Use the same triangle as the road underneath the parked vehicles,
 // signal poles and tree trunks. The roof atlas has no camera grid.
 if(qualityStep>0.&&p.x>21715.&&p.x<22270.&&abs(p.y+4510.+.62*(p.x-21700.))<14.){
   vec2 delta=abs(p-eye.xz);
   float range=max(delta.x,delta.y);
   float spacing=range<1250.?10.:(range<5000.?40.:120.);
   return triangleHeight(p,spacing*qualityStep);
 }
 return elevation(p,shore(p));
}
out vec3 world;
centroid out vec3 detail;
`;
const bank =
  relief +
  `
void main(){
 int i=gl_VertexID/2;
 int span=1+int(256./qualityStep);
 vec2 grid=vec2(i%span,i/span+gl_VertexID%2);
 vec2 p=origin+grid*stepSize;
 float d=shore(p);
 float height=bankLevel(p,d);
 // Meet the fixed decks at their landward seams. Fade out the
 // procedural relief across the surrounding blocks.
 // Include both neighboring vertices on the coarsest 40 m grid.
 float road=max(abs(p.x-21600.)-40.,abs(p.y+4498.)-105.);
 height=mix(3.51,height,smoothstep(0.,32.,road));
 vec2 apron=abs(mat2(.696707,-.717356,.717356,.696707)*(p-vec2(-49.,-26.)));
 float edge=max(apron.x-60.,apron.y-56.);
 height=mix(min(height,2.86),height,smoothstep(0.,16.,edge));
 world=vec3(p.x,height,p.y);
 detail=vec3(d,stepSize/qualityStep,0.);
 gl_Position=project(world);
}`;
const ground =
  common +
  roofProjection +
  canyonLight +
  pier57 +
  `
${avenueFrame}
uniform sampler2D lots,rockContact;
uniform vec2 stoneCenter;
in vec3 world;
${unionMarkings}
${uphillMarkings}
centroid in vec3 detail;
out vec4 color;
void main(){
 vec2 p=world.xz;
 // At distance a single terrain triangle can span multiple blocks.
 // Clip inside the solid road and sidewalks even on the 160 m grid.
 #ifdef REGIONAL
 if(world.y<0.)discard;
 #else
 if(p.x>21200.&&all(lessThan(northAvenue(p),vec2(10.9,173.99))))discard;
 if(outsideWall(p)||underPark(p)||underWharf(p)||underPier56(p)||pier57(p)||all(lessThan(overflowPier(p),vec2(133.5,78.)))||world.y<0.||(p.x>21430.&&p.x<21595.&&p.y> -4585.&&p.y< -4400.))discard;
 #endif
 float range=max(abs(p.x-eye.x),abs(p.y-eye.z));
 if((detail.y>20.&&range<1250.)||(detail.y>60.&&range<5000.))discard;
 float d=shore(p);
 float rocky=n(p*.45)*.35+n(p*.13)*.4+n(p*2.)*.25;
 vec3 beach=mix(vec3(.135,.149,.135),vec3(.63,.577,.477),rocky);
 vec3 trees=vec3(.082,.151,.116)*(.34+rocky);
 vec3 c=mix(beach,trees,smoothstep(9.,22.,d+rocky*8.-6.*n(p*.046)));
 float lawn=texture(lots,parcelUV(p)).r;
 c=mix(c,vec3(.23,.265,.132)*(.58+rocky),lawn*smoothstep(6.,14.,d));
 if(p.x>800.&&p.x<12500.){
   // Gravel beaches interrupted by darker, wet cobble shelves.
   float gravel=smoothstep(.24,.68,n(p*.021)+.31*(rocky-.5));
   vec3 cobble=mix(vec3(.132,.141,.128),vec3(.58,.53,.46),rocky*rocky);
   vec3 drift=mix(cobble,beach*1.23,gravel);
   drift*=.51+.49*smoothstep(.2,5.5,d+rocky*2.);
   float bank=smoothstep(3.,8.,d-gravel*6.+rocky*4.);
   c=mix(drift,c*(.76+.43*n(p*.092)),bank);
   // Broken patches of wrack, exposed rock and darker understory.
   float cover=smoothstep(.19,.63,n(p*.037)+.32*(rocky-.5));
   float lip=smoothstep(2.,13.,d+4.*rocky-4.*gravel);
   c=mix(c,trees*(.5+.69*rocky),lip*cover*(1.-smoothstep(19.,44.,d))*.92);
   if(d<26.&&distance(p,eye.xz)<730.){
     float contact=textureLod(rockContact,(p-stoneCenter)/1664.+.5,0.).r;
     c*=1.-.64*contact*(1.-smoothstep(470.,730.,distance(p,eye.xz)));
   }
   // Outside the ferry shadow map, sample the developed lot in
   // the direction of the sun at the height of a wall and a ridge.
   vec2 yard=parcelUV(p);
   vec2 slope=sun.xz/(sun.y*vec2(32768,16384));
   float wall=texture(lots,yard+slope*3.6).r;
   float ridge=texture(lots,yard+slope*7.3).r;
   float shade=smoothstep(.61,.99,max(wall,.94*ridge));
   c*=mix(vec3(1.),vec3(.61,.68,.76),shade);
   c*=1.-.18*smoothstep(.72,.98,lawn);
 }
 #ifdef REGIONAL
 float asphalt=localStreet(p)*smoothstep(1.,5.,d);
 c=mix(c,mix(vec3(.39,.387,.35),vec3(.22,.229,.227),smoothstep(.47,.69,asphalt))*(.77+.39*rocky),smoothstep(.08,.4,asphalt));
 if(min(distance(p,PORT_A),distance(p,PORT_B))<870.)c*=.62+.38*visibility(world+vec3(0.,.8,0.),sun);
 #else
 #ifdef WESTERN_RAMP
 float asphalt=westernStreet(p,true)*smoothstep(1.,5.,d);
 #ifdef SOUTHWORTH
 vec3 shoulder=mix(vec3(.249,.251,.212),vec3(.201,.21,.21),smoothstep(.27,.65,asphalt));
 c=mix(c,shoulder*(.79+.36*rocky),smoothstep(.09,.47,asphalt+.12*(rocky-.5)));
 #else
 c=mix(c,mix(vec3(.39,.387,.35),vec3(.22,.229,.227),smoothstep(.47,.69,asphalt))*(.77+.39*rocky),smoothstep(.08,.4,asphalt));
 #endif
 #endif
 if(length(p)<390.||p.x>21200.){
  vec3 quay=mix(vec3(.2,.195,.184),vec3(.46,.438,.39),rocky);
  vec2 path=mat2(.72,.694,-.694,.72)*p;
  float paving=1.-smoothstep(1.5,2.,min(abs(path.x+64.),abs(path.y-5.)));
  vec3 turf=trees*vec3(2.16,1.66,1.06)*(.88+.56*n(p*.083)+.24*n(p*4.3));
  c=mix(beach*.64,mix(turf,quay,paving),smoothstep(0.,6.,d+rocky*4.));
 }
 #ifdef BREMERTON_RIDGES
 if(p.y>2020.&&p.y<2440.&&p.x> -1170.&&p.x<50.){
   float quay=smoothstep(0.,8.,d)*(1.-smoothstep(40.,104.,d));
   c=mix(c,vec3(.37,.358,.33)*(.76+.48*rocky),quay);
 }
 #endif
 if(inTown(p)&&d>1.){
   float road=texture(streets,roadUV(p)).r;
   vec2 park=mat2(14.,-12.,12.,14.)*(p-vec2(-76.,70.))/sqrt(340.);
   if(abs(park.y)<46.&&park.x> -31.&&park.x<34.)road=0.;
   float joint=min(abs(fract(p.x*.32)-.5),abs(fract(p.y*.32)-.5));
   vec3 paving=vec3(.44,.454,.45)*(.84+.31*rocky)*(.84+.16*smoothstep(.0,.033,joint));
   if(p.x>20000.||p.x< -210.)c=mix(paving*.84,trees,.56*smoothstep(.55,.77,n(p*.044)));
   c=mix(c,paving,smoothstep(.03,.31,road));
   c=mix(c,vec3(.176,.19,.207)*(.81+.34*rocky),smoothstep(.47,.84,road));
   c+=vec3(.24,.21,.15)*smoothstep(.68,.8,road)*(1.-smoothstep(.81,.92,road));
   // Paved walk between the conference center and marina. Fan
   // the joints around the recessed bed and retain the mapped roads.
   if(p.x>13.&&p.x<127.&&p.y> -225.&&p.y< -104.){
     vec2 terrace=mat2(.509666,-.860372,.860372,.509666)*(p-vec2(24.,-146.));
     vec2 offset=terrace-vec2(7.,10.);
     float arc=length(offset);
     float plaza=max(max(abs(terrace.x-9.)-35.,abs(terrace.y+41.)-22.),arc-76.);
     float rim=abs(arc-53.);
     float seam=abs(fract(arc*.48)-.5);
     vec3 flags=vec3(.632,.578,.512)*(.73+.42*rocky)*(.8+.2*smoothstep(.01,.064,seam));
     flags*=.73+.27*smoothstep(.14,.37,rim);
     float bed=min(length((terrace-vec2(18.,-40.))*vec2(.83,1.32)),
       length((terrace-vec2(29.,-42.))*vec2(.69,1.)));
     flags*=.69+.31*smoothstep(3.97,4.39,abs(bed));
     vec3 planting=mix(trees*1.19,vec3(.28,.32,.129),smoothstep(.25,.76,n(p*.82)));
     flags=mix(flags,planting,1.-smoothstep(3.7,4.1,bed));
     float coverage=(1.-smoothstep(-1.,1.,plaza))*smoothstep(.4,4.7,d)*(1.-smoothstep(.15,.6,road));
     float link=abs(terrace.x-37.);
     float quay=abs(terrace.x-43.);
     coverage=max(coverage,(1.-smoothstep(4.2,5.6,quay))*smoothstep(.31,2.,d)*
        (1.-smoothstep(22.,24.,abs(terrace.y+29.)))*(1.-smoothstep(.15,.6,road)));
     coverage=max(coverage,(1.-smoothstep(2.28,2.76,link))*smoothstep(1.,5.,d)*
       (1.-smoothstep(25.,29.,abs(terrace.y+39.)))*(1.-smoothstep(.15,.6,road)));
     c=mix(c,flags,coverage);
   }
   if(p.x>21410.&&p.x<22200.&&p.y> -4470.&&p.y< -3830.&&road<.28){
     // Match tree origins in the closest lattice. Contact under a
     // crown falls across the planting bed, not across traffic lanes.
     vec2 grid=floor(p/8.)*8.;
     float shade=0.;
     for(int i=0;i<4;i++){
       vec2 tile=grid+vec2(i%2,i/2)*sign(fract(p/8.)-.5)*8.;
       vec2 root=tile+8.*vec2(n(tile*.75),n(tile*.72+7.));
       if(n(root*.77)<.49||n(root*.009)<.13||textureLod(streets,roadUV(root),0.).r>.14)continue;
       vec2 delta=p-root;
       float well=1.-smoothstep(.92,2.39,length(delta));
       float crown=1.-smoothstep(.82,2.87,length(delta+sun.xz*1.39));
       shade=max(shade,.73*well+.42*crown);
     }
     float garden=smoothstep(.09,.28,shade)*(1.-smoothstep(.07,.26,road));
     c=mix(c,vec3(.212,.231,.156)*(.49+.87*rocky),garden);
     c*=1.-.57*min(1.,shade);
   }
   if(p.x>21330.&&p.y< -4980.)c=unionStreet(p,c);
   if(p.x>21690.&&p.x<22265.&&p.y< -4494.&&p.y> -4868.)c=uphillStreet(p,c);
   if(p.x<0.){
     float beds=1.-smoothstep(0.,3.,max(abs(park.x)-15.,abs(park.y)-46.));
     c=mix(c,mix(paving,vec3(.19,.244,.124)*(.56+rocky),smoothstep(8.,11.,abs(park.x))),beds);
     // Pedestrian links meet the outer promenade to the east.
     if(park.x>9.&&park.x<34.&&abs(park.y)<46.){
       float link=abs(mod(park.y+18.44,36.88)-18.44);
       // Bands of warm and gray pavers along the park edge, leaving
       // a narrow planted strip against the seawall.
       vec2 stones=park*vec2(1.7,2.26);
       stones.x+=.5*mod(floor(stones.y),2.);
       float tile=mix(n(floor(stones)+.5),.5,smoothstep(.28,1.,max(fwidth(stones.x),fwidth(stones.y))));
       vec3 plaza=mix(vec3(.358,.371,.366),vec3(.644,.575,.487),tile)*(.83+.32*rocky);
       float side=park.x+.095*park.y;
       float edge=26.7+5.31*smoothstep(29.,42.,abs(park.y));
       float walk=smoothstep(13.,15.,park.x)*(1.-smoothstep(edge-.4,edge,side));
       c=mix(c,plaza,max(walk,1.-smoothstep(1.6,1.91,link)));
     }
   }
   // The moving sun map covers the ferry. Farther up the hill, cast
   // the same building shadows across streets and planted setbacks.
   if((p.x>20900.&&p.x<22500.&&abs(p.y+4950.)<1550.)||length(p)<570.){
     float sunlit=visibility(world+vec3(0.,.75,0.),sun);
     c*=mix(vec3(.49,.57,.67),vec3(1.),sunlit);
   }
 }
 if(portEdge(p)<0.&&d>0.)c=vec3(.305,.305,.293)*(.82+.37*rocky);
 #endif
 #ifdef SOUTHWORTH
 vec2 q=southworthPlaza(p);
 float lotEdge=southworthLot(q);
 float pixel=max(.12,fwidth(q.x));
 if(lotEdge<2.){
   // Stalls back onto the aisles at 26, 41 and 56 m. Leave a
   // circulation lane around their ends. Fade paint below a pixel.
   float stall=abs(mod(q.x+1.4,2.8)-1.4);
   float row=abs(mod(q.y-18.5+7.5,15.)-7.5);
   float stripe=(1.-smoothstep(0.,pixel,stall))*.12/pixel;
   float bays=step(17.5,q.y)*step(q.y,53.5)*step(row,4.8)*step(abs(q.x+40.),72.);
   vec3 paving=vec3(.274,.277,.27)*(.82+.35*rocky);
   paving+=vec3(.42,.411,.37)*bays*stripe*(1.-smoothstep(1.,2.,pixel));
   c=mix(c,paving,(1.-smoothstep(-.6,1.5,lotEdge))*smoothstep(2.,8.,d));
 }
 #endif
 c*=.84+.16*n(p*.62);
 c*=.66+.37*n(p*.004+time*.01);
 c*=.69+.31*sunshine(world);
 float distanceToEye=length(world-eye);
 c=mix(c,mist,.22*smoothstep(2800.,6600.,distanceToEye));
 color=vec4(fog(c,distanceToEye),1.);
}`;
const conifer =
  relief +
  roofProjection +
  canyonLight +
  `
layout(location=0) in vec4 grove;
uniform int side;
flat out float exposure;
void main(){
 // Authored planters carry their own base elevation above the piers.
 if(side==0){
   vec2 uv=vec2(gl_VertexID%2,gl_VertexID/2);
   vec3 axis=lightCamera?normalize(vec3(-sun.z,0.,sun.x)):right;
   world=grove.xzy+grove.w*(vec3(0.,uv.y,0.)+axis*(uv.x-.5)*1.24);
   if(grove.z<0.)world.y+=streetGrade(grove.xy)-grove.z;
   bool scrub=grove.w<2.2&&grove.x<0.&&grove.y>20.;
   if(scrub)world.y-=.16*grove.w;
   detail=vec3(uv,(scrub?-2.:0.)-max(.001,n(grove.xy)));
   exposure=.94;
   gl_Position=project(world);
   return;
 }
 const int groveWidth=${groveSize};
 ivec2 cell=ivec2(grove.xy)+ivec2(gl_InstanceID%groveWidth,(gl_InstanceID/groveWidth)%groveWidth);
 if(max(cell.x,cell.y)>=side){gl_Position=vec4(2.,2.,2.,1.);return;}
 vec2 tile=origin+vec2(cell)*stepSize;
 // Reject tiles outside the horizontal view before fetching terrain,
 // parcel and road data. Include the whole tile and a generous crown
 // margin on either side. Mirror cameras reverse the vertical axis.
 if(!lightCamera){
   vec2 delta=tile-eye.xz;
   float margin=1.42*stepSize+175.;
   float depth=dot(delta,forward.xz)-eye.y*forward.y+
     max(0.,forward.y)*500.+margin;
   if(depth<0.||abs(dot(delta,right.xz))>lens.x*depth+margin){
     gl_Position=vec4(2.,2.,2.,1.);return;
   }
 }
 vec2 p=tile+stepSize*vec2(n(tile*.75),n(tile*.72+7.));
 float d=shore(p),seed=n(p*.77),dist=length(eye.xz-p);
 #ifdef EAGLE_HARBOR
 if(terminalGrade(p)<.12){gl_Position=vec4(2.,2.,2.,1.);return;}
 #endif
 #ifdef WESTERN_RAMP
 #ifdef SOUTHWORTH
 // The apron grade fades well into the residential strip. Plant small
 // clumps beyond the uphill curb while keeping streets and roofs clear.
 vec2 yard=southworthPlaza(p);
 bool frontage=stepSize<6.&&abs(yard.x+21.)<136.&&yard.y>69.&&yard.y<114.;
 if(frontage&&dist<672.&&d>14.&&westernStreet(p,false)<.08){
   float cover=.57*n(p*.084)+.43*n(p*.216);
   float plot=textureLod(lots,parcelUV(p),0.).r;
   if(plot<.61&&cover>.37){
     float height=(1.52+5.7*seed*seed)*smoothstep(.33,.63,cover)*(1.-smoothstep(485.,672.,dist));
     vec2 uv=vec2(gl_VertexID%2,gl_VertexID/2);
     vec3 axis=lightCamera?normalize(vec3(-sun.z,0.,sun.x)):right;
     world=vec3(p.x,streetGrade(p),p.y)+height*(axis*(uv.x-.5)*1.22+vec3(0.,uv.y-.14,0.));
     exposure=.68+.46*cover;
     detail=vec3(uv,height>3.2?-seed:-2.-seed);
     gl_Position=project(world);
     return;
   }
 }
 #endif
 if(grade(p)<.1||westernStreet(p,false)>.12){gl_Position=vec4(2.,2.,2.,1.);return;}
 #endif
 #ifdef REGIONAL
 if(grade(p)<.1||localStreet(p)>.12){gl_Position=vec4(2.,2.,2.,1.);return;}
 #endif
 // Dense ground cover occurs in pockets along the upper beach.
 // Skip open water and inland cells before sampling the parcel map.
 if(stepSize<6.){
   if(p.x<800.||p.x>12500.||d<4.||d>29.||dist>672.){
     gl_Position=vec4(2.,2.,2.,1.);return;
   }
   float growth=n(p*.046)*.65+n(p*.117)*.35;
   float lot=textureLod(lots,parcelUV(p),0.).r;
   if(lot>.69||growth<.38||d<14.-growth*9.+2.1*seed){
     gl_Position=vec4(2.,2.,2.,1.);return;
   }
   vec2 uv=vec2(gl_VertexID%2,gl_VertexID/2);
   vec3 axis=lightCamera?normalize(vec3(-sun.z,0.,sun.x)):right;
   float h=(1.12+3.29*seed)*smoothstep(.37,.68,growth)*(1.-smoothstep(485.,672.,dist));
   // Limit shear across a clump on a steep bank. Embed the
   // downhill edge while keeping each crown roughly upright.
   vec2 foot=p+axis.xz*(uv.x-.5)*h*(.97+.59*n(p*.41));
   float root=bankRoot(p);
   float slope=clamp(bankRoot(foot)-root,-.22*h,.22*h);
   world=vec3(foot.x,root+slope*(1.-uv.y)+h*(uv.y-.18),foot.y);
   exposure=.69+.44*growth;
   detail=vec3(uv,seed>.68?-seed:-2.-seed);
   gl_Position=project(world);
   return;
 }
 float city=max(smoothstep(20400.,21300.,p.x)*(1.-smoothstep(1220.,1750.,abs(p.y+4650.))),1.-smoothstep(370.,1100.,length(p)));
 float density=n(p*.009);
 float parcel=textureLod(lots,parcelUV(p),0.).r;
 #ifdef REGIONAL
 city=0.;
 #else
 vec2 path=mat2(.72,.694,-.694,.72)*p;
 // Remove volunteer trees from terminal paving, including the
 // pedestrian forecourt and the overflow pier south of Colman Dock.
 vec2 terminal=abs(mat2(.696707,-.717356,.717356,.696707)*(p+vec2(49.,26.)));
 vec2 parking=overflowPier(p);
 if(all(lessThan(northAvenue(p),vec2(14.,177.)))||outsideWall(p)||underPark(p)||underWharf(p)||underPier56(p)||all(lessThan(terminal,vec2(61.,57.)))||
    all(lessThan(abs(p-vec2(20541.,-5618.)),vec2(94.,34.)))||
    all(lessThan(parking,vec2(135.,80.)))||
    all(lessThan(abs(p-vec2(21547.,-4382.)),vec2(76.,24.))))parcel=1.;
 // Only the two planted islands carry trees on the marina walk.
 if(p.x>13.&&p.x<127.&&p.y> -225.&&p.y< -104.){
    vec2 terrace=mat2(.509666,-.860372,.860372,.509666)*(p-vec2(24.,-146.));
    if(all(lessThan(abs(terrace-vec2(9.,-41.)),vec2(35.,22.))))parcel=1.;
 }
 if(length(p)<200.){
   vec2 park=abs(mat2(14.,-12.,12.,14.)*(p-vec2(-76.,70.)))/sqrt(340.);
   if(park.x<17.&&park.y<49.)parcel=1.;
 }
 if(length(p)<390.&&min(abs(path.x+64.),abs(path.y-5.))<5.)parcel=1.;
 if(inTown(p)&&textureLod(streets,roadUV(p),0.).r>.14)parcel=1.;
 // The broad parcel mask omits small planted spaces between the
 // waterfront blocks. Check for actual roofs before filling these.
 bool garden=p.x>21598.&&p.x<22020.&&abs(p.y+4720.)<604.&&d>32.&&
    northAvenue(p).x>16.&&textureLod(streets,roadUV(p),0.).r<.065;
 if(garden){
   vec2 at=district(p);
   vec2 gap=vec2(4./6144.,4./4096.);
   if(rooftop(at)<.5&&rooftop(at+gap)<.5&&rooftop(at-gap)<.5&&
      rooftop(at+vec2(gap.x,-gap.y))<.5&&rooftop(at+vec2(-gap.x,gap.y))<.5)
     parcel=.04;
 }
 #endif
 bool southEnd=p.x>21410.&&p.x<22200.&&p.y> -4470.&&p.y< -3830.;
 bool distant=stepSize>30.*qualityStep;
 bool bankGrowth=p.x>800.&&p.x<12500.&&d<38.&&density>.085;
 bool shrubs=bankGrowth||city<.55&&(d<16.+seed*11.||parcel>.28);
 #ifdef REGIONAL
 if(parcel>.91||d<5.+seed*10.||dist>(distant?7500.:4400.)||density<.105||
 #else
 if(portEdge(p)<0.||(p.x>21000.&&p.x<21750.&&p.y> -5600.&&p.y< -3500.&&seed<.52)||(p.x< -190.&&p.x> -1500.&&p.y> -140.&&p.y<1200.)||pier57(p)||(p.x>21430.&&p.x<21595.&&p.y> -4585.&&p.y< -4400.)||parcel>.91||d<(bankGrowth?3.+seed*3.:shrubs?5.+seed*7.:13.+seed*12.)||dist>(distant?7500.:4400.)||seed<city*.49||(!bankGrowth&&density<.13)||
 #endif
 (distant&&dist<3550.)||(stepSize>10.*qualityStep&&dist<1420.)||(stepSize<10.*qualityStep&&dist>1500.)){
 gl_Position=vec4(2,2,2,1);return;
 }
 vec2 uv=vec2(gl_VertexID%2,gl_VertexID/2);
 float h=(6.+seed*23.+density*14.)*(.76+.53*n(p*.006))*smoothstep(6.,28.,d)*(1.-smoothstep(3650.,4400.,dist));
 bool urban=city>.72;
 bool broad=shrubs||urban||n(p*.127)+.74*n(p*.013)>.99;
 h*=1.-parcel;
 h*=.59+.51*n(p*.023)+.31*n(p*.0015);
 if(!urban&&broad)h*=.57;
 if(!urban&&d<80.)h*=1.-.61*smoothstep(.09,.32,parcel);
 if(urban)h=max(h*(.23+.29*n(p*.63)),4.7)*(1.-smoothstep(3650.,4400.,dist));
 // Mix younger shoreline growth with isolated emergent crowns.
 float stand=n(p*.037);
 float vigor=n(p*.481+16.);
 // Vary the age of whole groves rather than only individual trees.
 float maturity=smoothstep(.27,.71,n(p*.0047+14.)*.68+density*.32);
 if(!urban)h*=(.51+.61*stand+.25*vigor+.38*smoothstep(.81,.96,vigor))*
   mix(.48,1.24,maturity);
 if(shrubs)h=(2.2+8.4*seed)*(1.-.68*smoothstep(.22,.77,parcel))*(.57+.77*stand)*(1.-smoothstep(1200.,1700.,dist));
 if(p.x>800.&&p.x<12500.&&d<110.){
   float patchAge=smoothstep(.24,.71,n(p*.015+vec2(62.,19.)));
   if(shrubs){
     float hedge=(3.4+seed*9.4)*(.64+.83*patchAge);
     if(bankGrowth)h*=smoothstep(2.,10.,d);
     h=max(h,hedge*smoothstep(2.,12.,d)*(1.-smoothstep(.49,.93,parcel))*
       (1.-smoothstep(1300.,1750.,dist)));
   }else h*=mix(.53,1.16,patchAge);
 }
 if(distant&&!urban&&!shrubs){
   h=mix(.46,1.23,maturity)*(15.+26.*seed)*(.64+.63*stand)*smoothstep(3550.,4090.,dist)*(1.-smoothstep(6300.,7500.,dist));
 }
 vec2 toward=p+sun.xz*29.;
 float rise=elevation(toward,shore(toward))-elevation(p,d);
 exposure=.61+.39*smoothstep(-12.,12.,h-rise-22.*n(toward*.037));
 if(!urban)exposure*=.72+.28*smoothstep(.16,.82,stand+.32*vigor);
 // Shoreline lots retain individual conifers among the alders.
 // Cluster them on headlands and keep low brush near the tide line.
 // Parcel coverage keeps the trunks out of the waterfront houses.
 bool thicket=bankGrowth&&(seed<.37||d<7.||stand<.22);
 if(bankGrowth){
   float pocket=n(p*.026+vec2(18.4,7.6));
   float mixAge=n(p*.218+vec2(73.,29.));
   float inland=smoothstep(5.,18.,d);
   float vigorBank=.47*mixAge+.34*pocket+.19*vigor;
   bool evergreen=d>8.&&parcel<.44&&vigorBank>.51;
   if(evergreen){
     broad=false;
     thicket=false;
     float leader=smoothstep(.44,.78,vigorBank);
     float growth=(7.2+leader*19.+5.8*seed)*(.36+.64*inland);
     h=max(.67*h,growth*(1.-smoothstep(1250.,1650.,dist)));
     exposure*=.84+.29*leader;
   }else{
     thicket=thicket||mixAge<.32||pocket<.24;
     h*=mix(.48,1.31,smoothstep(.19,.79,mixAge+.37*(pocket-.5)));
     exposure*=.69+.37*mixAge;
   }
 }
 if(southEnd&&urban){
   thicket=stand<.28||vigor<.23;
   h=thicket?1.88+2.17*seed:min(17.8,h*(.72+.76*vigor));
 }
 if(thicket)h*=.73+.27*vigor;
 float width=h*(broad?1.05+.52*n(p*.41):(.31+.24*n(p*.27))) + min(h*.64,max(0.,stepSize-9.));
 if(thicket)width*=.97+.32*stand;
 vec3 axis=lightCamera?normalize(vec3(-sun.z,0.,sun.x)):right;
 vec2 lean=vec2(n(p*.51),n(p*.64))-.5;
 vec2 center=p+lean*.145*h*uv.y*uv.y;
 float root=elevation(p,d)-(southEnd?.94:urban?.55:2.);
 if(bankGrowth&&dist<1250.){
   vec2 foot=p+axis.xz*(uv.x-.5)*width;
   root=bankRoot(thicket?foot:p)-min(.83,.095*h);
 }
 world=vec3(center.x,root+h*uv.y,center.y)+axis*(uv.x-.5)*width;
 detail=vec3(uv,thicket?-2.-seed:broad?-seed:seed);
 gl_Position=project(world);
}`;
const crown = `
in vec3 world;
centroid in vec3 detail;
uniform sampler2D foliage;
float plantSeed(){return detail.z< -1.5?-detail.z-2.:abs(detail.z);}
vec4 foliageSample(){
 float seed=plantSeed();
 bool broad=detail.z<0.;
 float variant=floor(fract(seed*37.4)*(broad?3.:9.));
 if(detail.z< -1.5)variant+=12.;
 else if(broad)variant+=5.;
 else if(variant>=5.)variant+=3.;
 float u=fract(seed*21.2)<.5?detail.x:1.-detail.x;
 // Branch spacing varies with the stand. Keep the root and crown
 // locations fixed, and sample the same profile for cast shadows.
 float y=detail.y;
 float tier=sin(y*13.+seed*167.)*sin(y*3.14159);
 float crownBias=fract(seed*91.31)-.5;
 u=.5+(u-.5)*(1.11+.22*tier+.26*crownBias*(y-.5));
 if(u<0.||u>1.)discard;
 vec2 uv=vec2((variant+u)/${canopyColumns}.,1.-y-.026*tier);
 vec4 leaf=texture(foliage,uv,-.45);
 if(leaf.a<.38)discard;
 return leaf;
}`;
const needles =
  common +
  crown +
  `
flat in float exposure;
out vec4 color;
void main(){
 float x=detail.x*2.-1.,y=detail.y,seed=plantSeed();
 float dist=length(world-eye);
 bool broad=detail.z<0.;
 vec4 leaf=foliageSample();
 float grove=n(world.xz*.009);
 vec3 pine=mix(vec3(.039,.087,.082),vec3(.164,.201,.124),.52*seed+.48*grove);
 if(broad)pine=mix(vec3(.105,.156,.082),vec3(.28,.31,.15),grove);
 float shadow=(.57+.72*n(world.xz*.003+time*.01))*exposure;
 float depth=n(vec2(seed*45.+x*3.,y*6.));
 float crownShade=clamp(.5+.58*y+.29*depth-.12*abs(x),.42,1.21);
 shadow*=crownShade;
 float variety=n(vec2(seed*155.,31.));
 pine*=mix(vec3(.79,.99,1.11),vec3(1.36,1.15,.82),variety);
 float slash=n(world.xz*.17+world.y*.16);
 shadow*=.8+.41*slash;
 shadow*=.71+.29*sunshine(world+sun*2.);
 float light=max(0.,dot(sun.xz,right.xz)*x+.22);
 vec3 c=pine*shadow*(.45+.87*y)*(.44+1.46*leaf.r);
 c+=vec3(.234,.191,.088)*light*y*leaf.r*exposure;
 // Carry the reflected path as premultiplied alpha through the
 // mirror mip chain. Distant canopy behind a low pier otherwise
 // reflects more strongly than the building in front of it.
 float cover=eye.y<0.?exp(-.0026*dist*max(0.,world.y)/max(.01,world.y-eye.y)):1.;
 color=vec4(fog(c,dist)*cover,cover);
}`;

export type Apply = (
  use: () => Record<string, WebGLUniformLocation>,
) => Record<string, WebGLUniformLocation>;
export function forest(
  gl: WebGL2RenderingContext,
  device: Gpu,
  blocks: number[][],
  plantings: number[],
  coastField: Uint8Array,regional=false,north=false,western?:number[][],
) {
  clearings(device, blocks,regional,western,north);
  const rocks = stones(gl, device, coastField, relief,north);
  canopy(gl, device);
  const land = device.program(bank, ground),
    trees = device.program(conifer, needles),
    silhouettes = device.program(
      conifer,
      common +
        crown +
        `
      void main(){foliageSample();}`,
    );
  // Primitive restart joins strips without diagonal seams.
  function grid(resolution: number) {
    const index = gl.createBuffer();
    device.cleanup.push(() => gl.deleteBuffer(index));
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, index);
    const stride = (resolution + 1) * 2 + 1;
    const indices = new Uint32Array(stride * resolution);
    for (let i = 0; i < indices.length; i++) {
      indices[i] =
        i % stride === stride - 1 ? 0xffffffff : i - Math.floor(i / stride);
    }
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);
    return { index, count: indices.length };
  }
  const full = grid(256),
    light = grid(64);
  const levels = [
    [4, 352],
    [8, 380],
    [19, 466],
    [45, 336],
  ] as const;
  const sideMax = Math.max(...levels.map(([, width]) => width));
  const offsets = new Float32Array(2 * Math.ceil(sideMax / groveSize) ** 2);
  const pots = gl.createVertexArray(),
    planted = gl.createBuffer();
  gl.bindVertexArray(pots);
  gl.bindBuffer(gl.ARRAY_BUFFER, planted);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(plantings), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);
  gl.vertexAttribDivisor(0, 1);
  const vao = gl.createVertexArray(),
    buffer = gl.createBuffer();
  gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.vertexAttribDivisor(0, groveSize * groveSize);
  gl.bindVertexArray(null);
  device.cleanup.push(() => {
    gl.deleteBuffer(planted);
    gl.deleteVertexArray(pots);
    gl.deleteBuffer(buffer);
    gl.deleteVertexArray(vao);
  });
  function draw(apply: Apply, view: Frustum, reduced: boolean) {
    const { x, z } = view;
    rocks.prepare(x, z);
    const u = apply(land);
    gl.uniform2f(u.stoneCenter!, rocks.centerX, rocks.centerZ);
    gl.uniform1i(u.rockContact!, 13);
    gl.uniform1i(u.roofDepth!, 8);
    gl.uniform1i(u.lots ?? null, 6);
    const scale = reduced ? 4 : 1;
    const mesh = reduced ? light : full;
    gl.uniform1f(u.qualityStep ?? null, scale);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, mesh.index);
    for (const spacing of [10, 40, 120]) {
      const step = spacing * scale;
      gl.uniform2f(
        u.origin ?? null,
        (Math.floor(x / step) - 128 / scale) * step,
        (Math.floor(z / step) - 128 / scale) * step,
      );
      gl.uniform1f(u.stepSize ?? null, step);
      gl.drawElements(gl.TRIANGLE_STRIP, mesh.count, gl.UNSIGNED_INT, 0);
    }
    rocks.draw(apply, scale);
    populate(apply, x, z, scale, false, view);
  }
  function populate(
    apply: Apply,
    x: number,
    z: number,
    scale: number,
    shadow: boolean,
    view?: Frustum,
  ) {
    const v = apply(shadow ? silhouettes : trees);
    gl.uniform1i(v.roofDepth!, 8);
    gl.uniform1i(v.lots ?? null, 6);
    gl.uniform1i(v.foliage ?? null, 5);
    gl.uniform1f(v.qualityStep ?? null, scale);
    if (x > 16600 || x < 4600) {
      gl.bindVertexArray(pots);
      gl.uniform1i(v.side!, 0);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, plantings.length / 4);
    }
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    for (const [spacing, width] of levels) {
      if (spacing === 4 && (scale > 1 || x < 120 || x > 13180)) continue;
      if ((shadow && spacing > 8) || (scale > 1 && spacing > 19)) break;
      const step = spacing * scale,
        side = 2 * Math.ceil((shadow ? 80 : width) / (2 * scale));
      const originX = (Math.floor(x / step) - side / 2) * step;
      const originZ = (Math.floor(z / step) - side / 2) * step;
      const count = visibleGroves(offsets, side, step, originX, originZ, view);
      if (!count) continue;
      gl.bufferData(gl.ARRAY_BUFFER, offsets, gl.STREAM_DRAW, 0, 2 * count);
      gl.uniform2f(v.origin ?? null, originX, originZ);
      gl.uniform1f(v.stepSize ?? null, step);
      gl.uniform1i(v.side ?? null, side);
      gl.drawArraysInstanced(
        gl.TRIANGLE_STRIP,
        0,
        4,
        count * groveSize * groveSize,
      );
    }
    gl.bindVertexArray(null);
  }
  return {
    draw,
    shadow: (apply: Apply, x: number, z: number, reduced: boolean) =>
      populate(apply, x, z, reduced ? 4 : 1, true),
  };
}
