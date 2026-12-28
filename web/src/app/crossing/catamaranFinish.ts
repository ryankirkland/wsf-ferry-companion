import { livery } from "./catamaranLivery";

// The active catamaran is built at full scale. Keep WSF-specific gallery
// shadows and vehicle material masks off these single-ended hulls.
export const finish = `
#ifdef PASSENGER
 if(parked==0){
   float light=sunshine(world);
   vec3 ray=reflect(-view,normal);
   vec4 bank=skyBank(ray);
   float edge=1.-clamp(abs(dot(normal,view)),0.,1.);
   vec3 sky=mix(vec3(.07,.135,.17),bank.rgb+(1.-bank.a)*vec3(.47,.639,.76),smoothstep(-.03,.26,ray.y));
   float specular=pow(max(0.,dot(ray,sun)),146.)*light;
   if(material==19){
     // The inboard screen hides the opposite sidelight. Fade across
     // the lens edge so an orbit does not pop from bright to black.
     vec2 bearing=normalize(vec2(dot(view.xz,vec2(-boat.w,boat.z)),dot(view.xz,boat.zw))+vec2(.000001));
     float sector=smoothstep(-.025,.025,bearing.x*sign(p.x))*smoothstep(-.41,-.36,bearing.y);
     c=mix(vec3(.127,.147,.15),c,sector);
     color=vec4(fog(c,length(world-eye)),1.);
     return;
   }
   if(material==22){
     // Parallax through the outer pane. Project onto the seats and
     // partitions behind it, keeping each row fixed to the vessel.
     vec2 gaze=vec2(dot(view.xz,vec2(-boat.w,boat.z)),dot(view.xz,boat.zw));
     vec2 room=p.xz-gaze*(.74/max(.29,abs(dot(normal,view))));
     float level=p.y-view.y*.74/max(.29,abs(dot(normal,view)));
     // The sunlit opposite windows are visible only if the line of
     // sight clears both the interior floor and the luggage rack.
     float floorY=hullScale.y<.26?1.67:(hullScale.x<.44?3.22:2.66);
     float deckHeight=hullScale.y<.26?2.38:2.72;
     if(p.y>floorY+deckHeight)floorY+=deckHeight;
     float farDist=abs(p.x)*1.72/max(.23,abs(gaze.x));
     float farY=p.y-view.y*farDist-floorY;
     float windowZ=p.z-gaze.y*farDist;
     float daylight=smoothstep(.73,1.,farY)*(1.-smoothstep(1.76,2.06,farY))*
       smoothstep(.04,.12,abs(fract(windowZ*.71)-.5));
     // Looking through the bow or stern, the sightline ends at the
     // cabin bulkhead. Do not project the side window grid onto it.
     float across=smoothstep(.23,.59,abs(gaze.x));
     daylight*=across;
     float seatAxis=mix(room.x*1.73,room.y*1.084,step(.64,abs(dot(normal.xz,vec2(-boat.w,boat.z)))));
     float row=floor(seatAxis);
     float seat=fract(seatAxis);
     float shade=smoothstep(.07,.19,seat)*(1.-smoothstep(.24,.38,seat));
     float chair=n(vec2(row,sign(p.x)*21.+floorY));
     float ySeat=level-floorY;
     vec3 inside=mix(vec3(.039,.072,.093),vec3(.56,.66,.72),daylight*.69);
     float top=1.19+.15*chair-.21*pow(abs(seat-.24),2.);
     float seatBack=shade*(1.-smoothstep(top-.04,top+.02,ySeat));
     inside=mix(inside,vec3(.13,.224,.263)*(.65+.92*chair),seatBack);
     float occupant=n(vec2(row+17.5,sign(p.x)*37.+floorY));
     float lean=.26*(occupant-.5);
     float head=length((vec2(seat,ySeat)-vec2(.51+lean,1.25+.23*chair))*vec2(1.32,1.));
     float shoulder=length((vec2(seat,ySeat)-vec2(.48+.5*lean,.92+.19*chair))*vec2(.99,.73));
     float silhouette=(1.-smoothstep(-.019,.025,min(head-.133,shoulder-.224)))*step(.55,occupant);
     inside+=vec3(.12,.096,.073)*smoothstep(1.23,1.34,ySeat)*silhouette;
     inside*=1.-.53*silhouette;
     inside+=silhouette*mix(vec3(.12,.068,.047),vec3(.032,.073,.113),chair)*(1.-smoothstep(1.09,1.24,ySeat));
     inside+=vec3(.22,.205,.164)*smoothstep(1.84,1.92,ySeat)*(.21+.7*chair);
     vec2 glint=vec2(p.z+p.x,p.y);
     float strip=n(vec2(glint.x*.38,12.));
     float horizon=ray.y+.038*(strip-.5);
     sky+=vec3(.16,.19,.19)*exp(-abs(horizon+.072)*12.);
     sky+=vec3(.11,.15,.17)*n(glint*vec2(.47,1.14))*smoothstep(-.37,-.08,horizon);
     if(night||dusk)inside+=vec3(.48,.33,.16)*(.33+.61*shade)*(.78+.22*sin(p.z*3.3));
     vec3 reflectance=mix(sky,vec3(.59,.719,.792),.31*smoothstep(-.42,.13,ray.y+.05*sin(3.2*p.z)));
     float pane=n(vec2((p.z+p.x)*.59,floorY+.5));
     // A wind-ruffled shoreline reflected in the glass has a common
     // horizon across a window bank, with a slight bow in the seals.
     vec2 bearing=normalize(ray.xz+vec2(.000001));
     float ridge=.024+.102*n(bearing*7.8)+.023*n(bearing*41.);
     float trees=smoothstep(ridge-.017,ridge+.02,horizon);
     reflectance=mix(vec3(.055,.107,.113)+.091*strip,reflectance,trees);
     // Aisle partitions sit beyond the near seats. Offset adjacent
     // decks so the reflected highlights do not line up vertically.
     float upright=abs(fract(seatAxis*.31+floorY*.83)-.5);
     inside+=vec3(.154,.172,.171)*(1.-smoothstep(.008,.033,upright))*
       (1.-max(seatBack,silhouette))*(.34+.66*chair)*(hullScale.y>=.26&&hullScale.x<.44?.17:1.);
     inside*=.64+.64*pane;
     // Trace the reflected ray to sea level. Nearby foam and the
     // horizon move at different rates as the camera orbits.
     vec2 waterUV=world.xz+ray.xz*world.y/max(.085,-ray.y);
     float ripple=.57*n(waterUV*.92+time*.31)+.43*n(waterUV*2.87-time*.41);
     vec3 sea=mix(vec3(.062,.179,.212),vec3(.46,.603,.627),ripple*ripple);
     sea+=vec3(.31,.32,.29)*smoothstep(.64,.83,ripple);
     // The broad tinted windows reflect an averaged patch of water.
     // Keep small specular streaks out of adjacent passenger panes.
     if(hullScale.y>=.26&&p.y<floorY+2.71)
       sea=mix(vec3(.092,.153,.183),sea,.23+.21*strip);
     reflectance=mix(reflectance,sea,smoothstep(.03,.29,-ray.y));
     float facingWater=smoothstep(.19,.61,-ray.y);
     float railImage=abs(fract((p.y+ray.y*.51)*3.71)-.5);
     reflectance+=vec3(.14)*facingWater*(1.-smoothstep(.02,.11,railImage))*
        (1.-smoothstep(1.07,1.65,p.y-floorY));
     if(hullScale.y<.26&&p.y<4.05){
       inside*=vec3(.41,.48,.59);
       reflectance*=vec3(.38,.46,.51)*(.66+.58*pane);
       if(hullScale.x<.35){
         // The deep side window band takes a broad glint of sky
         // above the seat backs even where the water reflects dark.
         float horizonBand=smoothstep(-.64,.15,horizon+.22*(pane-.5));
         reflectance+=vec3(.113,.154,.167)*(.46+.54*horizonBand)*(.48+.81*pane);
         inside+=vec3(.047,.074,.081)*chair*(1.-silhouette);
       }
     }
     float gloss=.28+.26*pane+.43*pow(edge,3.);
     if(hullScale.x>=.44&&hullScale.x<=.477&&p.y<5.38){
       gloss*=.71;
       inside*=.67+.49*chair;
     }
     if(hullScale.x>.477&&p.y<8.1){
       // Paler panes along Solano's two passenger decks. Broad bands
       // of cool skylight pick up the water below each window.
       vec3 bankLight=mix(vec3(.119,.21,.265),vec3(.398,.492,.529),.64*strip+.36*pane);
       reflectance=mix(reflectance,bankLight,.47);
       inside+=vec3(.067,.088,.092)*chair*(1.-silhouette);
     }
     if(hullScale.y>=.26&&hullScale.x<.44){
       float skyLight=smoothstep(-.65,.12,horizon+.23*(pane-.5));
       // Separate the deep head liner from the seats visible in
       // Finest's taller panes. Keep broad reflected sky at the sill.
       float sill=1.-smoothstep(.74,1.96,p.y-floorY);
       inside+=vec3(.061,.091,.098)*seatBack*(1.-silhouette);
       reflectance=reflectance*(.71+.85*pane)+vec3(.079,.122,.139)*sill*(.42+.58*strip);
       gloss=mix(gloss,.66+.23*pane,skyLight*.65);
     }
     c=mix(inside,reflectance,gloss)+vec3(.91,.8,.66)*specular;
     // Smoked wheelhouse panes sit in the shadow of the deep visor.
     if(hullScale.y<.26&&p.y>5.1)
       c*=vec3(.73,.78,.81)*(1.-.36*smoothstep(5.71,6.04,p.y));
   }else{
     float side=abs(dot(normal.xz,vec2(-boat.w,boat.z)));
     float t=p.z/(50.*hullScale.y);
     bool small=hullScale.y<.26;
     bool finest=!small&&hullScale.x<.44;
     bool solano=hullScale.x>.477;
     float deck=small?1.67:(finest?3.22:2.66);
     float h=p.y/deck;
     ${livery}
     // Salt haze on exposed aluminum, runoff below the window bands
     // and uneven wet contact on the two demi-hulls.
     vec2 sheet=vec2(p.z+p.x,p.y+abs(normal.y)*p.x);
     // Brush marks and seams are filtered in metres on the painted skin.
     vec2 aa=max(fwidth(sheet),vec2(.003));
     vec2 gap=abs(fract(sheet/vec2(2.35,1.36)+.5)-.5)*vec2(2.35,1.36);
     vec2 bead=(1.-smoothstep(vec2(.002),aa+.014,gap))*.023/(.023+aa);
     c*=1.-.087*max(bead.x,bead.y);
     float grit=n(sheet*vec2(12.,27.));
     c*=.983+.034*grit;
     c*=1.-.25*exp(-abs(p.y-deck-.09)*5.2)*side;
     c*=1.-.16*exp(-abs(p.y-top+.16)*4.2)*side;
     float salt=n(sheet*vec2(1.72,.59));
     float drain=n(sheet*vec2(5.3,.31));
     float wet=1.-smoothstep(.05,.67,p.y-.26*salt);
     if(commuter&&side>.56&&p.y<.61){
       // Traces of antifouling beneath a wet boot stripe. The reflected
       // water interrupts the lower edge as the short chop runs past.
       float chop=n(vec2(p.z*1.67+time*1.94,p.x*2.6-time*.72));
       float line=.168+.14*(salt-.5)+.144*(chop-.5);
       float red=1.-smoothstep(line-.045,line+.035,p.y);
       vec3 band=mix(vec3(.024,.037,.048),vec3(.42,.053,.026),red*(.56+.44*drain));
       c=mix(band,c,smoothstep(.412,.47,p.y+.047*chop));
       wet*=.57+.63*chop;
     }
     c*=.932+.075*salt+.049*drain;
     c*=1.-.24*exp(-abs(p.y-top)*2.7)*side;
     c-=vec3(.052,.048,.041)*smoothstep(.57,.89,drain)*exp(-abs(p.y-deck-.43));
     c=mix(c,sky,.21*wet);
     // Fine aerated water against the aft quarter on the foil boats.
     // Two travelling scales fade into the individual ballistic drops.
     if(small&&side>.74&&p.y<1.12&&t<-.02){
       float sprayRun=smoothstep(.02,.93,-t);
       float air=n(vec2(p.z*.91+time*6.7,p.y*4.1));
       float strand=n(vec2(p.z*5.6+time*21.,p.y*17.+air*1.28));
       float lip=.13+sprayRun*(.21+.29*air+.18*strand);
       float sheet=smoothstep(1.5,7.,speed)*sprayRun*(1.-smoothstep(lip-.24,lip+.24,p.y));
       c=mix(c,vec3(.81,.899,.914),sheet*(.36+.64*strand));
     }
     // Indirect blue-green water light and short contact shadows
     // where the cabin skirt, bridge coaming and machinery meet the deck.
     float rimY=abs(p.y-deck);
     float overhang=exp(-abs(p.y-top-.08)*7.);
     float occlusion=1.-.29*side*(exp(-rimY*6.)+overhang);
     float axisX=abs(p.x);
     float ventZ=50.*hullScale.y*(small?-.71:finest?-.72:solano?-.55:-.49)+(commuter?1.51:1.27);
     vec2 ventGap=max(abs(vec2(axisX-(commuter?4.92:6.72)*hullScale.x,p.z-ventZ))-vec2(.62,.78),0.);
     float roofY=top+((finest||solano)?2.36:commuter?.948:.14);
     if(small){
       vec2 center=foilPair?vec2(9.264*hullScale.x,-10.25*hullScale.y):
                            vec2(4.8*hullScale.x,4.56-33.5*hullScale.y);
       vec2 halfSize=foilPair?vec2(.27,.54):vec2(.28,1.54);
       ventGap=max(abs(vec2(axisX,p.z)-center)-halfSize,0.);
     }
     float ventShadow=exp(-length(ventGap)*3.1-abs(p.y-roofY)*6.);
     occlusion*=1.-.42*ventShadow;
     if(commuter){
       // Nonskid and foot wear between the boarding curbs. Keep
       // contact shade fixed to the feet even in low evening light.
       if(t>.58&&rimY<.083&&normal.y>.75){
         float z0=32.*hullScale.y+.14;
         float z1=47.5*hullScale.y;
         float gate=length(vec2(axisX-1.25,min(abs(p.z-z0),abs(p.z-z1))));
         float curb=abs(axisX-1.25);
         float entry=max(0.,p.z-z0);
         float wear=smoothstep(.45,.78,n(p.xz*2.7)+.21*(grit-.5));
         float path=1.-smoothstep(.59,1.17,axisX);
         c*=.88+.064*(grit-.5)+.057*wear*path;
         occlusion*=(1.-.51*exp(-gate*5.7))*(1.-.23*exp(-curb*7.)-.31*exp(-entry*1.23));
       }
       float dz=p.z-(12.5*hullScale.y-2.65);
       float pad=length(max(abs(vec2(p.x,dz))-vec2(.68,.53),0.));
       float feet=length(vec2(axisX-2.83,dz-.42*sign(p.x)));
       float contact=min(pad,feet);
       occlusion*=1.-.43*exp(-3.6*contact-9.*abs(p.y-top-3.35));
       vec2 cabin=max(abs(vec2(axisX,dz+.49))-vec2(2.78,4.03),0.);
       vec2 raft=max(abs(vec2(axisX-5.14+.45,p.z+12.75*hullScale.y))-vec2(.35,.73),0.);
       float footing=min(length(cabin),length(raft));
       occlusion*=1.-.48*exp(-2.21*footing-6.43*abs(p.y-top-1.11));
     }
     float waveLight=n(vec2(p.z*.71+time*.18,p.y*3.1-time*.48));
     c+=vec3(.035,.069,.082)*waveLight*side*(1.-smoothstep(.14,deck,p.y));
     c*=occlusion*(vec3(.336,.362,.393)+.25*ambient+vec3(.51,.474,.42)*facing*light);
     c*=.68+.32*smoothstep(-.08,.61,p.y);
     c=mix(c,sky,.031+.13*edge*edge)+specular*.28;
     if(night)c+=pigment*.16;
   }
   color=vec4(fog(c,length(world-eye)),1.);
   return;
 }
#endif
`;
