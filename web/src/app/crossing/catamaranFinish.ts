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
     float seat=fract(p.z*.83+p.x*.53);
     float shade=smoothstep(.14,.43,seat)*(1.-smoothstep(.65,.96,seat));
     vec3 inside=mix(vec3(.043,.087,.123),vec3(.193,.213,.199),shade*.57);
     inside+=.067*n(floor(p.zx*.88));
     if(night||dusk)inside+=vec3(.48,.33,.16)*(.33+.61*shade)*(.78+.22*sin(p.z*3.3));
     vec3 reflectance=mix(sky,vec3(.59,.719,.792),.31*smoothstep(-.42,.13,ray.y+.05*sin(3.2*p.z)));
     float pane=n(floor(vec2((p.z+p.x)*.87,p.y*.44)));
     inside*=.68+.48*pane;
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
        if(solano)c=vec3(.051,.289,.424);
        c=mix(c,vec3(.928,.927,.884),1.-smoothstep(-aa,aa,stripe));
       }
     }
     if(side>.84&&abs(t-.32)<.124&&abs(h-.813)<.106){
       vec2 uv=vec2(.5-(t-.32)*sign(p.x)/.243,.125-(h-.813)*.99);
       c=mix(vec3(.033,.212,.274),vec3(.98),1.-texture(lettering,uv).r);
     }
     float top=deck+(small?2.38:2.72);
     if(material==6){
       float base=top+((finest||solano)?2.23:.1);
       c=mix(c,pigment.b>.5?vec3(.063,.25,.36):vec3(.99),ferryMark(vec2(p.x/(small?2.46:4.74),(p.y-base-.45)/.54),0.));
     }
     if(side>.85&&abs(t+.2)<.25&&abs(p.y-top+.22)<.24&&pigment.r>.8){
       c=mix(c,t<-.2?vec3(.81,.23,.08):vec3(.034,.262,.42),ferryMark(vec2(-(t+.2)*sign(p.x)/.48,(p.y-top+.22)/.45),2.));
     }
     // Salt haze on exposed aluminum, runoff below the window bands
     // and uneven wet contact on the two demi-hulls.
     vec2 sheet=vec2(p.z+p.x,p.y);
     float salt=n(sheet*vec2(1.72,.59));
     float drain=n(sheet*vec2(5.3,.31));
     float wet=1.-smoothstep(.05,.67,p.y-.26*salt);
     c*=.88+.15*salt+.065*drain;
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
