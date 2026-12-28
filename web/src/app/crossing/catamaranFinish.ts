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
     float seat=fract(room.y*1.09+room.x*.32);
     float shade=smoothstep(.14,.43,seat)*(1.-smoothstep(.65,.96,seat));
     vec3 inside=mix(vec3(.043,.087,.123),vec3(.193,.213,.199),shade*.57);
     float chair=n(floor(room*vec2(.73,1.09)));
     float crown=smoothstep(.18,.48,chair)*smoothstep(.48,1.23,mod(level,2.63));
     inside+=.091*chair;
     float occupant=length(vec2((seat-.5)*2.7,(level-(hullScale.y<.26?2.89:3.85)-.15*chair)*2.7));
     float silhouette=(1.-smoothstep(.33,.48,occupant))*smoothstep(.59,.78,chair);
     float shoulder=length(vec2((seat-.5)*1.47,(level-(hullScale.y<.26?2.5:3.46)-.15*chair)*1.7));
     silhouette=max(silhouette,(1.-smoothstep(.32,.49,shoulder))*smoothstep(.59,.78,chair));
     inside*=1.-.32*silhouette-.19*crown;
     float back=abs(seat-.5);
     float sill=mod(level,2.63);
     float seatTop=1.28+.21*chair-.37*back*back;
     inside+=vec3(.039,.068,.082)*(1.-smoothstep(.32,.42,back))*
             smoothstep(.12,.31,sill)*(1.-smoothstep(seatTop-.04,seatTop,sill));
     vec2 glint=vec2(p.z+p.x,p.y);
     float strip=n(vec2(floor(glint.x*.83),12.));
     float horizon=ray.y+.038*(strip-.5);
     sky+=vec3(.16,.19,.19)*exp(-abs(horizon+.072)*12.);
     sky+=vec3(.11,.15,.17)*n(glint*vec2(.47,1.14))*smoothstep(-.37,-.08,horizon);
     if(night||dusk)inside+=vec3(.48,.33,.16)*(.33+.61*shade)*(.78+.22*sin(p.z*3.3));
     vec3 reflectance=mix(sky,vec3(.59,.719,.792),.31*smoothstep(-.42,.13,ray.y+.05*sin(3.2*p.z)));
     float pane=n(floor(vec2((p.z+p.x)*.87,p.y*.44)));
     inside*=.68+.48*pane;
     // The lighter blue cabin tint on the two-deck boats admits more
     // bounced light. The water image shifts beneath the reflected skyline.
     if(pigment.b>.31){
       vec2 waterUV=glint*vec2(.52,2.6)+ray.xz*4.1;
       float ripple=n(waterUV+vec2(time*.14,0.));
       vec3 sea=mix(vec3(.07,.175,.22),vec3(.5,.68,.72),ripple*ripple);
       reflectance=mix(reflectance,sea,smoothstep(.03,.32,-ray.y));
       inside+=vec3(.08,.115,.134)*shade*(.25+.75*chair);
       inside*=1.-.49*silhouette;
     }
     c=mix(inside,reflectance,.22+.19*pane+.55*pow(edge,3.))+vec3(.91,.8,.66)*specular;
   }else{
     float side=abs(dot(normal.xz,vec2(-boat.w,boat.z)));
     float t=p.z/(50.*hullScale.y);
     bool small=hullScale.y<.26;
     bool finest=!small&&hullScale.x<.44;
     bool solano=hullScale.x>.477;
     float deck=small?1.67:(finest?3.22:2.66);
     float h=p.y/deck;
     if(h<.99&&side>.7&&pigment.b>pigment.r+.18){
       float sweep=.57+.24*sin(t*5.2-.46)+.081*cos(t*8.);
       float ribbon=abs(h-sweep)-.05-.036*sin(t*6.);
       float aa=max(.002,fwidth(ribbon));
       c=mix(c,vec3(.035,.59,.67),smoothstep(-.3,.46,h-sweep+.14));
       c=mix(c,vec3(.915,.92,.895),1.-smoothstep(-aa,aa,ribbon));
       c=mix(c,vec3(.74,.865,.88),(1.-smoothstep(.009,.009+aa,abs(h-sweep+.141)))*smoothstep(.18,.66,abs(t)));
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
     float line=small?.744:.8;
     if(side>.84&&abs(t-.32)<.124&&abs(h-line)<.106){
       vec2 uv=vec2(.5+(t-.32)*sign(p.x)/.243,.125-(h-line)*.99);
       vec3 baseColor=small && pigment.r>.8?vec3(.93):vec3(.023,.195,.29);
       vec3 ink=small && pigment.r>.8?vec3(.05,.18,.23):vec3(.98);
       float margin=smoothstep(.065,.105,abs(h-line));
       c=mix(mix(baseColor,ink,1.-texture(lettering,uv).r),c,margin);
     }
     float top=deck+(small?2.38:2.72);
     if(material==6){
       float base=top+((finest||solano)?1.58:.1);
       c=mix(c,pigment.b>.5?vec3(.063,.25,.36):vec3(.99),ferryMark(vec2(-p.x/(small?2.46:4.74),(p.y-base-(finest||solano?.53:.45))/.54),0.));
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
     c*=.36+.29*ambient+.54*facing*light;
     c*=.68+.32*smoothstep(-.08,.61,p.y);
     c=mix(c,sky,.031+.13*edge*edge)+specular*.28;
     if(night)c+=pigment*.16;
   }
   color=vec4(fog(c,length(world-eye)),1.);
   return;
 }
#endif
`;
