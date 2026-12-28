// In passengerFloat coordinates +u is shoreward, -v faces the ferry.
type Place = (
  u: number,
  v: number,
  y: number,
  w: number,
  d: number,
  h: number,
  paint: number,
  style?: number,
  tilt?: number,
) => void;
const steel = 0xabb9bb,
  navy = 0x204865,
  gold = 0xefad31;

export function footGangway(place: Place) {
  // Incline deck, fascia, canopy and handrails about the same hinge.
  // Both ends are level landings. Keep the span between them clear of piles.
  const toe = 12,
    run = 33,
    rise = 2.64;
  const grade = Math.atan2(rise, run);
  const length = Math.hypot(run, rise);
  const span = (
    v: number,
    h: number,
    d: number,
    depth: number,
    color: number,
  ) =>
    place(
      toe + run / 2,
      v,
      3 + rise / 2 + h,
      length,
      d,
      depth,
      color,
      -6,
      grade,
    );
  span(0, -0.19, 7.85, 0.38, 0x878882);
  span(0, 3.53, 7.27, 0.23, 0x476d80);
  place(53, 0, 5.19, 16, 8, 0.9, 0x877d6c);
  place(53, 0, 9.17, 16, 7.27, 0.23, 0x476d80);
  // Raised sheet folds follow the truss grade up to the fixed landing.
  // Project the roof thickness onto vertical before setting their bases.
  const top = 3 + 3.53 + 0.115 / Math.cos(grade);
  for (let i = 0; i < 22; i++) {
    const distance = ((i + 0.5) * run) / 22;
    place(
      toe + distance,
      0,
      top + (distance * rise) / run + 0.028,
      0.079,
      7.27,
      0.082,
      i % 3 === 1 ? 0x698899 : 0x5b7e90,
      -6,
      grade,
    );
  }
  for (let i = 0; i < 10; i++)
    place(45.8 + i * 1.6, 0, 9.313, 0.079, 7.27, 0.082, 0x638497);
  for (const [u, y] of [
    [toe, top],
    [toe + run, top + rise],
  ] as const) {
    place(u, 0, y + 0.024, 0.52, 7.37, 0.081, 0x283e49);
    place(u, 0, y + 0.088, 0.416, 7.44, 0.086, 0x92a8af);
  }
  for (const side of [-1, 1]) {
    span(side * 3.632, 3.59, 0.086, 0.161, 0x98adb0);
    place(53, side * 3.632, 9.23, 16, 0.086, 0.161, 0x98adb0);
  }
  for (const side of [-1, 1]) {
    const v = side * 3.48;
    span(v, -0.41, 0.26, 0.48, navy);
    span(v, 3.38, 0.23, 0.21, steel);
    place(53, v, 9.02, 16, 0.23, 0.21, steel);
    for (const h of [0.12, 0.61, 1.1]) {
      span(v, h, 0.115, 0.098, steel);
      place(53, v, 5.64 + h, 16, 0.115, 0.098, steel);
    }
    for (let j = 0; j <= 12; j++) {
      const u = toe + (j * run) / 12,
        y = 3 + (rise * j) / 12;
      place(u, v, y + 1.68, 0.14, 0.14, 3.43, steel);
      if (j === 12) break;
      const dy = rise / 12 + (j % 2 ? -3.12 : 3.12);
      place(
        u + run / 24,
        v,
        y + rise / 24 + 1.71,
        Math.hypot(run / 12, dy),
        0.12,
        0.137,
        steel,
        -6,
        Math.atan2(dy, run / 12),
      );
    }
    for (const u of [45.6, 53, 60.4]) {
      place(u, v, 1.9, 0.81, 0.81, 5.94, 0x433c35);
      place(u, v, 7.31, 0.19, 0.19, 3.46, navy);
    }
  }
  // Shore approach. The glazed walkway on the skewed boardwalk
  // ends at (88.1,-19.5) in these axes. Turn through its rail break
  // to meet the stair foot without crossing the lift landing.
  // The rail break spans u=59.8 to 68.37. Keep the last run
  // between the stair nosing at 65.34 and the outside rail at 66.94.
  const stripe = 0xffce58;
  place(79.4, -19.48, 3.032, 17.4, 0.48, 0.068, stripe);
  place(66.1, -8.49, 3.032, 0.48, 12.78, 0.068, stripe);
  // Shared edges keep the paint continuous without overlapping top faces.
  for (let i = 0; i < 24; i++) {
    const width = 4.84 / 24;
    const x = (i + 0.5) * width;
    const outer = Math.sqrt(4.84 ** 2 - x * x);
    const inner = Math.sqrt(Math.max(0, 4.36 ** 2 - x * x));
    place(
      70.7 - x,
      -14.88 - (outer + inner) / 2,
      3.032,
      width,
      outer - inner,
      0.068,
      stripe,
    );
  }
  place(65.59, -2.34, 3.032, 0.54, 0.48, 0.068, stripe);
  // Return the guard to the stair stringer, outside the turn.
  for (const y of [3.35, 3.71, 4.08]) {
    place(60.99, -13.25, y, 0.09, 19.5, 0.08, steel);
    place(58.84, -23, y, 4.3, 0.09, 0.08, steel);
  }
  for (let i = 0; i <= 10; i++)
    place(60.99, -23 + 1.95 * i, 3.54, 0.12, 0.12, 1.15, navy);
  for (const u of [56.69, 58.84]) place(u, -23, 3.54, 0.12, 0.12, 1.15, navy);
  // Keep the sign clear of the inside of the bend.
  place(62.4, -16.9, 4.62, 0.17, 0.17, 3.25, navy);
  place(62.4, -16.9, 5.68, 0.19, 2.63, 1.27, navy);
  place(62.4, -16.9, 5.09, 0.26, 2.64, 0.114, gold);
  // Both faces point along +v toward the stair. Carry one raised
  // arrow through the panel so it reads from the water as well.
  place(62.4, -17.21, 5.73, 0.286, 1.46, 0.245, 0xfffbe6);
  for (let j = 0; j < 7; j++)
    place(
      62.4,
      -16.42 + j * 0.094,
      5.73,
      0.295,
      0.094,
      0.97 - j * 0.139,
      0xfffbe6,
    );
  // A stair and glazed lift join the upper landing to the boardwalk.
  // The boardwalk in harbor.ts meets the stair side at an angle.
  // Carry the lower landing past the lift doors on its own pile cap.
  for (const y of [5.76, 6.25, 6.74])
    place(60.94, 2.89, y, 0.115, 1.18, 0.098, steel);
  place(60.94, 3.48, 6.19, 0.12, 0.12, 1.15, navy);
  place(64, 0, 2.42, 6.4, 6.32, 1.16, 0x887f70);
  place(66.8, 0, 1.67, 0.62, 6.41, 0.53, 0x625e55);
  for (const v of [-2.74, 2.74])
    place(66.8, v, 0.41, 0.79, 0.79, 2.91, 0x413b35);
  for (const y of [3.35, 3.71, 4.08]) {
    place(64, 2.97, y, 5.88, 0.09, 0.08, steel);
    place(66.94, -0.11, y, 0.09, 6.16, 0.08, steel);
  }
  for (const u of [61.06, 63, 65, 66.94])
    place(u, 2.97, 3.54, 0.12, 0.12, 1.15, navy);
  for (const v of [0.91, -1.14, -3.19])
    place(66.94, v, 3.54, 0.12, 0.12, 1.15, navy);
  for (let i = 0; i < 15; i++) {
    const u = 61.14 + i * 0.28;
    const h = ((15 - i) * rise) / 16;
    place(u, -2.11, 3 + h / 2, 0.28, 2.88, h, 0x949287);
    place(u + 0.1, -2.11, 3.01 + h, 0.074, 2.88, 0.025, gold);
  }
  for (const v of [-3.51, -0.71]) {
    place(
      63.1,
      v,
      5.4,
      Math.hypot(4.2, rise),
      0.1,
      0.1,
      steel,
      -6,
      -Math.atan2(rise, 4.2),
    );
    for (const i of [0, 7, 14])
      place(
        61.14 + i * 0.28,
        v,
        3.61 + ((15 - i) * rise) / 16,
        0.1,
        0.1,
        1.25,
        steel,
      );
  }
  place(62.54, 0.82, 4.31, 3.1, 3, 10.74, 0x486576, 5);
  place(62.54, 0.82, 9.79, 3.59, 3.49, 0.27, navy);
  for (const u of [61, 64.08]) {
    for (const v of [-0.67, 2.31]) place(u, v, 6.3, 0.17, 0.17, 6.74, steel);
    place(u, 0.82, u === 61 ? 6.77 : 4.13, 0.18, 1.64, 2.25, 0x273843);
  }
}

