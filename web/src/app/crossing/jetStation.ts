// The stair treads extend aft of the waterjets on the 75 ft foil pair.
// Share the inset with both water passes. Hull scale is beam/24, length/100.
export const stairRun = 1.14;
export const jetStation = `
#ifdef PASSENGER
float jetInset(){
  return hullScale.y<.26&&hullScale.x<.35?${stairRun}:0.;
}
#endif
`;
