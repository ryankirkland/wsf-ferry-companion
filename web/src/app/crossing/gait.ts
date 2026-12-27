// Deck-relative joints in metres. Each watch has one pelvis record
// followed by the left ankle, left knee, right ankle and right knee.
// The last component carries pelvis yaw, boot pitch and boot yaw.
export const jointFloats = 40;
export const shin = 0.397;
export const thigh = 0.426;

function smooth(x: number) {
  const u = Math.min(1, Math.max(0, x));
  return u * u * (3 - 2 * u);
}

// Solve once per frame. All three render passes and the apron contact
// shadow use the same joint positions. No frame history is needed on seek.
export function solveGait(pose: Float32Array, out: Float32Array) {
  for (let end = 0; end < 2; end++) {
    const stern = end === 0;
    const i = 8 * end,
      base = 20 * end;
    const size = stern ? 0.986 : 1.021;
    const heading = stern ? 3.83159 : 0.69;
    const yaw = (pose[i + 2]! + pose[i + 6]!) * 0.5;
    const across = Math.cos(heading + yaw),
      along = Math.sin(heading + yaw);
    const stride =
      (pose[i + 4]! - pose[i]!) * along +
      (pose[i + 1]! - pose[i + 5]!) * across;
    // A trailing hip comes forward with its leg. Load the opposite
    // foot at mid-swing, rising slightly as the support leg straightens.
    const pelvisYaw = yaw - 0.21 * stride;
    // Carry the pelvis over the support foot independently of toe
    // clearance. Lowest height follows heel strike as weight arrives.
    const active = stern ? pose[24]! : 0;
    const shift =
      (1 - active) * 0.88 * (pose[i + 3]! - pose[i + 7]!) +
      active * 0.034 * pose[25]!;
    const x =
      (stern
        ? pose[16]! + active * 0.026 * along
        : (pose[8]! + pose[12]!) * 0.5) +
      shift * across;
    const z = (pose[i + 1]! + pose[i + 5]!) * 0.5 + shift * along;
    let height = stern
      ? 0.909 * size - active * 0.027 * pose[26]!
      : 0.907 * size - 0.132 * stride * stride;
    const reach = (shin + thigh - (stern ? 0.002 : 0.004)) * size;
    for (let foot = 0; foot < 2; foot++) {
      const k = 2 * foot - 1,
        j = i + 4 * foot,
        a = base + 4 + 8 * foot;
      const turn = pose[j + 2]!;
      const c = Math.cos(heading + turn),
        s = Math.sin(heading + turn);
      // Pivot around the middle of the sole. Leave space for the
      // other boot to turn before narrowing to the walking stance.
      const aligned = smooth(
        (Math.max(turn / 0.881, (-turn - 0.69) / 1.571) - 0.63) / 0.36,
      );
      const width = stern
        ? k * (0.17 - 0.088 * aligned)
        : k * 0.124 + 0.026 * Math.sin(heading * 7);
      const stagger = stern ? -0.051 + 0.021 * aligned : k * 0.065;
      const pitch = stern ? pose[18 + foot]! : 0;
      // Roll about the toe on push-off, then about the heel on landing.
      const edge = pitch < 0 ? 0.186 : -0.084;
      const roll = edge * (1 - Math.cos(pitch)) - 0.091 * Math.sin(pitch);
      const ankle =
        0.091 * Math.cos(pitch) - edge * Math.sin(pitch) + pose[j + 3]! / size;
      out[a] = pose[j]! + size * (c * width - s * (stagger + roll));
      out[a + 1] = ankle * size;
      out[a + 2] = pose[j + 1]! + size * (s * width + c * (stagger + roll));
      out[a + 3] = pitch;
      // Store hip temporarily in the knee slot while finding a
      // common pelvis height reachable from both ankles.
      out[a + 4] = x + k * 0.094 * size * Math.cos(heading + pelvisYaw);
      out[a + 6] = z + k * 0.094 * size * Math.sin(heading + pelvisYaw);
      out[a + 7] = turn;
      const dx = out[a + 4]! - out[a]!,
        dz = out[a + 6]! - out[a + 2]!;
      height = Math.min(
        height,
        out[a + 1]! + Math.sqrt(Math.max(0, reach * reach - dx * dx - dz * dz)),
      );
    }
    out[base] = x;
    out[base + 1] = height;
    out[base + 2] = z;
    out[base + 3] = pelvisYaw;
    for (let a = base + 4; a < base + 20; a += 8) {
      const dx = out[a + 4]! - out[a]!,
        dy = height - out[a + 1]!,
        dz = out[a + 6]! - out[a + 2]!;
      const d = Math.hypot(dx, dy, dz);
      const u =
        (d * d + (shin * shin - thigh * thigh) * size * size) / (2 * d * d);
      // The knee lies on the intersection of the two bone spheres.
      // Project forward into the plane perpendicular to ankle-to-hip.
      const direction = heading + 0.55 * pelvisYaw + 0.45 * out[a + 7]!;
      const fx = -Math.sin(direction),
        fz = Math.cos(direction);
      const dot = (fx * dx + fz * dz) / (d * d);
      const px = fx - dot * dx,
        py = -dot * dy,
        pz = fz - dot * dz;
      const bend =
        Math.sqrt(Math.max(0, (shin * size) ** 2 - (u * d) ** 2)) /
        Math.hypot(px, py, pz);
      out[a + 4] = out[a]! + u * dx + bend * px;
      out[a + 5] = out[a + 1]! + u * dy + bend * py;
      out[a + 6] = out[a + 2]! + u * dz + bend * pz;
    }
  }
}
