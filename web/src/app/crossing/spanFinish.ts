// Metres along and across the Bremerton span, measured from the
// departure frame. Keep material changes local to its physical footprint.
export const spanFinish = `
vec3 spanSurface(vec3 p,vec3 paint,float wear,vec3 pixel) {
 vec2 extent=mat2(.66746283,.74464312,.74464312,.66746283)*pixel.xz;
 vec2 uv=mat2(.66746283,-.74464312,.74464312,.66746283)*(p.xz-vec2(-3.,34.));
 float u=uv.x,v=abs(uv.y);
 if(u< -49.5||u> -1.5||v>11.86)return paint;
 if(abs(p.y-2.93)<.051&&v<6.74){
   float grit=surfaceNoise(uv*18.,extent*18.);
   float scrapes=surfaceNoise(uv*vec2(.29,7.1),extent*vec2(.29,7.1));
   float fan=smoothstep(-22.,-3.,u);
   float drift=n(vec2(u*.093,sign(uv.y)*8.));
   float tire=abs(abs(v-2.8+.09*(wear-.5)+.42*fan*(drift-.5))-.84);
   float rut=1.-smoothstep(.055,.34+.32*fan*drift,tire+.13*(grit-.5));
   paint*=1.-rut*(.065+.21*scrapes)*(.38+.65*n(uv*.41));
   float seam=abs(fract((u+2.5)/5.875)-.5);
   paint*=.81+.19*smoothstep(.001,.011,seam);
   paint*=.85+.18*grit+.14*wear;
   if(p.y>2.946)paint*=.63+.37*smoothstep(.11,.47,scrapes);
   paint*=1.-.31*smoothstep(5.75,6.74,v);
 }else if(v>8.14&&p.y<5.44&&u> -16.2&&u< -5.16){
   float grain=surfaceNoise(vec2(uv.y*22.+u*9.7,p.y*.92),vec2(extent.y*22.+extent.x*9.7,pixel.y*.92));
   float runs=n(vec2(v*6.2+u*2.4,p.y*.38));
   float salt=smoothstep(.46,.92,grain*.41+runs*.42+wear*.31);
   float tide=p.y+.39*(wear-.5)+.28*(runs-.5);
   paint=mix(paint,vec3(.41,.335,.249),.57*salt);
   paint*=.68+.54*grain+.19*wear;
   paint*=mix(vec3(.41,.56,.45),vec3(1.),smoothstep(.7,1.7,tide));
   paint+=vec3(.105,.092,.073)*(1.-smoothstep(.04,.22,abs(tide-1.47)))*wear;
 }else if(u> -15.&&v>7.33&&v<7.92&&p.y<4.){
   float abrasion=n(vec2(u*2.7,p.y*13.));
   paint=mix(paint,vec3(.26,.223,.17),smoothstep(.62,.89,wear*.48+abrasion*.52));
 }
 // Bright center of the signal lens behind the hood.
 float lens=length(vec2(v-7.36,p.y-9.42));
 if(abs(u+8.2425)<.014&&lens<.206)
    paint=mix(vec3(.47,.036,.012),vec3(3.05,.32,.066),1.-smoothstep(.06,.206,lens));
 return paint;
}
`;
