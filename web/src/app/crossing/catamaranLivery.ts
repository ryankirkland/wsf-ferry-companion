// Applied inside the passenger hull material pass. Heights are in deck units.
export const livery = `
     bool commuter=!small&&!finest&&!solano;
     if(small&&h<.99&&(side>.7||t>.86)&&pigment.b>pigment.r+.18){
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
         float u=abs(t-.034);
         float crest=.53-.95*pow(abs(u-.52),2.);
         float curl=abs(h-crest)-(.019+.055*smoothstep(.04,.65,u));
         float lower=abs(h-(crest-.14-.35*(u-.68)))-.024;
         float arc=min(curl,max(lower,.46-u));
         float skim=.94-.26*sin(4.7*t+2.1);
         arc=min(arc,abs(h-skim)-.056);
         c=mix(c,vec3(.633,.768,.824),1.-smoothstep(-width,width,arc));
       }else{
         // Finest has a white sweep at the waterline and a fan of tapering
         // stripes. The Enetai pair carry a narrow turquoise sash.
         float head=.86-.215*cos(5.6*t+.99);
         float toe=.31+.114*sin(6.9*t-.4);
         float swash=finest?.546+.194*sin(5.73*t-2.1):.51+.178*sin(5.9*t-.37);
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
         c=mix(vec3(.008,.291,.39),vec3(.018,.656,.707),smoothstep(.2,.96,h+.147*sin(6.3*t)));
         c=mix(c,whitePaint,1.-smoothstep(-width,width,mask));
       }
     }
     if(!small&&!solano&&h<1.&&h>.19&&side>.62&&pigment.b>pigment.r+.18){
       // The negative space at the junction of the two painted waves.
       vec2 delta=abs(vec2((t-(finest?.023:.102))*5.6,h-.6));
       float star=pow(delta.x,.44)+pow(delta.y,.44)-.72;
       c=mix(c,whitePaint,1.-smoothstep(-width,width,star));
     }
     if(commuter&&material==7&&side>.86&&pigment.r>.8&&h>=1.&&h<1.29){
       float cap=max(1.247-1.64*pow(abs(t-.48),2.),1.25-3.77*pow(abs(t+.81),2.));
       c=mix(c,vec3(.0,.47,.54),1.-smoothstep(cap-width,cap+width,h));
     }
     if(solano&&material==7&&side>.87&&pigment.r>.8&&h>=1.&&h<1.31){
       float cap=1.265-2.98*pow(abs(t-.546),2.);
       c=mix(c,vec3(.034,.34,.448),1.-smoothstep(cap-width,cap+width,h));
     }
     // The vessel basis reverses handedness. Increasing local Z
     // reads left to right on the positive X flank, and reverses on
     // the opposite side. The forward face reads toward negative X.
     float line=small?.657:solano?1.115:commuter?1.128:.786;
     float station=t-(small?.608:solano?.52:finest?.46:.397);
     if(side>.84&&abs(station)<.124&&abs(h-line)<.106){
       vec2 uv=vec2(.5+station*sign(p.x)/(small?.213:.243),.125-(h-line)*.99);
       vec3 ink=small && pigment.r>.8?vec3(.05,.18,.23):vec3(.98);
       float margin=max(smoothstep(.063,.105,abs(h-line)),smoothstep(.105,.124,abs(station)));
       float glyph=1.-texture(lettering,uv).r;
       c=mix(mix(c,ink,glyph),c,margin);
     }
     float top=deck+(small?2.38:2.72);
     if(material==6){
       float base=top+(finest?.67:solano?1.03:small?.1:1.11);
       c=mix(c,pigment.b>.5?vec3(.063,.25,.36):vec3(.99),ferryMark(vec2(-p.x/(small?6.09:7.95),(p.y-base-(small?.556:finest||solano?.53:.45))/(small?.53:.44)),0.));
     }
     if(commuter&&material==5&&p.z<0.&&abs(p.x)<1.21){
       vec2 uv=vec2(.5+p.x/2.74,.125-(p.y-deck+.242)*.55);
       float letteringMask=1.-texture(lettering,uv).r;
       float title=letteringMask*(1.-smoothstep(.135,.199,abs(p.y-deck+.242)));
       float home=(1.-texture(lettering,vec2(.5+p.x/2.07,537./768.-(p.y-deck+.524)*.499)).r)*
                  (1.-smoothstep(.066,.093,abs(p.y-deck+.524)));
       c=mix(c,vec3(.033,.07,.093),max(title,home));
     }
     float brand=t-(solano?.165:finest?-.31:commuter?.146:-.2);
     float fascia=p.y-top-(commuter?.49:-.22);
     if(side>.85&&abs(brand)<.25&&abs(fascia)<(commuter?.47:.24)&&pigment.r>.8&&material==7){
       c=mix(c,brand*sign(p.x)>.024?vec3(.81,.23,.08):vec3(.034,.262,.42),ferryMark(vec2(brand*sign(p.x)/.48,fascia/(commuter?.92:.45)),2.));
     }
`;