// A single face carries the lettering, in metres. Evaluate only the
// current glyph and filter the strokes at the projected pixel width.
export const boardingSign = `
float gateBar(vec2 p,vec2 halfSize){
  vec2 d=abs(p)-halfSize;
  return max(d.x,d.y);
}
float gateInk(vec2 point,vec2 pixel){
  float cell=point.x/.675+6.;
  int i=int(floor(cell));
  if(i<0||i>=12||i==4)return 0.;
  vec2 p=vec2((fract(cell)-.5)*.675,point.y-.05);
  float stroke=.071;
  float d=gateBar(p+vec2(.184,0.),vec2(stroke,.42));
  float top=gateBar(p-vec2(0.,.353),vec2(.256,.067));
  if(i==1||i==2){
    // The O has straight sides with semicircular ends.
    d=abs(length(vec2(p.x,max(0.,abs(p.y)-.165)))-.189)-stroke;
  }else if(i==3||i==9){
    d=gateBar(p,vec2(stroke,.42));
    if(i==3)d=min(d,top);
  }else if(i==7||i==8){
    vec2 q=p-vec2(.013,.18);
    float bowl=abs(length(vec2(max(0.,q.x),q.y))-.174)-.066;
    vec2 leg=vec2(.19,-.39);
    float kick=length(p-leg*clamp(dot(p,leg)/dot(leg,leg),0.,1.))-.074;
    d=min(d,min(max(bowl,-.184-p.x),max(kick,-.42-p.y)));
  }else if(i==11){
    // Clip opposite quadrants of the two bowls to open both terminals.
    vec2 q=p*vec2(.94,1.);
    float upper=abs(length(q-vec2(0.,.176))-.18)-.069;
    float lower=abs(length(q+vec2(0.,.176))-.18)-.069;
    d=min(max(upper,min(q.x-.025,.165-q.y)),
          max(lower,min(-q.x-.025,.165+q.y)));
  }else{
    float middle=gateBar(p-vec2(-.022,.022),vec2(.207,.064));
    d=min(d,min(top,middle));
    if(i==6||i==10)d=min(d,gateBar(p+vec2(0.,.353),vec2(.256,.067)));
  }
  float aa=max(.007,.48*max(pixel.x,pixel.y));
  return (1.-smoothstep(-aa,aa,d))*(1.-smoothstep(.18,.55,aa));
}
`;

