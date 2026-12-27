// Short patrol on the clear strip between the last car and the chain
// gate. Both feet face outboard during the pause at the other end.
// Offsets are metres, yaw radians, and lift metres above the deck.
const towardCentre = -Math.PI / 2 - 0.69;
const towardSide = Math.PI / 2 - 0.69;
const distance = 3.44;
const steps = 8;
const cadence = 0.465;
const pivot = 0.34;
const duration = 4 * pivot + (steps + 1) * cadence + 2 * pivot;

function ease(t: number) {
  const x = Math.min(1, Math.max(0, t));
  return x * x * (3 - 2 * x);
}

export function patrolPose(time: number, output = new Float32Array(8)) {
  const cycle = (time + 43) % 54;
  const returning = cycle >= 25;
  const elapsed = cycle - (returning ? 25 : 2);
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
    } else if (elapsed < duration - 2 * pivot) {
      yaw = facing;
      const t = (elapsed - 4 * pivot) / cadence - foot;
      // Every other beat is a planted foot. The first and last
      // landings cover half the distance of a full walking stride.
      for (let beat = 0; beat <= steps; beat += 2) {
        const swing = Math.max(0, Math.min(1, t - beat));
        const phase = ease(swing);
        const advance =
          Math.min(steps, beat + 1 + foot) - Math.max(0, beat - 1 + foot);
        travel += (advance * phase) / steps;
        lift += 0.052 * Math.sin(Math.PI * swing);
        roll -= 0.29 * Math.sin(2 * Math.PI * swing);
      }
    } else {
      travel = 1;
      const phase = ease((elapsed - duration) / pivot + 2 - foot);
      yaw = facing + phase * (end - facing);
      lift = 0.044 * Math.sin(Math.PI * phase);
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
    const u = Math.max(0, Math.min(steps + 1, (elapsed - 4 * pivot) / cadence));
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
        ease((elapsed - duration + 2 * pivot + 0.22) / (2 * pivot));
  }
  return output;
}

// One motion source per end. The bow watch shifts inboard with
// acceleration and the stern watch follows the independent patrol.
export function apronPose(
  time: number,
  speed: number,
  output = new Float32Array(20),
) {
  patrolPose(time, output);
  const stepTime = (speed - 2.31) * 11;
  for (let i = 0; i < 2; i++) {
    const f = ease((stepTime - 0.51 * i) / 0.48);
    output[8 + i * 4] = 0.49 * f;
    output[9 + i * 4] = -0.29 * f;
    output[10 + i * 4] = 0;
    output[11 + i * 4] = 0.096 * Math.sin(Math.PI * f);
  }
  return output;
}
