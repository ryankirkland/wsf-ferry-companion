import type { boxes } from "./boxes";
import { fastFerry } from "./marina";
type Add = ReturnType<typeof boxes>["add"];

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
  place(7, 0, 2.42, 106, 8, 1.16, 0x877d6c);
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
  const turn = a - 0.73;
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
      toeX - distance * Math.cos(turn) - lateral * Math.sin(turn),
      y,
      toeZ - distance * Math.sin(turn) + lateral * Math.cos(turn),
      w,
      h,
      d,
      color,
      turn,
    );
  }
  finger(20, 0, 2.29, 42, 5.8, 1.39, 0x989489);
  finger(44, 0, 2.31, 10, 8, 1.35, 0x848b86);
  for (const side of [-1, 1]) {
    for (const distance of [40.3, 44.1, 48.6]) {
      finger(distance, side * 3.69, 1.82, 0.7, 0.66, 4.8, 0x433e39);
      finger(distance, side * 3.69, 4.27, 0.74, 0.72, 0.15, ivory);
      finger(distance, side * 4.03, 1.89, 0.77, 0.41, 3.24, 0x24292b);
    }
    finger(44.5, side * 3.71, 4.01, 8.88, 0.094, 0.089, ivory);
    finger(48.64, side * 1.87, 4.02, 0.11, 3.78, 0.1, ivory);
    finger(20, side * 2.73, 4.02, 40, 0.1, 0.12, ivory);
    for (let i = 0; i <= 10; i++) {
      finger(i * 4, side * 2.73, 3.48, 0.12, 0.12, 1.14, ivory);
      if (i % 2 === 0)
        finger(i * 4, side * 2.7, 0.69, 0.76, 0.76, 4.14, 0x453f3b);
    }
  }
  for (const [u, v, w] of [
    // End the rails at the shoes of each projecting pile.
    [-42.25, -21.71, 3.5],
    [-35, -21.71, 9],
    [-25, -21.71, 9],
    [-18.75, -21.71, 1.5],
    [-11.75, -21.71, 2.5],
    [-5, -21.71, 9],
    [5, -21.71, 9],
    [11.25, -21.71, 1.5],
    [35, -3.76, 46],
    [6, 3.76, 103],
  ] as const) {
    for (const y of [3.37, 3.71, 4.08]) place(u, v, y, w, 0.069, 0.063, ivory);
    const bays = Math.ceil(w / 2.6);
    for (let k = 0; k <= bays; k++)
      place(u - w / 2 + (k * w) / bays, v, 3.52, 0.1, 0.1, 1.15, ivory);
  }
  // Return the handrails across the ends of the platform. Leave
  // the diagonal finger open between its two handrails at the toe.
  const toeRail = -9 - 2.73 * Math.cos(turn - a);
  const link = 2.73 * Math.sin(a - turn) - 1;
  place(-44 - link / 2, toeRail, 4.02, link, 0.1, 0.12, ivory);
  for (const [u, start, stop] of [
    [-44, -21.71, toeRail],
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
  for (let i = -4; i <= 5; i++) {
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
  place(-17, -10, 5.02, 30, 9, 4.07, 0x81939a, 5);
  place(-17, -10, 7.15, 32.16, 10, 0.36, ivory);
  place(-17, -10, 7.96, 32, 10.3, 1.41, 0x396075, 0, -0.97);
  // Match the glazing pitch of the terminal room. Projecting
  // columns, sill and transom frame the recessed queue on each end.
  for (const side of [-1, 1]) {
    for (let j = -2; j <= 2; j++) {
      place(-17 + j * 5.77, -10 + side * 4.56, 5.03, 0.17, 0.26, 4.08, ivory);
    }
    const x = -17 + side * 15.04;
    for (let j = -1; j <= 1; j++)
      place(x, -10 + j * 2.885, 5.03, 0.26, 0.16, 4.08, ivory);
    for (const y of [3.31, 5.97]) {
      place(-17, -10 + side * 4.56, y, 30.16, 0.21, 0.14, beam);
      place(x, -10, y, 0.23, 9.18, 0.14, beam);
    }
    place(-17, -10 + side * 4.56, 3.14, 30.2, 0.32, 0.29, ivory);
    place(x, -10, 3.14, 0.32, 9.21, 0.29, ivory);
    // Rubber rubbing strip and timber fender shoes.
    for (let i = 0; i < 6; i++) {
      const u = -40 + i * 10;
      place(u + side * 0.41, -22.54, 2.1, 0.18, 0.19, 3.87, 0x292b2b);
      for (const y of [1.48, 3.97])
        place(u + side * 0.41, -22.66, y, 0.12, 0.08, 0.12, 0x828077);
    }
  }
  for (let j = 0; j < 16; j++)
    place(-32 + j * 2, -10, 7.28, 0.095, 10.52, 0.13, beam);
  place(6, 0, 6.52, 104, 7.2, 0.31, ivory);
  place(6, 0, 7.24, 104, 7.31, 1.22, 0x416374, 0, -0.98);
  for (const u of [-17.4, -13.3]) {
    for (const v of [-15.1, -20.39]) place(u, v, 4.62, 0.17, 0.21, 3.36, beam);
    place(u, -20.69, 3.65, 0.65, 0.43, 1.38, 0xa94426);
  }
  place(-15.35, -17.69, 6.39, 4.65, 7.23, 0.33, 0x3f6173);
}
