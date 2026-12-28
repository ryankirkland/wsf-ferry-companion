import { portrait } from "./portrait";
import { commuterGear } from "./commuter";
import { surface, type shipyard } from "./shipyard";
type V = [number, number, number];
type Yard = ReturnType<typeof shipyard>;
export const navy = 0x182436;
const boot = 0x262526,
  tape = 0xdde5c4;

// Local axes follow each person's stance. Arms terminate on a rail or
// at a jacket pocket. Keep figures out of the two fixed camera positions.
export function figure(
  { rod, skin, quad, vertices, people }: Yard,
  base: V,
  angle: number,
  scale: number,
  coat: number,
  hair: number,
  skinTone: number,
  watch = false,
  radio = false,
  stance:
    "ready" | "rest" | "hip" | "commuter" | "phone" | "talk" | "walk" = "ready",
  patrol = false,
) {
  const commuter = stance === "commuter";
  if (!watch && stance === "ready") {
    const pose = Math.cos(base[0] * 3.71 + base[2]);
    if (pose < -0.18) stance = "rest";
    else if (pose > 0.65) stance = "hip";
  }
  const first = vertices.length;
  const close = base[1] > 9 || patrol;
  const build =
    watch || commuter ? 1 : 1 + 0.12 * Math.sin(base[0] * 3.7 + base[2]);
  const depth =
    watch || commuter ? 1 : 1 + 0.11 * Math.cos(base[2] * 2.7 + angle);
  const c = Math.cos(angle),
    s = Math.sin(angle);
  function at(x: number, y: number, z: number): V {
    // A reader bends from the waist and tips their head toward
    // the display. Keep the phone and both wrists in the same frame.
    if (stance === "phone") {
      const ahead = Math.max(0, y - 0.86);
      z += 0.22 * ahead;
      if (y > 1.49) {
        const dy = y - 1.49,
          dz = z - 0.205;
        y = 1.49 + 0.866 * dy - 0.5 * dz;
        z = 0.205 + 0.5 * dy + 0.866 * dz;
      }
    }
    return [
      base[0] + scale * (c * x * build - s * z * depth),
      base[1] + y * scale,
      base[2] + scale * (s * x * build + c * z * depth),
    ];
  }
  function body(
    sections: [number, number, number, number, number?][],
    paint: number,
  ) {
    const count = commuter ? 20 : watch || close ? 12 : 8;
    skin(
      sections.map(([y, w, d, z, x = 0]) =>
        Array.from({ length: count }, (_, j) => {
          const a = (-2 * j * Math.PI) / count;
          return at(x + w * Math.cos(a), y, z + d * Math.sin(a));
        }),
      ),
      paint,
      0,
    );
  }
  const limbs: [number, number, number][] = [];
  const shift = 0.026 * Math.sin(angle * 7);
  for (const k of [-1, 1]) {
    const legStart = vertices.length;
    const x = k * (stance === "hip" ? 0.172 : 0.124) + shift,
      z = k * (stance === "rest" ? -0.104 : 0.065);
    if (watch || close) {
      // A continuous trouser leg follows the knee and bunches at the boot.
      body(
        [
          [0, 0.001, 0.001, z + 0.051, x],
          [0, 0.067, 0.135, z + 0.051, x],
          [0.029, 0.072, 0.14, z + 0.051, x],
          [0.038, 0.066, 0.132, z + 0.05, x],
          [0.078, 0.069, 0.132, z + 0.047, x],
          [0.12, 0.071, 0.099, z + 0.013, x],
          [0.19, 0.067, 0.084, z, x],
        ],
        boot,
      );
      body(
        [
          [0.127, 0.078, 0.095, z, x],
          [0.16, 0.095, 0.109, z, x],
          [0.199, 0.082, 0.098, z, x],
          [0.24, 0.092, 0.102, z, x],
          [0.392, 0.088, 0.099, z + 0.014, k * 0.114],
          [0.473, 0.081, 0.093, z + 0.026, k * 0.102],
          [0.524, 0.086, 0.11, z + 0.036, k * 0.104],
          [0.579, 0.094, 0.107, z + 0.018, k * 0.106],
          [0.719, 0.112, 0.124, z * 0.57, k * 0.107],
          [0.907, 0.103, 0.135, 0, k * 0.094],
        ],
        navy,
      );
    } else {
      rod(
        at(x, 0.073, z - 0.04),
        at(x + 0.024 * k, 0.058, z + 0.16),
        scale * 0.072,
        boot,
      );
      rod(at(x, 0.1, z), at(k * 0.1, 0.5, z + 0.036), scale * 0.087, navy, 8);
      rod(
        at(k * 0.1, 0.5, z + 0.036),
        at(k * 0.094, 0.92, 0),
        scale * 0.106,
        navy,
        8,
      );
    }
    if (stance === "walk")
      limbs.push([legStart, vertices.length, k < 0 ? 3 : 4]);
    if (watch)
      for (let i = legStart + 9; i < vertices.length; i += 10)
        vertices[i] = k < 0 ? surface.leftLeg : surface.rightLeg;
    const hip = stance === "hip" && k === 1;
    const down =
      (stance === "rest" || stance === "walk") && (!radio || k === -1);
    const reading = stance === "phone";
    const gesture = stance === "talk" && k === 1;
    const elbow = reading
      ? at(k * 0.245, 1.142, 0.13)
      : gesture
        ? at(0.29, 1.18, 0.196)
        : hip
          ? at(0.392, 1.17, -0.014)
          : at(0.247 * k, 1.146, down ? -0.032 : 0.092);
    const sleeveStart = vertices.length;
    if ((watch || close) && !hip) {
      const ez = down ? -0.032 : 0.092;
      body(
        [
          [1.074, 0.018, 0.024, ez, k * 0.247],
          [1.101, 0.069, 0.072, ez, k * 0.247],
          [1.146, 0.084, 0.088, ez, k * 0.247],
          [1.215, 0.077, 0.082, ez * 0.7 + 0.014, k * 0.235],
          [1.338, 0.098, 0.097, 0.04, k * 0.205],
          [1.398, 0.092, 0.092, 0.048, k * 0.187],
          [1.444, 0.067, 0.071, 0.052, k * 0.174],
          [1.458, 0.021, 0.027, 0.057, k * 0.15],
        ],
        coat,
      );
    } else rod(at(k * 0.187, 1.398, 0.048), elbow, 0.083 * scale, coat, 8);
    const raised =
      k === 1 && (radio || (!watch && !down && !hip && angle < -0.8));
    // The near forearm reaches out along the rail, the other rests
    // directly ahead. Both palms stay on the straight outer span.
    const grip = k < 0 ? -0.373 : 0.164;
    const hand = reading
      ? at(k * 0.064, 1.29, 0.383)
      : gesture
        ? at(0.384, 1.32, 0.433)
        : commuter
          ? at(grip, 1.096, 0.351)
          : hip
            ? at(0.207, 1, 0.114)
            : down
              ? at(k * 0.26, 0.871, 0.064)
              : at(
                  k * 0.16,
                  raised ? 1.48 : watch ? 1.09 : 1.04,
                  raised ? 0.207 : watch ? 0.359 : 0.207,
                );
    const armStart = vertices.length;
    const speaking = watch && raised && radio;
    if (speaking)
      for (let i = sleeveStart + 9; i < armStart; i += 10)
        vertices[i] = surface.sleeve;
    if ((watch || close) && down)
      body(
        [
          [0.86, 0.054, 0.056, 0.072, k * 0.26],
          [0.895, 0.056, 0.057, 0.057, k * 0.26],
          [0.908, 0.068, 0.073, 0.05, k * 0.261],
          [1.024, 0.075, 0.078, 0.01, k * 0.259],
          [1.087, 0.07, 0.071, -0.012, k * 0.253],
          [1.153, 0.065, 0.073, -0.032, k * 0.247],
        ],
        coat,
      );
    else if (commuter) {
      const cuff = at(grip * 0.77 + k * 0.247 * 0.23, 1.112, 0.292);
      const forearm = at(0.5 * (k * 0.247 + grip), 1.126, 0.218);
      rod(elbow, forearm, 0.072, coat, 16);
      rod(cuff, hand, 0.048, 0x432531, 16);
      rod(forearm, cuff, 0.062, coat, 14);
    } else rod(elbow, hand, 0.067 * scale, coat, 8);
    const wristStart = vertices.length;
    if (speaking) {
      // VHF case, battery, speaker grille, channel knob and flexible aerial.
      rod(
        at(0.147, 1.441, 0.224),
        at(0.147, 1.61, 0.224),
        0.046 * scale,
        boot,
        8,
      );
      rod(
        at(0.147, 1.448, 0.224),
        at(0.147, 1.466, 0.224),
        0.048 * scale,
        0x34393b,
        8,
      );
      rod(
        at(0.145, 1.56, 0.263),
        at(0.145, 1.59, 0.263),
        0.014 * scale,
        0x454748,
        6,
      );
      rod(
        at(0.132, 1.607, 0.232),
        at(0.132, 1.628, 0.232),
        0.013 * scale,
        boot,
      );
      rod(at(0.17, 1.607, 0.223), at(0.176, 1.775, 0.226), 0.006 * scale, boot);
      rod(
        at(0.176, 1.757, 0.226),
        at(0.176, 1.777, 0.226),
        0.008 * scale,
        0xd8a429,
      );
      for (let j = 0; j < 4; j++)
        rod(
          at(0.181, 1.482 + j * 0.017, 0.239),
          at(0.149, 1.482 + j * 0.017, 0.269),
          0.011 * scale,
          skinTone,
        );
      rod(
        at(0.134, 1.483, 0.206),
        at(0.115, 1.528, 0.233),
        0.014 * scale,
        skinTone,
      );
    }
    if (down && watch) {
      // A relaxed palm, folded thumb and fingertips below the cuff.
      rod(hand, at(k * 0.253, 0.806, 0.089), 0.042 * scale, skinTone, 8);
      for (let j = 0; j < 4; j++)
        rod(
          at(k * 0.254, 0.812, 0.065 + 0.016 * j),
          at(k * 0.232, 0.768 + 0.006 * Math.abs(j - 1), 0.084 + 0.014 * j),
          0.01 * scale,
          skinTone,
        );
      rod(
        at(k * 0.25, 0.845, 0.099),
        at(k * 0.232, 0.81, 0.134),
        0.015 * scale,
        skinTone,
      );
    } else if (reading) {
      rod(hand, at(k * 0.041, 1.306, 0.412), 0.041 * scale, skinTone);
      if (k === 1) {
        rod(
          at(0, 1.268, 0.422),
          at(0, 1.416, 0.462),
          0.043 * scale,
          0x1b252d,
          4,
        );
      }
    } else if (gesture) {
      rod(hand, at(0.419, 1.353, 0.516), 0.042 * scale, skinTone);
    } else if (commuter) {
      // The upper rail is 46 mm in radius. Fingers curl over its far edge.
      rod(hand, at(grip, 1.101, 0.416), 0.03, skinTone, 12);
      for (let i = -1.5; i <= 1.5; i++) {
        const x = grip + i * 0.016;
        rod(at(x, 1.102, 0.405), at(x, 1.066, 0.439), 0.009, skinTone);
        rod(at(x, 1.066, 0.439), at(x, 1.035, 0.445), 0.009, skinTone);
      }
    } else
      rod(
        hand,
        hip
          ? at(0.181, 0.954, 0.146)
          : down
            ? at(k * 0.25, 0.794, 0.093)
            : at(
                k * 0.144,
                raised ? 1.55 : watch ? 1.085 : 1.041,
                raised ? 0.24 : watch ? 0.414 : 0.24,
              ),
        scale * 0.048,
        skinTone,
      );
    if (gesture) limbs.push([sleeveStart, vertices.length, 2]);
    if (!patrol && !commuter && down)
      limbs.push([sleeveStart, vertices.length, k]);
    if (down && watch && radio && !speaking) {
      for (let i = sleeveStart + 9; i < vertices.length; i += 10)
        vertices[i] = surface.freeArm;
    }
    if (speaking) {
      for (let i = armStart + 9; i < vertices.length; i += 10)
        vertices[i] = i < wristStart ? surface.handset : surface.radio;
    }
  }
  if (commuter) {
    commuterGear(body, at, rod, coat, hair, skinTone);
    for (let i = first + 9; i < vertices.length; i += 10)
      vertices[i] = surface.commuter;
    return;
  }
  body(
    [
      [0.816, 0.159, 0.119, 0],
      [0.87, 0.213, 0.15, 0],
      [1.12, 0.187, 0.14, 0.015],
      [1.38, 0.236, 0.153, 0.05],
      [1.46, 0.18, 0.118, 0.06],
      [1.49, 0.084, 0.1, 0.066],
    ],
    coat,
  );
  rod(at(0, 1.454, 0.066), at(0, 1.568, 0.09), scale * 0.074, skinTone, 9);
  body(
    [
      [1.526, 0.055, 0.074, 0.121],
      [1.58, 0.094, 0.107, 0.104],
      [1.661, 0.102, 0.12, 0.1],
      [1.71, 0.088, 0.09, 0.087],
      [1.746, 0.01, 0.01, 0.083],
    ],
    skinTone,
  );
  body(
    [
      [1.618, 0.099, 0.076, 0.044],
      [1.679, 0.11, 0.129, 0.086],
      [1.737, 0.089, 0.103, 0.084],
      [1.766, 0.003, 0.002, 0.085],
    ],
    hair,
  );
  // Ears, nose and a tapered hairline break up the round silhouette.
  for (const side of [-1, 1])
    rod(
      at(side * 0.092, 1.592, 0.091),
      at(side * 0.098, 1.643, 0.092),
      0.017 * scale,
      skinTone,
      6,
    );
  rod(at(0, 1.659, 0.204), at(0, 1.609, 0.228), 0.018 * scale, skinTone, 6);
  if (!watch) {
    if (close) portrait(at, rod, quad, scale, skinTone, hair);
    const style = Math.sin(angle * 9 + scale * 53);
    if (style < -0.36) {
      body(
        [
          [1.64, 0.109, 0.126, 0.087],
          [1.68, 0.115, 0.134, 0.086],
          [1.75, 0.101, 0.108, 0.07],
          [1.795, 0.011, 0.021, 0.046],
        ],
        style < -0.8 ? 0x465653 : 0x603f36,
      );
    }
    if (style > 0.27)
      body(
        [
          [1.416, 0.087, 0.059, -0.008],
          [1.586, 0.114, 0.089, 0.014],
          [1.685, 0.104, 0.095, 0.044],
        ],
        hair,
      );
    // A raised jacket collar bridges the neck and shoulders.
    body(
      [
        [1.419, 0.157, 0.124, 0.052],
        [1.506, 0.121, 0.111, 0.053],
        [1.516, 0.099, 0.095, 0.057],
      ],
      coat,
    );
  }
  if (watch) {
    // Tape and orange fabric share edges. Offset tubes detach when
    // the watchkeeper twists, especially below the waist stripes.
    const vest = [
      [0.844, 0.231, 0.188, 0],
      [0.89, 0.25, 0.204, 0],
      [0.99, 0.247, 0.193, 0.014],
      [1.035, 0.244, 0.192, 0.018],
      [1.096, 0.231, 0.184, 0.026],
      [1.142, 0.233, 0.19, 0.031],
      [1.24, 0.242, 0.193, 0.044],
      [1.396, 0.255, 0.186, 0.054],
      [1.443, 0.197, 0.165, 0.056],
      [1.458, 0.146, 0.133, 0.058],
    ] as const;
    const panel = (i: number, j: number) => {
      const [y, w, d, z] = vest[i]!,
        a = (-j * Math.PI) / 12;
      const gather =
        0.008 * Math.sin(5 * a + 7 * y) + 0.004 * Math.cos(9 * a - 3 * y);
      return at(
        (w + gather) * Math.cos(a),
        y + 0.011 * Math.sin(3 * a + y),
        z + (d + gather) * Math.sin(a),
      );
    };
    for (let i = 1; i < vest.length; i++) {
      for (let j = 0; j < 24; j++) {
        const stripe =
          i === 3 || i === 5 || (i > 5 && [3, 8, 15, 20].includes(j));
        const color = stripe ? tape : i === 1 ? 0x563722 : 0xe88820;
        quad(
          panel(i - 1, j),
          panel(i - 1, j + 1),
          panel(i, j + 1),
          panel(i, j),
          color,
        );
      }
    }
    body(
      [
        [1.435, 0.156, 0.142, 0.046],
        [1.49, 0.116, 0.122, 0.049],
        [1.523, 0.109, 0.112, 0.052],
      ],
      navy,
    );
    body(
      [
        [1.551, 0.074, 0.062, 0.035],
        [1.6, 0.097, 0.074, 0.047],
        [1.669, 0.105, 0.095, 0.06],
      ],
      0x423630,
    );
    // Cap crown, ear protectors and belt-mounted VHF pouch.
    body(
      [
        [1.679, 0.114, 0.129, 0.086],
        [1.75, 0.103, 0.112, 0.086],
        [1.774, 0.064, 0.075, 0.086],
        [1.785, 0.002, 0.002, 0.086],
      ],
      navy,
    );
    for (const k of [-1, 1]) {
      rod(
        at(k * 0.104, 1.611, 0.079),
        at(k * 0.108, 1.673, 0.074),
        0.034 * scale,
        boot,
      );
    }
    rod(at(-0.217, 0.88, 0.028), at(-0.218, 1.023, 0.029), 0.061 * scale, boot);
    rod(at(-0.247, 1, 0.028), at(-0.256, 1.164, 0.025), 0.009 * scale, boot);
    if (patrol) portrait(at, rod, quad, scale, skinTone, 0x372a24, navy);
    else rod(at(0, 1.682, 0.103), at(0, 1.701, 0.24), 0.048 * scale, navy);
    for (let i = first + 9; i < vertices.length; i += 10)
      if (vertices[i] === surface.steel || vertices[i] === surface.enamel)
        vertices[i] = surface.watch;
  }
  // The apron watchkeepers use their own foot and radio rig.
  if (!patrol) {
    const tag = surface.person + people.length / 4;
    people.push(...base, scale);

    // The integer part indexes the body. Only hanging arms are free to
    // swing, so a hand holding the radio stays against the cheek.
    const yaw = angle / (Math.PI * 2);
    const heading = Math.round((yaw - Math.floor(yaw)) * 256) % 256;
    // 256 headings per group. Left arm, body, right arm, gesture,
    // left leg, right leg. Keep the fraction strictly below one.
    const bodyTag = tag + (257 + heading) / 2048;
    for (let i = first + 9; i < vertices.length; i += 10) vertices[i] = bodyTag;
    for (const [start, end, side] of limbs) {
      const pose = 1 + 256 * (side + 1) + heading;
      for (let i = start + 9; i < end; i += 10) vertices[i] = tag + pose / 2048;
    }
  }
}
