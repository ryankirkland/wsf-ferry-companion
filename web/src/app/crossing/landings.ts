import { boardingGate, footGangway } from "./footFerries";
import type { boxes } from "./boxes";
import { fastFerry } from "./marina";
type Add = ReturnType<typeof boxes>["add"];

// End the rails at the shoes of each projecting pile. These stations
// also locate the shadows and runoff on the outer face of the float.
export const berthRails = [
  [-42.25, -21.71, 3.5],
  [-35, -21.71, 9],
  [-25, -21.71, 9],
  [-18.75, -21.71, 1.5],
  [-11.75, -21.71, 2.5],
  [-5, -21.71, 9],
  [5, -21.71, 9],
  [11.25, -21.71, 1.5],
] as const;

// The mapped outer rectangle includes water. Keep the -22 m face of
// the landing fixed to the gangway, with a much narrower walk inland.
export function passengerFloat(add: Add, empty = false) {
  const a = -2.159,
    c = Math.cos(a),
    s = Math.sin(a);
  function place(
    u: number,
    v: number,
    y: number,
    w: number,
    d: number,
    h: number,
    paint: number,
    style = 0,
    taper = 0,
  ) {
    add(
      145 + c * u - s * v,
      y,
      37 + s * u + c * v,
      w,
      h,
      d,
      paint,
      a,
      style,
      taper,
    );
  }
  if (!empty) fastFerry(add);
  const ivory = 0xdad8c9,
    beam = 0x41535a;
  place(-16, -13, 2.43, 57, 18, 1.14, 0x857e72);
  place(-17, 0, 2.42, 58, 8, 1.16, 0x877d6c);
  footGangway(place);
  boardingGate(place, empty);
  // Exposed end of the waiting platform. The crossbeams bear on
  // paired piles. Socket plates pick up the ends of the guardrail.
  for (const u of [-43.2, -33.2, -23.2, -13.2, -3.2, 6.8]) {
    place(u, -13, 1.66, 0.57, 17.93, 0.43, 0x5a5951);
    for (const v of [-19.8, -12.7, -5.61]) {
      place(u, v, 0.47, 0.66, 0.67, 2.94, 0x423f37);
      place(u, v, 1.43, 1.02, 1.31, 0.64, 0x716e62);
      place(u, v, 0.93, 0.75, 0.76, 0.135, 0x7d827e);
    }
  }
  place(-44.53, -13, 2.88, 0.17, 18, 0.22, beam);
  place(-44.55, -13, 2.03, 0.14, 18, 0.18, 0x554b3e);
  for (let i = 0; i < 6; i++) {
    const v = -20.5 + 3 * i;
    place(-44.58, v, 2.45, 0.18, 0.27, 1.03, 0x686960);
    for (const y of [2.17, 2.7]) place(-44.68, v, y, 0.06, 0.1, 0.1, 0xa2a39b);
  }
  // Angled outer finger and offset landing. The landward end
  // overlaps the apron without intruding into the fast ferry berth.
  const bend = 0.73,
    turn = a - bend,
    along = Math.cos(turn),
    across = Math.sin(turn);
  const toeX = 145 - 43 * c + 9 * s,
    toeZ = 37 - 43 * s - 9 * c;
  function finger(
    distance: number,
    lateral: number,
    y: number,
    w: number,
    d: number,
    h: number,
    color: number,
  ) {
    add(
      toeX - distance * along - lateral * across,
      y,
      toeZ - distance * across + lateral * along,
      w,
      h,
      d,
      color,
      turn,
    );
  }
  // The two rails meet different edges of the stepped apron. Clip
  // the inside run at u=-46 so no posts stand in the entrance.
  const offset = 2.73,
    inset = offset * Math.sin(bend),
    reach = offset * Math.cos(bend),
    inside = (3 + inset) / Math.cos(bend);
  const levels = [3.37, 3.71, 4.08];
  finger(19, 0, 2.3, 40, 5.8, 1.37, 0x948d7e);
  finger(44, 0, 2.31, 10, 8, 1.35, 0x848b86);
  for (const side of [-1, 1]) {
    const start = side < 0 ? 0 : inside;
    const mid = (start + 39) / 2;
    const edge = side * offset;
    // Channel fascia, timber rubbing rail and painted edge line.
    finger(mid, side * 2.91, 2.8, 39 - start, 0.14, 0.29, beam);
    finger(mid, side * 2.92, 1.92, 39 - start, 0.16, 0.19, 0x564c42);
    finger(mid, side * 2.36, 3.003, 39 - start, 0.12, 0.035, 0xd8ae56);
    for (const y of levels) {
      finger(mid, edge, y, 39 - start, 0.08, 0.075, ivory);
      finger(39, side * 3.22, y, 0.08, 0.98, 0.075, ivory);
      finger(43.82, side * 3.71, y, 9.64, 0.08, 0.075, ivory);
      finger(48.64, side * 1.855, y, 0.08, 3.71, 0.075, ivory);
    }
    const bays = Math.ceil((39 - start) / 2.5);
    for (let i = 0; i <= bays; i++) {
      const u = start + (i * (39 - start)) / bays;
      finger(u, edge, 3.54, 0.1, 0.1, 1.15, ivory);
      finger(u, edge, 3.08, 0.26, 0.23, 0.19, beam);
    }
    for (const distance of [8, 16, 24, 32, 38.5]) {
      finger(distance, side * 2.48, 0.33, 0.74, 0.76, 2.84, 0x453f3b);
      finger(distance, side * 2.48, 1.01, 0.81, 0.82, 0.16, 0x808683);
      finger(distance, side * 2.94, 2.33, 0.31, 0.2, 1.29, 0x635e53);
    }
    for (const distance of [40.3, 44.1, 48.6]) {
      finger(distance, side * 3.69, 1.82, 0.7, 0.66, 4.8, 0x433e39);
      finger(distance, side * 3.69, 4.27, 0.74, 0.72, 0.15, ivory);
      finger(distance, side * 4.03, 1.89, 0.77, 0.41, 3.24, 0x24292b);
    }
    finger(39, side * 3.71, 3.54, 0.1, 0.1, 1.15, ivory);
  }
  for (const u of [8, 16, 24, 32, 38.5])
    finger(u, 0, 1.45, 0.56, 6.02, 0.43, 0x686357);
  finger(48.64, 0, 3.54, 0.1, 0.1, 1.15, ivory);
  for (const [u, v, w] of [...berthRails, [-17, 3.76, 58]] as const) {
    for (const y of [3.37, 3.71, 4.08]) place(u, v, y, w, 0.069, 0.063, ivory);
    const bays = Math.ceil(w / 2.6);
    for (let k = 0; k <= bays; k++)
      place(u - w / 2 + (k * w) / bays, v, 3.52, 0.1, 0.1, 1.15, ivory);
  }
  // Return the handrails across the ends of the platform. Leave
  // the diagonal finger open between its two handrails at the toe.
  const toeRail = -9 - reach;
  const link = inset - 1;
  for (const y of levels)
    place(-44 - link / 2, toeRail, y, link, 0.08, 0.075, ivory);
  for (const [u, start, stop] of [
    [-44, -21.71, toeRail],
    [-46, -9 + reach + inside * Math.sin(bend), 3.76],
    [12, -21.71, -3.76],
  ] as const) {
    const span = stop - start;
    const bays = Math.ceil(span / 2.5);
    // The longitudinal runs already supply the three corner posts.
    const last = u === -44 ? bays : bays - 1;
    for (let i = 1; i <= last; i++) {
      const v = start + (i * span) / bays;
      place(u, v, 3.52, 0.1, 0.1, 1.15, ivory);
      place(u, v, 3.14, 0.31, 0.26, 0.22, 0x686d69);
    }
    for (const y of [3.37, 3.71, 4.08])
      place(u, (start + stop) / 2, y, 0.069, span, 0.063, ivory);
    place(u, (start + stop) / 2, 3.08, 0.18, span, 0.16, beam);
  }
  // Edge beam and wear strip stop at the opening for the gangway.
  for (const [u, w] of [
    [-31, 26],
    [-0.5, 25],
  ] as const) {
    place(u, -22.04, 2.87, w, 0.16, 0.24, beam);
    place(u, -21.96, 3.025, w, 0.25, 0.05, 0xd9a94c);
  }
  for (let i = -4; i <= 1; i++) {
    for (const v of [-3.21, 3.21]) {
      place(i * 11, v, 1.19, 1.03, 1.03, 4.2, 0x433c35);
      place(i * 11, v, 4.62, 0.19, 0.19, 3.71, beam);
    }
  }
  for (let i = -4; i <= 1; i++) {
    place(i * 10, -21.91, 1.6, 0.96, 1.17, 5.4, 0x403936);
    place(i * 10, -21.91, 4.43, 1.05, 1.21, 0.27, 0xe2b25c);
  }
  // The waiting room is offset from the public walk. Leave a clear
  // path along the outer apron to the gate at u=-15.35.
  waitingHall(place);
  place(-17, -10, 7.15, 32.16, 10, 0.36, ivory);

  // Match the glazing pitch of the terminal room. Projecting
  // columns, sill and transom frame the recessed queue on each end.
  for (const side of [-1, 1]) {
    for (let j = -2; j <= 2; j++) {
      place(-17 + j * 5.77, -10 + side * 4.56, 5.03, 0.17, 0.26, 4.08, ivory);
    }
    const x = -17 + side * 15.04;
    if (side > 0)
      for (let j = -1; j <= 1; j++)
        place(x, -10 + j * 2.885, 5.03, 0.26, 0.16, 4.08, ivory);
    for (const y of [3.31, 5.97]) {
      place(-17, -10 + side * 4.56, y, 30.16, 0.21, 0.14, beam);
      if (side > 0) place(x, -10, y, 0.23, 9.18, 0.14, beam);
    }
    place(-17, -10 + side * 4.56, 3.14, 30.2, 0.32, 0.29, ivory);
    if (side > 0) place(x, -10, 3.14, 0.32, 9.21, 0.29, ivory);
    // Rubber rubbing strip and timber fender shoes.
    for (let i = 0; i < 6; i++) {
      const u = -40 + i * 10;
      // Carry the rubbing shoes through the full wave trough, retaining
      // the fixing height above the water and the existing berth clearance.
      place(u + side * 0.41, -22.54, 1.55, 0.18, 0.19, 4.97, 0x292b2b);
      for (const y of [1.48, 3.97])
        place(u + side * 0.41, -22.66, y, 0.12, 0.08, 0.12, 0x828077);
    }
  }
  // The taper narrows the top face only. Measure the seam from the
  // outer edge of the flat ridge to the full width of the eave.
  for (const [v, length, width, rise, center, taper, paint] of [
    [-10, 32, 10.3, 1.41, 7.96, 0.97, 0x396075],
    [0, 58, 7.31, 1.22, 7.24, 0.98, 0x416374],
  ] as const) {
    const base = center - rise / 2;
    const run = (width * taper) / 2;
    const ridge = width - 2 * run;
    place(-17, v, center, length, width, rise, paint, 0, -taper);
    place(-17, v, base + rise + 0.045, length, ridge + 0.19, 0.135, 0x698991);
    for (const side of [-1, 1]) {
      const angle = -side * Math.atan2(rise, run);
      const eave = v + (side * width) / 2;
      // Dark trough with a bright turned lip, below the seam ends.
      place(
        -17,
        eave + side * 0.096,
        base - 0.023,
        length,
        0.26,
        0.12,
        0x263e48,
      );
      place(
        -17,
        eave + side * 0.22,
        base + 0.021,
        length,
        0.074,
        0.183,
        0x94a5a6,
      );
      for (let j = 1; j < length; j += 2)
        place(
          -17 - length / 2 + j,
          eave - (side * run) / 2,
          center + 0.052,
          0.087,
          Math.hypot(run, rise),
          0.126,
          j % 6 === 1 ? 0x698899 : 0x5b7e90,
          -5,
          angle,
        );
    }
  }
  for (let j = 0; j < 16; j++)
    place(-32 + j * 2, -10, 7.28, 0.095, 10.52, 0.13, beam);
  place(-17, 0, 6.52, 58, 7.2, 0.31, ivory);

  // Gate canopy slopes from the shelter clerestory to the back
  // of the FOOT FERRIES fascia. Carry the same pitch through each fold.
  const gate = -15.35,
    front = -21.25,
    back = -14.54,
    mid = (front + back) / 2,
    rise = 0.32,
    run = back - front,
    slope = Math.atan2(rise, run),
    length = Math.hypot(run, rise),
    height = 6.69;
  place(gate, mid, height, 4.65, length, 0.098, 0x496f82, -5, slope);
  for (let j = -2; j <= 2; j++)
    place(
      gate + j * 0.775,
      mid,
      height + 0.076,
      0.064,
      length,
      0.078,
      j % 2 ? 0x6a8792 : 0x78959f,
      -5,
      slope,
    );
  for (const side of [-1, 1]) {
    const u = gate + side * 2.05;
    for (const v of [-15.1, -20.39]) {
      const top = height + ((v - mid) * rise) / run - 0.23;
      place(u, v, (3 + top) / 2, 0.17, 0.21, top - 3, beam);
    }
    place(u, -20.69, 3.65, 0.65, 0.43, 1.38, 0xa94426);
    // Recessed bearer, folded edge and narrow turned lip.
    place(u, mid, height - 0.149, 0.18, length, 0.21, 0x253e48, -5, slope);
    place(
      gate + side * 2.319,
      mid,
      height - 0.025,
      0.083,
      length,
      0.158,
      0x536b76,
      -5,
      slope,
    );
    place(
      gate + side * 2.35,
      mid,
      height + 0.058,
      0.1,
      length,
      0.045,
      0x9dacad,
      -5,
      slope,
    );
  }
  place(
    gate,
    back - 0.14,
    height + rise / 2 + 0.092,
    4.76,
    0.34,
    0.097,
    0x84979a,
  );
  place(gate, back - 0.028, 6.951, 4.79, 0.091, 0.245, 0x586f75);
}