export function boardingGate(place: Place, away: boolean) {
  apronFinish(place);
  const gate = -15.35;
  // Material 15 draws the sign directly on the outward face.
  place(gate, -21.31, 6.16, 8.9, 0.2, 1.37, navy, 15);
  place(gate, -21.43, 5.56, 8.91, 0.075, 0.105, gold);
  for (const side of [-1, 1]) {
    const u = gate + side * 1.96;
    place(u, -21.37, 4.31, 0.18, 0.2, 2.62, navy);
    place(u, -21.37, 4.12, 0.41, 0.3, 0.37, gold);
    place(u, -21.37, 4.48, 0.17, 0.17, 0.35, away ? 0xe84b26 : 0x5cc683);
    for (let i = 0; i < 7; i++) {
      const offset = (i + 0.5) * 0.28;
      place(
        u - side * (away ? offset : 0),
        -21.17 + (away ? 0 : offset),
        4.09,
        away ? 0.28 : 0.118,
        away ? 0.118 : 0.28,
        0.19,
        i % 2 ? 0xc83f29 : 0xf6f0df,
      );
    }
  }
  place(gate, -20.96, 3.018, 3.61, 0.38, 0.034, gold);
  // The moored background vessel already carries a deployed gangway
  // in marina.ts. For the sailing scene, show its retracted counterpart
  // at the foil boat's aft gate, inside the v = -22.635 rub strips.
  if (away) retractedGangway(place, gate);
  // Curbs frame the turn into the two gate leaves.
  for (const v of [-19.7, -16.4]) {
    const start = v === -19.7 ? -13.69 : -16.98;
    const span = 7 - start;
    place(start + span / 2, v, 3.019, span, 0.11, 0.036, gold);
    for (let i = 0; i <= 9; i++) {
      const u = start + (i * span) / 9;
      place(u, v, 3.48, 0.09, 0.09, 0.96, steel);
      place(u, v, 3.98, 0.14, 0.14, 0.11, navy);
    }
    place(start + span / 2, v, 3.86, span, 0.072, 0.08, navy);
  }
}

