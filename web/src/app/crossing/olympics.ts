// Polar profiles from Bremerton, far to near. One byte = 1/4000 rise/run.
// Translate the sightline to each range before sampling to retain parallax.
export const olympics = `
#ifdef BREMERTON_RIDGES
uniform highp sampler2D ridges;
vec3 olympicSky(vec3 skyColor,vec3 r,float glow){
 vec2 ray=normalize(r.xz);
 float ranges[5]=float[5](63500.,51000.,41400.,30000.,15100.);
 for(int i=0;i<5;i++){
   float range=ranges[i];
   float run=range-dot(eye.xz,ray);
   vec2 point=eye.xz+ray*run;
   float angle=atan(-point.y,-point.x);
   vec2 uv=vec2(((angle+.8)*.5*1535.+.5)/1536.,(float(i)+.5)*.2);
   float rise=textureLod(ridges,uv,0.).r*.06375;
   // Compress the foreground hills slightly for the wide camera.
   float scale=i==4?.88:1.35;
   float h=(r.y/length(r.xz)*run+eye.y)/(range*scale);
   // Break up the sub-tile silhouette without moving the main summits.
   float crag=n(vec2(angle*618.,float(i)*28.))-.5;
   float depth=rise-h+crag*(i==4?.00072:.00108);
   if(depth<-.0006)continue;
   float altitude=h*range+.000000067*range*range;
   vec2 slope=vec2(angle,h);
   float crease=n(slope*166.)-.5;
   vec2 rock=slope*317.+vec2(crease*1.8,-crease);
   float grain=n(rock)*.55+n(rock*2.6)*.3+n(rock*7.)*.15;
   float face=textureLod(ridges,uv+vec2(.0017,0.),0.).r
             -textureLod(ridges,uv-vec2(.0017,0.),0.).r;
   // Branching spurs divide snowfields along the fall line.
   vec2 spur=vec2(angle*183.+h*77.+.84*grain,h*91.);
   float cleft=abs(n(spur)-.5);
   float side=abs(n(spur+vec2(.185,0.))-.5)-cleft;
   float light=clamp(.43+face*5.+crease*.64+grain-.5+side*2.6,0.,1.);
   // Snow collects in branching gullies. Steep exposed ribs remain
   // darker than the adjacent bowls, even above the main snow line.
   float rib=abs(n(spur*2.47+vec2(crease,cleft))-.5);
   float chute=smoothstep(.25,.48,rib)*smoothstep(.08,.34,cleft);
   float snow=smoothstep(1510.,1850.,altitude+415.*crease+930.*(grain-.5)+light*120.+(.25-cleft)*570.);
   snow*=1.-.74*chute;
   float nearBand=float(i)*.25;
   vec3 stone=mix(vec3(.52,.61,.695),vec3(.25,.36,.405),nearBand);
   stone+=.083*light+.064*(grain-.5)-.044*chute;
   vec3 ice=mix(vec3(.602,.697,.798),vec3(1.,.995,.954),light);
   if(dusk){
     stone=mix(vec3(.46,.34,.42),vec3(.128,.152,.23),nearBand)+.065*light;
     ice=mix(vec3(.544,.461,.558),vec3(.992,.685,.483),light);
   }
   vec3 ridge=mix(stone,ice,snow);
   float valley=smoothstep(.004,.014,depth)*(1.-smoothstep(.014,.035,depth));
   ridge+=vec3(.043,.045,.046)*valley*(.3+grain);
   ridge+=vec3(.104,.078,.061)*glow;
   ridge=mix(ridge,dusk?vec3(.75,.5,.43):mist,.29*smoothstep(.001,.021,depth));
   if(night)ridge*=vec3(.146,.185,.286);
   skyColor=mix(skyColor,ridge,smoothstep(-.00042,.00042,depth));
 }
 return skyColor;
}
#endif
`;