// The rendered glass is opaque. Recess it behind the actual seat row
// and entry porch so the columns and benches separate as the view turns.
function waitingHall(
  place: (
    u: number,
    v: number,
    y: number,
    w: number,
    d: number,
    h: number,
    paint: number,
    style?: number,
  ) => void,
) {
  const teal = 0x275064,
    trim = 0xdad8c9,
    aluminum = 0xb4c1c1;
  place(-16.36, -9.42, 5.02, 28.72, 7.84, 4.07, 0x81939a, 5);
  place(-2.09, -13.91, 5, 0.18, 1.2, 4, 0x769ca8, 6);
  place(-2.04, -14.53, 5, 0.18, 0.18, 4, trim);
  // Recessed double doors face the diagonal finger. Side lights sit
  // forward of the door plane and return into the deep jambs.
  for (const side of [-1, 1]) {
    const v = -10 + side * 3.13;
    place(-31.34, v, 5, 1.32, 2.74, 4, 0x769ca8, 6);
    place(-32.05, v, 3.2, 0.19, 2.76, 0.4, trim);
    for (const y of [3.48, 5.85]) place(-32.04, v, y, 0.14, 2.72, 0.13, teal);
    for (const offset of [-1.36, 0, 1.36])
      place(-32.05, v + offset, 5, 0.15, 0.14, 4, trim);
    place(-31.44, -10 + side * 1.69, 4.57, 1.48, 0.18, 3.14, teal);
    place(-32.19, -10 + side * 1.69, 4.57, 0.13, 0.24, 3.14, 0xdc9a36);
    const door = -10 + side * 0.78;
    place(-30.86, door, 4.31, 0.26, 1.56, 2.62, teal);
    place(-31, door, 4.44, 0.07, 1.37, 2.16, 0x416979, 6);
    place(-31.04, door, 3.19, 0.1, 1.41, 0.27, aluminum);
    place(-31.06, door, 4.03, 0.085, 1.43, 0.12, aluminum);
    const handle = -10 + side * 0.22;
    for (const y of [3.83, 4.58])
      place(-31.14, handle, y, 0.24, 0.085, 0.085, teal);
    place(-31.27, handle, 4.21, 0.088, 0.086, 0.88, 0xffcf66);
  }
  place(-31.72, -10, 3.03, 1.52, 3.18, 0.06, aluminum);
  place(-32.45, -10, 3.065, 0.18, 3.2, 0.03, 0xe8af48);
  place(-33.3, -10, 3.017, 1.41, 2.96, 0.034, 0x37484c);
  place(-31.91, -10, 5.86, 2.36, 3.87, 0.36, teal);
  place(-32.81, -10, 5.65, 0.32, 3.2, 0.08, 0xffecc1);
  place(-33.12, -10, 5.86, 0.12, 3.92, 0.18, 0xffbe57);
  place(-32, -10, 6.51, 0.15, 3.54, 0.94, 0x688e9d, 6);
  // Timetable case mounted between the entrance and the first bench.
  // The raised aluminum surround keeps the paper behind a weather seal.
  place(-3.82, -13.395, 4.76, 2.32, 0.145, 1.48, teal);
  place(-3.82, -13.483, 4.76, 2.18, 0.052, 1.34, 0xc4d1c8, 9);
  place(-3.82, -13.515, 5.285, 2.08, 0.023, 0.18, 0x285874);
  place(-3.82, -13.505, 5.51, 2.38, 0.25, 0.065, aluminum);
  // Reflective clerestory panes and a sheltered timber bench
  // in selected bays. Keep the gate canopy and approach clear.
  for (const j of [-2, -1, 0, 1]) {
    const u = -17 + (j + 0.5) * 5.77;
    place(u, -14.51, 6.49, 5.6, 0.12, 0.88, 0x72939c, 6);
    for (const offset of [-1.44, 0, 1.44])
      place(u + offset, -14.6, 6.49, 0.08, 0.1, 0.97, aluminum);
    if (j === 0) continue;
    for (const offset of [-1.62, 0, 1.62]) {
      place(u + offset, -13.85, 3.23, 0.11, 0.56, 0.46, teal);
      place(u + offset, -13.59, 3.55, 0.11, 0.12, 1.11, teal);
      place(u + offset, -14.12, 3.64, 0.08, 0.08, 0.28, aluminum);
      place(u + offset, -13.89, 3.8, 0.09, 0.64, 0.1, aluminum);
    }
    const timber = j === -2 ? 0xa56e45 : j === -1 ? 0xba865a : 0xc99665;
    place(u, -13.94, 3.47, 4.14, 0.56, 0.11, 0x98653e);
    for (const y of [3.71, 3.92, 4.13])
      place(u, -13.69, y, 4.14, 0.11, 0.16, timber);
    if (j === -2) {
      // A small canvas carry-on in the adjoining seat, with reinforced
      // corners and a short webbing loop that clears the armrest.
      const bag = u - 0.69;
      place(bag, -13.95, 3.56, 0.54, 0.35, 0.07, 0x262f36);
      place(bag, -13.95, 3.784, 0.53, 0.32, 0.39, 0x324954);
      place(bag, -13.95, 4.004, 0.43, 0.28, 0.08, 0x425660);
      place(bag, -14.125, 3.708, 0.41, 0.08, 0.196, 0x526a73);
      for (const side of [-1, 1]) {
        place(bag + side * 0.17, -14.17, 3.745, 0.036, 0.026, 0.22, 0x293137);
        place(bag + side * 0.089, -13.95, 4.08, 0.035, 0.054, 0.102, 0x262f36);
      }
      place(bag, -13.95, 4.131, 0.204, 0.054, 0.035, 0x262f36);
    }
  }
}
