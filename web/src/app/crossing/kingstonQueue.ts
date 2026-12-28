export const kingstonQueue = [
  // Station, offset, heading from pier, coat. Keep the first
  // passenger behind the boom even when the ferry is absent.
  [21.65, 9.92, -2.53, 0xd27326],
  [20.17, 9.83, 3.04, 0x783747],
  [19.43, 10.87, -2.74, 0x466a77],
  [18.16, 11.88, -2.18, 0xc59d52],
  [17.05, 10.46, -1.43, 0x3e4741],
  [15.83, 10.83, -1.07, 0x597399],
  [13.47, 11.92, -2.62, 0x42404d],
  [12.73, 10.96, -0.43, 0xb07258],
  [9.23, 10.42, -1.95, 0x314a66],
  [6.79, 11.29, -1.31, 0x809074],
];

// Generate constant shoe positions once from the same poses as fastVisitors.
// Each narrow station interval only evaluates its own contact patch.
export const kingstonContacts = kingstonQueue
  .map(([u = 0, v = 0, angle = 0], i) => {
    const rest = i % 2 === 1;
    const hip = !rest && i !== 8;
    const x = hip ? 0.172 : 0.124;
    const z = rest ? -0.104 : 0.065;
    const c = Math.cos(angle),
      s = Math.sin(angle);
    const dx = c * x - s * z,
      dz = s * x + c * z;
    return `
   if(abs(q.x-${u.toFixed(3)})<.63){
     vec2 d=q-vec2(${(u - 0.05 * s).toFixed(3)},${(v + 0.05 * c).toFixed(3)});
     vec2 foot=vec2(${dx.toFixed(3)},${dz.toFixed(3)});
     float sole=min(length(d-foot),length(d+foot));
     contact=max(contact,.48*(1.-smoothstep(.06,.25+aa,sole))+.29*(1.-smoothstep(.12,.58,length(d))));
   }`;
  })
  .join("");