function retractedGangway(place: Place, gate: number) {
  const heel = -21.32,
    toe = -22.42;
  const mid = (heel + toe) / 2,
    length = heel - toe;
  // Recessed hinge, nonskid tread and a captive sliding end plate.
  const recess = 0x23333c;
  place(gate, heel, 3.045, 2.33, 0.274, 0.091, recess);
  for (let i = -3; i <= 3; i++) {
    place(
      gate + i * 0.25,
      heel,
      3.091,
      0.204,
      0.164,
      0.088,
      i % 2 ? steel : 0x69757a,
    );
  }
  place(gate, mid - 0.065, 3.054, 1.92, length - 0.13, 0.082, 0x53636b);
  // Leave daylight between the two boxed slide channels. The
  // replaceable nose fits behind the outer face of the rub strips.
  place(gate, mid - 0.116, 2.991, 1.76, length, 0.055, recess);
  place(gate, toe - 0.085, 3.036, 1.83, 0.17, 0.072, gold);
  place(gate, toe - 0.173, 3.041, 1.84, 0.036, 0.043, steel);
  for (const side of [-1, 1]) {
    const track = gate + side * 0.63;
    place(track, mid, 2.869, 0.138, length, 0.224, navy);
    place(track, mid, 2.769, 0.202, length, 0.047, steel);
    place(track, toe - 0.026, 2.899, 0.19, 0.062, 0.159, recess);
    place(track, toe - 0.067, 2.908, 0.088, 0.042, 0.075, steel);
    place(
      gate + side * 0.821,
      toe - 0.096,
      3.074,
      0.128,
      0.133,
      0.018,
      side > 0 ? 0x9c9278 : steel,
    );
  }
  for (const side of [-1, 1]) {
    const u = gate + side * 0.95;
    place(u, mid, 3.08, 0.13, length, 0.22, gold);
    for (const v of [heel, toe]) {
      place(u, v, 3.61, 0.095, 0.1, 1.09, steel);
      place(u, v, 3.14, 0.22, 0.19, 0.21, navy);
    }
    for (const y of [3.6, 4.13]) place(u, mid, y, 0.095, length, 0.095, steel);
    // Shore-side pivot housings tie the narrower plate into the gate.
    place(gate + side * 1.46, -21.69, 3.22, 0.7, 0.61, 0.45, navy);
    place(gate + side * 1.46, -21.69, 3.47, 0.75, 0.66, 0.07, steel);
    place(gate + side * 1.46, -22.02, 3.26, 0.42, 0.08, 0.12, gold);
  }
}

// Carry the expansion joints to the edge beams under the canopy.
function apronFinish(place: Place) {
  const seal = 0x665e52;
  for (let u = -40; u <= 10; u += 5) {
    place(u, -9, 3.013, 0.046, 25.94, 0.026, u % 15 ? seal : 0x726859);
  }
  // Meet the angled finger at its actual toe (-43,-9). Continue the
  // two paving courses across the change of slab, inside the guard.
  const bend = 0.73;
  const farEdge = (v: number) =>
    -43 - (9 + v) / Math.tan(bend) - 2.61 / Math.sin(bend);
  for (const v of [-4, -8.1, -11.51, -15, -20.47]) {
    const end = v >= -8.1 ? farEdge(v) : -44.45;
    place((end + 12.45) / 2, v, 3.017, 12.45 - end, 0.047, 0.034, seal);
  }
  for (const u of [-50, -55, -60, -65, -70]) {
    const v = -9 - (u + 43) * Math.tan(bend);
    place(u, v, 2.991, 0.046, 5.22 / Math.cos(bend), 0.032, seal);
  }
  // Cap the dark channel only where the finger overlaps it. Leave
  // the exposed fascia intact on the water side of the guardrail.
  place(-44.54, -7.55, 2.997, 0.19, 7, 0.032, 0x877d6c);
  place(-44.54, -7.55, 3.013, 0.046, 7, 0.026, seal);
  place(-17, 0, 3.017, 57.95, 0.048, 0.034, seal);
  for (const v of [-3.21, 3.21])
    for (let i = -4; i <= 1; i++) {
      place(i * 11, v, 3.019, 1.26, 1.26, 0.038, 0x635f55);
      place(i * 11, v, 3.31, 0.394, 0.394, 0.165, steel);
    }
  // A worn grip strip along the queue, with short replacement panels.
  for (let i = 0; i < 10; i++) {
    const u = 5.75 - 2.32 * i;
    place(
      u,
      -18.08,
      3.021,
      2.25,
      2.08,
      0.042,
      [0x706e63, 0x79776e, 0x66665e, 0x767366][i % 4]!,
    );
  }
  for (const u of [-40, -30, -20, -10, 0, 10]) {
    const stain = 0.56 + 0.19 * Math.sin(u + 1);
    place(u, -21.91, stain / 2, 1, 1.21, stain, 0x27322a);
    place(u, -21.91, stain + 0.08, 0.99, 1.2, 0.16, 0x58523e);
    // Paint loss and sliding wear follow the cap and fender faces in
    // city.ts. Keep the two real fastener heads flush with the top.
    for (const side of [-1, 1])
      place(u + side * 0.31, -21.91, 4.571, 0.084, 0.092, 0.035, 0xac955d);
  }
}
