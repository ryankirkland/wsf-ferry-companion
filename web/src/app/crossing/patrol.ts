// Short patrol on the clear strip between the last car and the chain
// gate. Both feet face outboard during the pause at the other end.
// Offsets are metres, yaw radians, and lift metres above the deck.
const towardCentre = -Math.PI / 2 - 0.69;
const towardSide = Math.PI / 2 - 0.69;
const distance = 3.44;
// Six vec4 uniforms followed by CPU-only pelvis weights.
export const patrolFloats = 24;
export const apronFloats = patrolFloats + 3;
const steps = 6;
const cadence = 0.6;
const pivot = 0.34;
const turnStart = 4 * pivot + (steps + 1) * cadence;

function ease(t: number) {
  const x = Math.min(1, Math.max(0, t));
  return x * x * (3 - 2 * x);
}

// Short acceleration and braking intervals around a steady swing.
// Leave the heel and toe anchored during the two-foot support window.
function footTravel(t: number) {
  const ramp = 0.24;
  if (t < ramp) return (t * t) / (2 * ramp * (1 - ramp));
  if (t > 1 - ramp) return 1 - (1 - t) ** 2 / (2 * ramp * (1 - ramp));
  return (t - ramp / 2) / (1 - ramp);
}

export function patrolPose(time: number, output = new Float32Array(8)) {
  const cycle = (time + 43) % 54;
  const returning = cycle >= 25;
  const elapsed = cycle - (returning ? 25 : 2);
  // Ease into the crossing and shorten the middle beats. A shared
  // clock keeps ankle roll and hip travel in phase at both ends.
  const beatTime = Math.max(
    0,
    Math.min(steps + 1, (elapsed - 4 * pivot) / cadence),
  );
  const phaseAngle = (Math.PI * beatTime) / (steps + 1);
  const walk =
    beatTime - 0.106 * Math.sin(2 * phaseAngle) - 0.035 * Math.sin(phaseAngle);
  const start = returning ? -0.69 : 0;
  const facing = returning ? towardSide : towardCentre;
  const end = returning ? 0 : -0.69;
  for (let i = 0; i < 2; i++) {
    const foot = returning ? 1 - i : i;
    let roll = 0;
    let yaw = start,
      travel = 0,
      lift = 0;
    if (elapsed < 4 * pivot) {
      const t = elapsed / pivot;
      const phase = ease(t - foot) + ease(t - 2 - foot);
      yaw += 0.5 * phase * (facing - start);
      lift = 0.037 * Math.sin(Math.PI * phase) ** 2;
    } else if (elapsed < turnStart) {
      yaw = facing;
      const t = walk - foot;
      // Every other beat is a planted foot. The first and last
      // landings cover half the distance of a full walking stride.
      for (let beat = 0; beat + foot <= steps; beat += 2) {
        const first = beat + foot === 0;
        const last = beat + foot === steps;
        const u = t - beat;
        const swing = Math.max(0, Math.min(1, (u - 0.16) / 0.8));
        const phase = first
          ? ease(swing * (0.68 + 0.32 * swing))
          : footTravel(swing);
        const advance =
          Math.min(steps, beat + 1 + foot) - Math.max(0, beat - 1 + foot);
        travel += (advance * phase) / steps;
        // Clear the deck early, skim lower through mid-swing and
        // decelerate into heel contact. There is no trailing push
        // on the first half-step from a standing position.
        lift +=
          (first ? 0.022 : 0.039) *
            ease(swing / 0.24) *
            (1 - ease((swing - 0.25) / 0.34)) +
          0.019 *
            ease((swing - 0.23) / 0.34) *
            (1 - ease((swing - 0.77) / 0.23));
        // Roll through double support. The rear heel rises before
        // its toe leaves the deck, the front heel lands toes-up.
        const toe = first ? 0.21 * ease(u / 0.31) : ease((u + 0.19) / 0.5);
        const heel = last
          ? 0.24 * ease((1 - u) / 0.16)
          : ease((1.18 - u) / 0.24);
        roll +=
          0.27 * ease((u - 0.676) / 0.21) * heel -
          0.64 * toe * ease((0.676 - u) / 0.368);
      }
    } else {
      travel = 1;
      const u = (elapsed - turnStart) / pivot + foot - 1;
      const phase = returning ? ease(u) : 0.5 * (ease(u) + ease(u - 2));
      yaw = facing + phase * (end - facing);
      lift = 0.044 * Math.sin(Math.PI * phase * (returning ? 1 : 2)) ** 2;
    }
    output[4 * i] = -distance * (returning ? 1 - travel : travel);
    output[4 * i + 1] = 0;
    output[4 * i + 2] = yaw;
    output[4 * i + 3] = lift;
    if (output.length >= 20) output[18 + i] = roll;
  }
  if (output.length >= 20) {
    // Maintain forward momentum through double support. Averaging
    // the feet would stop the hips at every heel strike.
    const u = walk;
    const progress =
      u < 1
        ? 0.5 * u * u
        : u > steps
          ? steps - 0.5 * (steps + 1 - u) ** 2
          : u - 0.5;
    output[16] =
      -distance * (returning ? 1 - progress / steps : progress / steps);
    output[17] =
      start +
      (facing - start) * ease((elapsed + 0.14) / (4 * pivot)) +
      (end - facing) *
        ease(
          (elapsed - turnStart + 0.2) / ((returning ? 2 : 4) * pivot + 0.14),
        );
  }
  if (output.length >= patrolFloats) {
    // The arm continues through double support, even while the sole
    // positions hold still. The elbow trails the upper arm and the
    // wrist rolls last. Rest angles come from the mesh in figure.ts.
    const effort = ease(walk / 0.96) * ease((steps + 1 - walk) / 1.14);
    const phase = Math.PI * (walk + (returning ? 1 : 0));
    output[20] = effort * (0.16 + 0.26 * Math.cos(phase));
    output[21] = effort * (-0.18 + 0.23 * Math.cos(phase - 0.29));
    output[22] = effort * 0.115 * Math.cos(phase - 0.53);
    // Acquire the next sightline early. Interpolating boot yaw here
    // would reintroduce a small head jerk on each planted pivot.
    const gaze =
      start +
      (facing - start) * ease((elapsed + 0.28) / (4 * pivot - 0.11)) +
      (end - facing) *
        ease(
          (elapsed - turnStart + 0.31) / ((returning ? 2 : 4) * pivot + 0.03),
        );
    output[23] = gaze - output[17]!;
  }
  if (output.length >= apronFloats) {
    const active = ease(walk / 0.98) * ease((steps + 1 - walk) / 0.98);
    output[24] = active;
    output[25] = Math.sin(Math.PI * (walk + (returning ? 1 : 0) + 0.015));
    output[26] = Math.cos(Math.PI * (walk - 0.064)) ** 2;
  }
  return output;
}

// Bound the step by the animation clock even at 6x sailing speed.
// A newly opened view starts in the appropriate stance.
export function bowStep(
  speed: number,
  previous: number | undefined,
  dt: number,
) {
  const target = Math.max(0, Math.min(1, (speed - 2.31) * 11));
  if (previous === undefined || dt < 0) return target;
  return previous + Math.min(dt, Math.max(-dt, target - previous));
}

// One motion source per end. The bow watch shifts inboard with
// acceleration and the stern watch follows the independent patrol.
export function apronPose(
  time: number,
  stepTime: number,
  output = new Float32Array(apronFloats),
) {
  patrolPose(time, output);
  for (let i = 0; i < 2; i++) {
    const f = ease((stepTime - 0.51 * (1 - i)) / 0.48);
    output[8 + i * 4] = 0.49 * f;
    output[9 + i * 4] = -0.29 * f;
    output[10 + i * 4] = 0;
    output[11 + i * 4] = 0.061 * Math.sin(Math.PI * f);
  }
  return output;
}
