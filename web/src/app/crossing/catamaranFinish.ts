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
   if(material==19){color=vec4(fog(c,length(world-eye)),1.);return;}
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
     float head=length((vec2(seat,ySeat)-vec2(.51,1.28+.19*chair))*vec2(1.32,1.));
     float shoulder=length((vec2(seat,ySeat)-vec2(.48,.92+.19*chair))*vec2(.99,.73));
     float silhouette=(1.-smoothstep(-.019,.025,min(head-.133,shoulder-.224)))*step(.44,chair);
     inside+=vec3(.12,.096,.073)*smoothstep(1.23,1.34,ySeat)*silhouette;
     inside*=1.-.53*silhouette;
     inside+=vec3(.22,.205,.164)*smoothstep(1.84,1.92,ySeat)*(.21+.7*chair);
     vec2 glint=vec2(p.z+p.x,p.y);
     float strip=n(vec2(floor(glint.x*.83),12.));
     float horizon=ray.y+.038*(strip-.5);
     sky+=vec3(.16,.19,.19)*exp(-abs(horizon+.072)*12.);
     sky+=vec3(.11,.15,.17)*n(glint*vec2(.47,1.14))*smoothstep(-.37,-.08,horizon);
     if(night||dusk)inside+=vec3(.48,.33,.16)*(.33+.61*shade)*(.78+.22*sin(p.z*3.3));
     vec3 reflectance=mix(sky,vec3(.59,.719,.792),.31*smoothstep(-.42,.13,ray.y+.05*sin(3.2*p.z)));
     float pane=n(vec2(floor((p.z+p.x)*.87)+.5,floor(p.y*.44)+.5));
     inside*=.68+.48*pane;
     // Trace the reflected ray to sea level. Nearby foam and the
     // horizon move at different rates as the camera orbits.
     vec2 waterUV=world.xz+ray.xz*world.y/max(.085,-ray.y);
     float ripple=.57*n(waterUV*.92+time*.31)+.43*n(waterUV*2.87-time*.41);
     vec3 sea=mix(vec3(.062,.179,.212),vec3(.46,.603,.627),ripple*ripple);
     sea+=vec3(.31,.32,.29)*smoothstep(.64,.83,ripple);
     reflectance=mix(reflectance,sea,smoothstep(.03,.29,-ray.y));
     float facingWater=smoothstep(.19,.61,-ray.y);
     float railImage=abs(fract((p.y+ray.y*.51)*3.71)-.5);
     reflectance+=vec3(.14)*facingWater*(1.-smoothstep(.02,.11,railImage))*
        (1.-smoothstep(1.07,1.65,p.y-floorY));
     c=mix(inside,reflectance,.28+.26*pane+.43*pow(edge,3.))+vec3(.91,.8,.66)*specular;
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
     if(h<.99&&(side>.7||(small&&t>.86))&&pigment.b>pigment.r+.18){
       // The white shoulder turns up above the blue bow and meets the rub rail.
       float sweep=.57+.24*sin(t*5.2-.46)+.081*cos(t*8.);
       if(small)sweep=mix(sweep,.708+.098*sin(6.9*(t-.41)),smoothstep(-.15,.52,t));
       float ribbon=abs(h-sweep)-.05-.036*sin(t*6.);
       float aa=max(.002,fwidth(ribbon));
       c=mix(c,vec3(.035,.59,.67),smoothstep(-.3,.46,h-sweep+.14));
       if(small){
         float forward=smoothstep(.14,.49,t);
         c=mix(c,vec3(.018,.218,.315)+vec3(.015,.19,.239)*(1.-smoothstep(.25,.79,h)),forward);
         ribbon=mix(ribbon,sweep-h,forward);
       }
       c=mix(c,vec3(.915,.92,.895),1.-smoothstep(-aa,aa,ribbon));
       c=mix(c,vec3(.74,.865,.88),(1.-smoothstep(.009,.009+aa,abs(h-sweep+.141)))*smoothstep(.18,.66,abs(t))*(small?1.-smoothstep(.02,.38,t):1.));
     }
     if(solano||finest){
       float curve=.58+.29*sin(t*5.3+.88);
       float stripe=abs(h-curve)-.11-.08*cos(t*8.3);
       float aa=max(.006,fwidth(stripe));
       if(side>.72&&h<.98&&pigment.b>pigment.r+.18){
        if(solano){
           c=mix(vec3(.021,.176,.31),vec3(.12,.42,.58),smoothstep(.16,.94,h));
           float arc=abs(h-curve+.19+.069*cos(9.*t));
           c=mix(c,vec3(.51,.725,.76),1.-smoothstep(.022,.032+aa,arc));
        }
        c=mix(c,vec3(.928,.927,.884),1.-smoothstep(-aa,aa,stripe));
       }
     }
     // The vessel basis reverses handedness. Increasing local Z
     // reads left to right on the positive X flank, and reverses on
     // the opposite side. The forward face reads toward negative X.
     float line=small?.657:.8;
     float station=t-(small?.608:.32);
     if(side>.84&&abs(station)<.124&&abs(h-line)<.106){
       vec2 uv=vec2(.5+station*sign(p.x)/(small?.213:.243),.125-(h-line)*.99);
       vec3 baseColor=vec3(.023,.195,.29);
       vec3 ink=small && pigment.r>.8?vec3(.05,.18,.23):vec3(.98);
       float margin=max(smoothstep(.063,.105,abs(h-line)),smoothstep(.105,.124,abs(station)));
       float glyph=1.-texture(lettering,uv).r;
       c=mix(mix(small?c:mix(c,baseColor,.92),ink,glyph),c,margin);
     }
     float top=deck+(small?2.38:2.72);
     if(material==6){
       float base=top+((finest||solano)?1.58:.1);
       c=mix(c,pigment.b>.5?vec3(.063,.25,.36):vec3(.99),ferryMark(vec2(-p.x/(small?5.84:7.95),(p.y-base-(small?.556:finest||solano?.53:.45))/(small?.53:.44)),0.));
     }
     if(side>.85&&abs(t+.2)<.25&&abs(p.y-top+.22)<.24&&pigment.r>.8&&material==7){
       c=mix(c,(t+.2)*sign(p.x)>.024?vec3(.81,.23,.08):vec3(.034,.262,.42),ferryMark(vec2((t+.2)*sign(p.x)/.48,(p.y-top+.22)/.45),2.));
     }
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
     c*=1.-.24*exp(-abs(p.y-top+.16)*4.2)*side;
     float salt=n(sheet*vec2(1.72,.59));
     float drain=n(sheet*vec2(5.3,.31));
     float wet=1.-smoothstep(.05,.67,p.y-.26*salt);
     c*=.932+.075*salt+.049*drain;
     c*=1.-.24*exp(-abs(p.y-top)*2.7)*side;
     c-=vec3(.052,.048,.041)*smoothstep(.57,.89,drain)*exp(-abs(p.y-deck-.43));
     c=mix(c,sky,.21*wet);
     // Indirect blue-green water light and short contact shadows
     // where the cabin skirt, bridge coaming and machinery meet the deck.
     float rimY=abs(p.y-deck);
     float overhang=exp(-abs(p.y-top-.08)*7.);
     float occlusion=1.-.29*side*(exp(-rimY*6.)+overhang);
     float axisX=abs(p.x);
     float ventZ=50.*hullScale.y*(small?-.71:finest?-.72:solano?-.55:-.49)+1.27;
     vec2 ventGap=max(abs(vec2(axisX-6.72*hullScale.x,p.z-ventZ))-vec2(.62,.78),0.);
     float roofY=top+((finest||solano)?2.36:.14);
     float ventShadow=exp(-length(ventGap)*3.1-abs(p.y-roofY)*6.);
     occlusion*=1.-.42*ventShadow;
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
