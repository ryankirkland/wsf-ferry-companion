// Applied inside the passenger hull material pass. Heights are in deck units.
export const livery = `
     bool foilPair=small&&hullScale.x<.35;
     bool commuter=!small&&!finest&&!solano;
     if(foilPair&&h<1.&&(side>.66||t>.85)&&pigment.b>pigment.r+.18){
       float u=abs(t-.267);
       float wave=.326+.22*sin(3.99*u);
       float arc=abs(h-wave)-.046-.046*sin(4.02*u);
       float curl=abs(h-.292-.108*sin(5.4*u))-.092*sin(5.4*u);
       float star=abs(t-.263-.136*(h-.57))-.021-.27*pow(abs(h-.6),1.57);
       float edge=min(min(arc,curl),3.2*star);
       float paintWidth=max(.004,fwidth(h)+fwidth(t));
       float shoulder=.943+.113*sin(5.2*t-1.78);
       edge=min(edge,h-.266);
       edge=min(edge,shoulder-h);
       c=mix(vec3(.014,.257,.421),vec3(.013,.583,.72),smoothstep(.2,.94,h-.38*t));
       c=mix(c,vec3(.937,.94,.924),1.-smoothstep(-paintWidth,paintWidth,edge));
     }else if(small&&h<.99&&(side>.7||t>.86)&&pigment.b>pigment.r+.18){
       // The white shoulder turns up above the blue bow and meets the rub rail.
       float sweep=.57+.24*sin(t*5.2-.46)+.081*cos(t*8.);
       sweep=mix(sweep,.708+.098*sin(6.9*(t-.41)),smoothstep(-.15,.52,t));
       float ribbon=abs(h-sweep)-.05-.036*sin(t*6.);
       float aa=max(.002,fwidth(ribbon));
       c=mix(c,vec3(.035,.59,.67),smoothstep(-.3,.46,h-sweep+.14));
       {
         float forward=smoothstep(.14,.49,t);
         c=mix(c,vec3(.018,.218,.315)+vec3(.015,.19,.239)*(1.-smoothstep(.25,.79,h)),forward);
         ribbon=mix(ribbon,sweep-h,forward);
       }
       c=mix(c,vec3(.915,.92,.895),1.-smoothstep(-aa,aa,ribbon));
       c=mix(c,vec3(.74,.865,.88),(1.-smoothstep(.009,.009+aa,abs(h-sweep+.141)))*smoothstep(.18,.66,abs(t))*(1.-smoothstep(.02,.38,t)));
     }
     // Use the station along each demi-hull to keep the curves continuous
     // as they wrap the flare. Only paint the blue shell, not rails or seals.
     float width=max(.003,fwidth(h)+.75*fwidth(t));
     vec3 whitePaint=vec3(.94,.94,.918);
     if(!small && h<.996 && pigment.b>pigment.r+.18 && (side>.32 || t>.85)){
       if(solano){
         // Solano's pale bow and stern waves peel upward from the dark keel.
         c=mix(vec3(.025,.164,.244),vec3(.028,.364,.493),h);
         // Two shells rise from the boot stripe. The star is negative
         // space between the long upper ribbon and the forward shell.
         float u=t-.088;
         float z=clamp(u/.87,0.,1.);
         float arch=.219+1.51*z*(1.-z);
         float outer=abs(h-arch)-.062*(1.-z);
         float inner=abs(h-.216-.158*sin(4.47*z))-.115*sin(4.47*z);
         float fore=max(min(outer,inner),max(-u,u-.87));
         float a=clamp((-t-.37)/.63,0.,1.);
         float aft=max(abs(h-.241-1.17*a*(1.-a))-.103*sin(a*3.14159),t+.37);
         float echo=max(abs(h-.231-.57*a*(1.-a))-.049*sin(a*3.14159),t+.37);
         float ribbon=abs(h-1.12+.44*cos(5.21*(t+.239)))-.077-.036*sin(t*7.);
         float flare=abs(u-.032*h)-.027-.21*pow(abs(h-.524),1.9);
         float arc=min(min(fore,ribbon),min(aft,echo));
         arc=min(arc,max(flare*6.,.238-h));
         c=mix(c,vec3(.733,.844,.872),1.-smoothstep(-width,width,arc));
       }else if(commuter){
         float z=clamp((t-.067)/.733,0.,1.);
         float crest=.274+1.16*z*(1.-z);
         float lip=abs(h-crest)-.076*(1.-z);
         float curl=abs(h-.267-.115*sin(4.09*z))-.086*sin(4.09*z);
         float fore=max(min(lip,curl),max(.067-t,t-.8));
         float r=clamp((-t-.36)/.64,0.,1.);
         float back=max(abs(h-.19-1.23*r*(1.-r))-.084*sin(3.14*r),t+.36);
         float stripe=abs(h-1.06+.39*cos(5.64*(t+.181)))-.086;
         float flash=max(.25-h,6.*(abs(t-.098+.086*(h-.56))-.019-.21*pow(abs(h-.54),1.63)));
         float mask=min(min(fore,back),min(stripe,flash));
         c=mix(vec3(.008,.133,.219),vec3(.012,.485,.558),smoothstep(.18,1.27,h-.37*t));
         c=mix(c,whitePaint,1.-smoothstep(-width,width,mask));
       }else{
         // Finest has a white sweep at the waterline and a fan of tapering
         // stripes.
         float head=.86-.215*cos(5.6*t+.99);
         float toe=.449+.055*sin(6.9*t-.4);
         float swash=.62+.129*sin(5.73*t-2.1);
         float gap=abs(h-swash)-.048-.042*cos(t*6.23);
         float pin=abs(h-swash+.106+.042*cos(t*6.23))-.012;
         float mask=min(min(gap,pin),min(head-h,h-toe));
         if(finest){
           float feather=abs(h-.781-.285*cos(4.*t+.83))-.038-.027*cos(7.*t);
           mask=min(mask,feather);
         }
         // Reserve an unbroken field of paint beneath the hull lettering.
         float label=length(vec2((t-(finest?.46:.397))/.196,(h-.784)/.205));
         mask=max(mask,(1.-label)*.22);
         mask=mix(mask,min(h-.448,.924-h),smoothstep(.47,.79,t));
         c=mix(vec3(.008,.291,.39),vec3(.018,.656,.707),smoothstep(.2,.96,h+.147*sin(6.3*t)));
         c=mix(c,whitePaint,1.-smoothstep(-width,width,mask));
       }
     }
     if(finest&&h<1.&&h>.19&&side>.62&&pigment.b>pigment.r+.18){
       // The negative space at the junction of the two painted waves.
       vec2 delta=abs(vec2((t-(finest?.023:.102))*5.6,h-.6));
       float star=pow(delta.x,.44)+pow(delta.y,.44)-.72;
       c=mix(c,whitePaint,1.-smoothstep(-width,width,star));
     }
     if(foilPair&&material==7&&side>.84&&pigment.r>.8&&h>=1.&&h<1.39){
       float rise=1.33-2.74*pow(abs(t+.576),2.);
       c=mix(c,vec3(.016,.484,.586),1.-smoothstep(rise-width,rise+width,h));
     }
     if(commuter&&material==7&&side>.86&&pigment.r>.8&&h>=1.&&h<1.29){
       float cap=max(1.253-5.11*pow(abs(t-.407),2.),1.25-3.77*pow(abs(t+.81),2.));
       c=mix(c,vec3(.0,.47,.54),1.-smoothstep(cap-width,cap+width,h));
     }
     if(solano&&material==7&&side>.87&&pigment.r>.8&&h>=1.&&h<1.31){
       float cap=max(1.265-2.98*pow(abs(t-.546),2.),1.23-5.7*pow(abs(t+.636),2.));
       c=mix(c,vec3(.034,.34,.448),1.-smoothstep(cap-width,cap+width,h));
     }
     // The vessel basis reverses handedness. Increasing local Z
     // reads left to right on the positive X flank, and reverses on
     // the opposite side. The forward face reads toward negative X.
     float line=small?.779:solano?1.115:commuter?1.128:.823;
     float station=t-(small?.608:solano?(t<0.?-.636:.52):finest?.46:.397);
     if(side>.84&&abs(station)<.124&&abs(h-line)<.106){
       vec2 uv=vec2(.5+station*sign(p.x)/(solano?.125:finest?.167:small?(foilPair?.213:.259):.176),.125-(h-line)*(solano?1.39:.99));
       vec3 ink=small && pigment.r>.8?vec3(.05,.18,.23):vec3(.98);
       // Keep the smaller Solano mark inside the same atlas cell. The
       // sampler repeats and the next row carries different lettering.
       vec2 border=abs(uv-vec2(.5,.125));
       float margin=max(smoothstep(.089,.112,border.y),smoothstep(.456,.494,border.x));
       float glyph=1.-texture(lettering,uv).r;
       c=mix(mix(c,ink,glyph),c,margin);
     }
     float top=deck+(small?2.38:2.72);
     bool research=small&&!foilPair;
     if(material==6&&!research){
       float base=top+(finest?.67:solano?1.03:small?.1:1.11);
       c=mix(c,pigment.b>.5?vec3(.063,.25,.36):vec3(.99),ferryMark(vec2(-p.x/(small?7.32:7.95),(p.y-base-(small?.556:finest||solano?.53:.45))/(small?.53:.44)),0.));
     }
     if(commuter&&material==5&&p.z<0.&&abs(p.x)<1.21){
       vec2 uv=vec2(.5+p.x/2.74,.125-(p.y-deck+.242)*.55);
       float letteringMask=1.-texture(lettering,uv).r;
       float title=letteringMask*(1.-smoothstep(.135,.199,abs(p.y-deck+.242)));
       float home=(1.-texture(lettering,vec2(.5+p.x/2.07,537./768.-(p.y-deck+.524)*.499)).r)*
                  (1.-smoothstep(.066,.093,abs(p.y-deck+.524)));
       c=mix(c,vec3(.033,.07,.093),max(title,home));
     }
     float slogan=t+(solano?.369:.374);
     float caption=p.y-top-(solano?-.39:.43);
     if((commuter||solano)&&side>.86&&material==7&&abs(slogan)<.16&&abs(caption)<.226&&pigment.r>.79){
       vec2 uv=vec2(.5+slogan*sign(p.x)/.309,(291.-caption*411.)/768.);
       float ink=1.-texture(lettering,uv).r;
       c=mix(c,vec3(.7,.144,.061),ink*(1.-smoothstep(.145,.16,abs(slogan))));
     }
     float brand=t-(solano?.165:finest?-.31:commuter?.146:foilPair?.131:-.2);
     float fascia=p.y-top-(commuter?.49:foilPair?-1.97:-.22);
     if(small&&material==7&&side>.97&&p.y>top+.19&&p.y<top+1.04){
       float along=(p.z-1.17)*sign(p.x);
       float above=p.y-top-.634;
       if(research){
         vec3 teal=vec3(.027,.208,.239);
         float mark=ferryMark(vec2(along/4.7,(above-.13)/.32),1.);
         mark+=ferryMark(vec2(along/4.21,(above+.13)/.29),0.);
         c=mix(c,teal,min(1.,mark));
       }else if(abs(along)<1.11&&abs(above)<.218){
         vec2 uv=vec2(.5+along/2.27,(291.-above*395.)/768.);
         c=mix(c,vec3(.968,.963,.923),1.-texture(lettering,uv).r);
       }
     }
     if(solano&&side>.92&&t>.085&&t<.192&&p.y>top+.36&&p.y<top+2.15&&pigment.r>.8){
       vec2 local=vec2((t-.133)*sign(p.x),p.y-top-1.43);
       float accent=abs(p.y-top-1.92)-.046;
       c=mix(c,vec3(.043,.293,.352),1.-smoothstep(.0,.032,accent));
       float plaque=max(abs(local.x)*19.2-.738,abs(local.y)-.189);
       float plaqueInk=1.-texture(lettering,vec2(.5+local.x/.083,.125-local.y*.53)).r;
       c=mix(c,mix(vec3(.019,.094,.144),whitePaint,plaqueInk),1.-smoothstep(-.019,.019,plaque));
     }
     if(!research&&side>.85&&abs(brand)<.25&&abs(fascia)<(commuter?.47:foilPair?.331:.24)&&pigment.r>.8&&material==7){
       c=mix(c,brand*sign(p.x)>-.039?vec3(.81,.23,.08):vec3(.034,.262,.42),ferryMark(vec2(brand*sign(p.x)/.48,fascia/(commuter?.92:foilPair?.66:.45)),2.));
     }
`;
