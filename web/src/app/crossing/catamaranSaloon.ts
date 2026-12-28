import { rails } from "./catamaranGear";
import { type shipyard, surface } from "./shipyard";

type Point = [number, number, number];
type Yard = ReturnType<typeof shipyard>;
const white = 0xedece7,
  frame = 0xbec6c7,
  rubber = 0x263039,
  glass = 0x1f3646;

// Both of the double-deck boats carry a low wheelhouse over a swept
// forebody. Finest has an enclosed shoulder. Solano has a swept cheek
// with a triangular light alongside the sloping passenger windscreen.
export function saloon(
  yard: Yard,
  finest: boolean,
  L: number,
  B: number,
  D: number,
  aft: number,
  w: number,
  top: number,
  base: number,
  bridge: number,
  lip: number,
) {
  const { quad, plate, loft } = yard;
  const upper = (finest ? -0.72 : -0.55) * L;
  const inset = w - 0.49;
  const feet = (finest ? 0.706 : 0.734) * L;
  const head = (finest ? 0.675 : 0.641) * L;
  const header = D + 2.34;
  const bulkhead = (v: number) => feet + (head - feet) * v;
  const sill = top + 0.14;
  const cheek = finest ? 0.477 : 0.509;
  const fall = (cheek * L - lip) / (head - lip);
  const cheekTop = finest
    ? D + 3.369
    : base + 0.037 + (header + 0.09 - base - 0.037) * fall;
  // A single shell from transom to companionway, with a constant deck
  // edge until the bridge wings and a continuous fall from there.
  loft(
    [
      [aft, w, D, sill],
      [bridge, w, D, sill],
      [lip, w, D, top + 0.15],
      [head, w, D, header],
    ],
    white,
    0,
    0,
    surface.enamel,
  );
  const edge = (s: number, h: number): Point => [
    s * w,
    D + 2.34 * h,
    bulkhead(h),
  ];
  for (const side of [-1, 1]) {
    const q = edge(side, 1),
      r = edge(side, 0);
    const foot: Point = [r[0], D, head];
    if (side > 0) quad(foot, q, r, r, white, surface.enamel);
    else quad(foot, r, q, q, white, surface.enamel);
  }
  if (finest) quad(edge(-1, 0), edge(1, 0), edge(1, 1), edge(-1, 1), white);
  else {
    // Leave the centre of the raked face open down to the deck.
    const jamb = 0.76 / w;
    for (const [a, b] of [
      [-1, -jamb],
      [jamb, 1],
    ] as const)
      quad(edge(a, 0), edge(b, 0), edge(b, 1), edge(a, 1), white);
    quad(
      edge(-jamb, 0.94),
      edge(jamb, 0.94),
      edge(jamb, 1),
      edge(-jamb, 1),
      white,
    );
  }

  // The upper saloon narrows at the bridge. Each cheek returns to the
  // lower deck before the raked windows, concealing the bridge skirt.
  const shell: Parameters<typeof loft>[0] = [
    [upper, inset, top + 0.07, top + 2.23],
    [bridge - 0.42, inset, top + 0.07, top + 2.23],
    [bridge + 0.25, inset, top + 0.07, top + 2.21],
    [lip - 1.08, w - 0.09, top + 0.094, base + 0.125],
    [lip, finest ? w - 0.065 : w + 0.081, top + 0.096, base + 0.037],
  ];
  // Solano's upper shell and bulwark share an outer edge. Keep
  // both faces flush until the bulwark covers the narrowing shell.
  if (!finest)
    shell.push([cheek * L, w + 0.081, top + 0.096, cheekTop]);
  shell.push([head, w - 0.018, header - 0.042, header + 0.09]);
  loft(shell, white);
  const roofEnd = bridge + 0.15;
  plate(
    0,
    top + 2.284,
    (upper + roofEnd) / 2,
    2 * inset + 0.31,
    0.146,
    roofEnd - upper + 0.28,
    white,
  );
  plate(
    0,
    sill - 0.06,
    (aft + bridge) / 2,
    2 * w + 0.23,
    0.127,
    bridge - aft + 0.21,
    white,
  );

  windowsAndRails(
    yard,
    finest,
    L,
    B,
    D,
    aft,
    w,
    top,
    bridge,
    upper,
    sill,
    inset,
    cheek,
    cheekTop,
  );
  foredeck(yard, finest, L, B, D, w, base, lip, header, head, feet, bulkhead);
  equipment(yard, finest, L, B, D, top, upper, bridge);
}

function windowsAndRails(
  yard: Yard,
  finest: boolean,
  L: number,
  B: number,
  D: number,
  aft: number,
  w: number,
  top: number,
  bridge: number,
  upper: number,
  sill: number,
  inset: number,
  start: number,
  cheekTop: number,
) {
  const { plate, quad, rod } = yard;
  // Gaskets bevel back from the reveal. The front and rear corners
  // can have different slopes without rotating the whole pane.
  function window(
    side: number,
    x: number,
    y: number,
    z: number,
    width: number,
    height: number,
    front: number,
    rear: number,
  ) {
    const corners: Point[] = [
      [side * (x + 0.023), y, z],
      [side * (x + 0.023), y, z + width],
      [side * (x + 0.023), y + height, z + width - front],
      [side * (x + 0.023), y + height, z - rear],
    ];
    const rim = corners.map(([x, y, z], j): Point => [
      x + side * 0.031,
      y + (j < 2 ? -0.036 : 0.036),
      z + (j === 0 || j === 3 ? -0.042 : 0.042),
    ]);
    if (side > 0) {
      corners.reverse();
      rim.reverse();
    }
    quad(
      corners[0]!,
      corners[1]!,
      corners[2]!,
      corners[3]!,
      glass,
      surface.tinted,
    );
    for (let j = 0; j < 4; j++) {
      const k = (j + 1) % 4;
      quad(
        rim[j]!,
        rim[k]!,
        corners[k]!,
        corners[j]!,
        j % 2 === 0 ? frame : rubber,
      );
    }
  }
  for (const s of [-1, 1]) {
    function row(
      x: number,
      y: number,
      z: number,
      end: number,
      height: number,
      count: number,
      rake: number,
    ) {
      const bay = (end - z) / count;
      for (let i = 0; i < count; i++) {
        window(
          s,
          x,
          y,
          z + i * bay,
          bay - 0.166,
          height,
          rake,
          i === 0 ? 0 : rake,
        );
      }
    }
    if (finest) {
      row(w, D + 0.774, aft + 0.48, 0.478 * L, 1.076, 18, 0.019);
      // Two more bays sit on the proud face of the forward bulwark.
      row(w + 0.081, D + 0.774, 0.478 * L, 0.626 * L, 1.076, 2, 0.019);
      row(inset, top + 0.54, upper + 1.72, bridge - 0.38, 1.19, 10, 0.042);
      window(s, inset, top + 0.6, upper + 0.37, 0.815, 1.05, 0.01, -0.21);
    } else {
      aftRack(yard, s, w, sill, upper);
      // Recessed side boarding door and jambs split Solano's lower band.
      const door = -0.094 * L;
      row(w, D + 0.83, aft + 0.65, door - 1.04, 1.03, 10, 0.063);
      row(w, D + 0.83, door + 1.14, 0.51 * L, 1.03, 10, 0.155);
      row(inset, top + 0.35, upper + 0.46, bridge - 0.48, 1.43, 11, 0.218);
      plate(s * (w + 0.025), D + 1.145, door, 0.11, 2.29, 2.03, rubber);
      plate(s * (w + 0.078), D + 1.084, door, 0.068, 2.165, 1.79, 0xb2baba);
      window(s, w + 0.114, D + 1.23, door - 0.7, 1.4, 0.77, 0, 0);
      plate(s * (w + 0.163), D + 0.91, door + 0.56, 0.066, 0.064, 0.27, rubber);
      plate(s * (w + 0.129), D + 0.061, door, 0.239, 0.072, 1.85, frame);
    }
    // Shadow reveals, drains and pipe rail on the aft gallery.
    rod(
      [s * (w + 0.112), sill - 0.12, aft],
      [s * (w + 0.112), sill - 0.12, bridge],
      0.038,
      frame,
    );
    rod(
      [s * (inset + 0.12), top + 2.22, upper],
      [s * (inset + 0.12), top + 2.22, bridge],
      0.041,
      frame,
    );
    rails(
      yard,
      [s * (w - 0.078), sill, aft],
      [s * (w - 0.078), sill, finest ? bridge : upper],
    );
    for (const [x, y, z, h] of [
      [w, D, aft, 2.73],
      [inset, sill, upper, 2.1],
    ] as const)
      rod(
        [s * (x + 0.061), y, z + 0.102],
        [s * (x + 0.061), y + h, z + 0.102],
        0.045,
        frame,
      );

    // Sweep the solid bulwark into the narrower foredeck.
    const finish = finest ? 0.89 : 0.881;
    const shoulder = cheekTop - D;
    const drop = shoulder - (finest ? 0.759 : 0.32);
    const point = (u: number, upper: boolean): Point => {
      const t = start + (finish - start) * u;
      const height = shoulder - drop * (u * 0.79 + u * u * 0.21);
      const taper = finest
        ? B * Math.max(0, t - 0.704) * 0.549
        : B * Math.max(0, t - 0.734) * 0.661;
      return [
        s * (w + 0.081 - taper),
        D + (upper ? height : finest ? 0.034 : 0.038),
        t * L,
      ];
    };
    for (let i = 0; i < 9; i++) {
      const a = i / 9,
        b = (i + 1) / 9;
      const start = point(a, true),
        end = point(b, true);
      const kind = finest ? surface.steel : surface.enamel;
      if (s > 0)
        quad(start, end, point(b, false), point(a, false), white, kind);
      else quad(end, start, point(a, false), point(b, false), white, kind);
      rod(start, end, 0.044, white);
      if (finest) {
        if (i < 3) continue;
        // Follow each facet through the turn of the bow. The two strokes
        // fan out below the final window and meet the rubbing rail.
        const stripe = (p: Point, u: number, offset: number): Point => [
          p[0] + s * 0.016,
          D + 0.09 + (1 - u) * 0.62 + offset,
          p[2],
        ];
        for (const spread of [0, 0.23]) {
          const low = stripe(start, a, spread * (1 - a));
          const high = stripe(end, b, spread * (1 - b));
          const lowTop = stripe(start, a, spread * (1 - a) + 0.074);
          const highTop = stripe(end, b, spread * (1 - b) + 0.074);
          if (s > 0) quad(lowTop, highTop, high, low, 0x008e9e);
          else quad(highTop, lowTop, low, high, 0x008e9e);
        }
      } else {
        // The inner face and cap are visible looking across the bow.
        const inner = (p: Point): Point => [p[0] - s * 0.1, p[1], p[2]];
        const left = s > 0 ? start : end;
        const right = s > 0 ? end : start;
        quad(inner(left), inner(right), right, left, white);
        const lower = inner(point(s > 0 ? a : b, false));
        const tip = inner(point(s > 0 ? b : a, false));
        quad(inner(right), inner(left), lower, tip, white);
      }
    }
    if (!finest) {
      // The broad triangular light follows the sloping top of the cheek.
      window(s, w + 0.081, D + 0.91, 0.523 * L, 0.162 * L, 1.11, 1.43, -0.56);
      const tip = point(1, false);
      rod([tip[0], D, tip[2]], point(1, true), 0.056, frame);
      plate(s * B * 0.783, D + 0.23, -0.85 * L, 0.178, 0.45, 2.86, white);
    }
    rails(yard, [s * 0.812 * B, D, finish * L], [s * B * 0.8, D, 0.95 * L]);
  }
  rails(yard, [0.078 - w, sill, aft], [w - 0.078, sill, aft]);

  // Rear windows with a full-height companionway in the centre.
  for (const [x, y, z, h] of [
    [w, D, aft, 1.095],
    [inset, sill, upper, 1.19],
  ] as const) {
    const bay = (x - 1.07) / 3;
    for (const side of [-1, 1])
      for (let i = 0; i < 3; i++)
        plate(
          side * (0.81 + (i + 0.5) * bay),
          y + 0.81 + h * 0.5,
          z - 0.024,
          bay - 0.093,
          h,
          0.047,
          glass,
          surface.tinted,
        );
  }
  plate(0, sill + 1.02, upper - 0.028, 1.12, 2.04, 0.082, frame);
  plate(0, sill + 1.4, upper - 0.086, 0.85, 0.93, 0.048, glass, surface.tinted);
}

// White equipment cradles on the open gallery behind Solano's saloon.
// Mirror the visible rack across the centreline.
function aftRack(
  { plate, rod }: Yard,
  s: number,
  w: number,
  sill: number,
  upper: number,
) {
  const x = s * (w - 0.42);
  const z = upper - 1.69;
  plate(x, sill + 0.41, z, 0.91, 0.115, 2.99, white);
  for (const dz of [-1.32, 0, 1.32]) {
    const post = z + dz;
    plate(x, sill + 0.84, post, 0.145, 1.68, 0.134, white);
    rod(
      [x, sill + 0.49, post],
      [x + s * 0.38, sill + 1.14, post],
      0.055,
      white,
    );
    plate(x, sill + 1.16, post, 0.89, 0.098, 0.14, white);
  }
  for (const dz of [-0.66, 0.66]) {
    const end = (u: number): Point => [x, sill + 0.85, z + dz + u];
    rod(end(-0.55), end(0.55), 0.346, white, 10);
    for (const u of [-0.35, 0.35])
      rod(end(u), end(u + 0.053), 0.362, frame, 10);
  }
}

function foredeck(
  { plate, quad, rod, loft }: Yard,
  finest: boolean,
  L: number,
  B: number,
  D: number,
  w: number,
  base: number,
  lip: number,
  header: number,
  head: number,
  feet: number,
  bulkhead: (v: number) => number,
) {
  // Forward opening and sides of the central vestibule. Finest's
  // projecting shelter casts shade over the companionway.
  const bow = (x: number, v: number, z: number): Point => [
    x,
    D + v * 2.34,
    bulkhead(v) + z,
  ];
  if (!finest) {
    // Set the door just ahead of the vertical cabin wall. The deep
    // threshold narrows to a small reveal under the windscreen header.
    const back = head + 0.064;
    const height = 2.34 * 0.94;
    plate(0, D + height / 2, back, 1.52, height, 0.054, 0x192328);
    plate(0, D + 0.04, (back + feet) / 2, 1.52, 0.08, feet - back, frame);
    for (const s of [-1, 1]) {
      const x = s * 0.76;
      const low = bow(x, 0, 0);
      const high = bow(x, 0.94, 0);
      const foot: Point = [x, D, back];
      const top: Point = [x, D + height, back];
      if (s > 0) quad(foot, low, high, top, frame);
      else quad(low, foot, top, high, frame);
      rod(low, high, 0.043, white);
      plate(
        s * 0.61,
        D + height / 2,
        back + 0.052,
        0.275,
        height,
        0.046,
        frame,
      );
    }
    rod(bow(-0.76, 0.94, 0), bow(0.76, 0.94, 0), 0.051, frame);
    // The handrails return into the sloped bulkhead on either side
    // of the door. Stop short of the gate to leave room to turn.
    const silver = 0xcbd2d1;
    const end = 0.917 * L;
    for (const s of [-1, 1]) {
      const x = s * 0.926;
      const rail = (z: number, h: number): Point => [x, D + h, z];
      for (const z of [feet + 0.12, (feet + end) / 2, end]) {
        const lead = z === end;
        plate(x, D + 0.046, z, 0.176, 0.092, 0.19, frame);
        rod(rail(z, 0.09), rail(z, lead ? 0.99 : 1.115), 0.047, silver);
      }
      for (const h of [0.315, 0.554, 0.792, 1.115]) {
        const wall = bulkhead(h / 2.34);
        const cap = h === 1.115;
        const mount: Point = [cap ? s * 0.766 : x, D + h, wall];
        const joint = rail(wall + (cap ? 0.254 : 0.061), h);
        rod(
          joint,
          rail(end - (cap ? 0.125 : 0), h),
          cap ? 0.051 : 0.029,
          silver,
        );
        rod(mount, joint, cap ? 0.051 : 0.069, frame);
      }
      rod(rail(end - 0.125, 1.115), rail(end - 0.035, 1.08), 0.051, silver);
      rod(rail(end - 0.035, 1.08), rail(end, 0.99), 0.051, silver);
      const grab = (h: number): Point => [s * 0.598, D + h, back + 0.182];
      rod(grab(0.746), grab(1.456), 0.03, silver);
      for (const h of [0.746, 1.456])
        rod(grab(h), [s * 0.598, D + h, back + 0.062], 0.035, rubber);
    }
  } else {
    // The centre door stands upright inside the sloping screens.
    const threshold = feet + 0.117;
    plate(0, D + 1.1, threshold, 1.28, 2.2, 0.094, 0x192328);
    for (const s of [-1, 1]) {
      const x = 0.677 * s;
      const returnPoint = (v: number): Point => [
        x,
        D + v * 2.34,
        threshold + 0.093,
      ];
      const side = [
        bow(x, 0.01, 0.019),
        returnPoint(0.01),
        returnPoint(0.97),
        bow(x, 0.97, 0.019),
      ] as const;
      if (s < 0) quad(...side, frame);
      else quad(side[1], side[0], side[3], side[2], frame);
      rod(returnPoint(0), returnPoint(0.995), 0.049, white);
      for (const v of [0.1, 0.38, 0.86])
        plate(x, D + 2.34 * v, threshold + 0.15, 0.129, 0.148, 0.054, frame);
      const grab = (v: number): Point => [x * 1.19, D + v, threshold + 0.214];
      rod(grab(0.744), grab(1.455), 0.024, rubber);
      for (const v of [0.744, 1.455])
        rod(grab(v), [x, D + v, threshold + 0.076], 0.024, frame);
    }
    plate(0, D + 0.082, threshold + 0.127, 1.31, 0.105, 0.34, 0xac9857);
    plate(
      0,
      header - 0.056,
      (threshold + head) / 2,
      1.412,
      0.162,
      threshold - head + 0.27,
      white,
    );
  }
  // Gently cambered drip cap, inspection hatches and mooring leads.
  const incline = (header + 0.09 - base - 0.037) / (head - lip);
  for (const s of [-1, 1]) {
    const along = (x: number, u: number, y: number): Point => [
      s * x,
      base + 0.037 + incline * u + y,
      lip + u,
    ];
    const z = (head - lip) * 0.45;
    // Reverse the transverse order on the port hatch to keep its
    // normals upward on both sides.
    const left = s > 0 ? 1.12 : 1.797;
    const right = s > 0 ? 1.797 : 1.12;
    quad(
      along(left, z, 0.029),
      along(left, z + 0.66, 0.029),
      along(right, z + 0.66, 0.029),
      along(right, z, 0.029),
      frame,
    );
    quad(
      along(left + s * 0.04, z + 0.041, 0.064),
      along(left + s * 0.04, z + 0.62, 0.064),
      along(right - s * 0.04, z + 0.62, 0.064),
      along(right - s * 0.04, z + 0.041, 0.064),
      white,
    );
    rod(
      along(1.28, z + 0.196, 0.092),
      along(1.578, z + 0.196, 0.092),
      0.035,
      frame,
    );
    rod(
      along(w - 0.174, 0.041, 0.055),
      along(w - 0.174, head - lip, 0.054),
      0.047,
      frame,
    );
    const post = s * B * 0.71;
    plate(post, D + 0.089, L * 0.92, 0.39, 0.178, 0.681, frame);
    for (const u of [-0.17, 0.17]) {
      const foot: Point = [post, D + 0.175, L * 0.92 + u];
      const cap: Point = [post, D + 0.472, foot[2]];
      rod(foot, cap, 0.099, rubber);
      rod(cap, [post, D + 0.518, foot[2]], 0.134, frame);
    }
  }
  if (finest) {
    loft(
      [
        [head - 0.258, 1.862, header - 0.037, header + 0.182],
        [head + 0.218, 1.823, header - 0.018, header + 0.196],
        [head + 1.65, 1.942, header - 0.071, header + 0.106],
        [head + 1.776, 1.866, header - 0.085, header + 0.063],
      ],
      white,
    );
    for (const s of [-1, 1]) {
      const x = s * 1.77;
      rod([x, D, head + 1.698], [x, header, head + 1.698], 0.052, frame);
      rod(
        [x, header - 0.32, head + 1.698],
        [x, header, head + 1.199],
        0.032,
        frame,
      );
      plate(
        s * 0.868,
        header - 0.088,
        head + 1.46,
        0.48,
        0.082,
        0.12,
        0xf4eed1,
      );
    }
    // Lashing bars across a pair of forward equipment lockers.
    const z = L * 0.908;
    for (const x of [-0.941, 0.941]) {
      plate(x, D + 0.119, z, 1.733, 0.184, 0.985, frame);
      plate(x, D + 0.541, z, 1.627, 0.691, 0.918, 0x989e9e);
      plate(x, D + 0.917, z, 1.702, 0.092, 0.974, white);
      for (let i = 0; i < 6; i++)
        plate(x, D + 0.279 + i * 0.099, z + 0.465, 1.54, 0.03, 0.032, 0x596569);
      // Bright deck gear lashed above the two low racks.
      for (const offset of [-0.41, 0, 0.41]) {
        const cx = x + offset;
        const y = D + 1.11;
        rod(
          [cx, y, z - 0.347],
          [cx, y, z + 0.347],
          0.158,
          offset === 0 ? 0x28998a : 0xd86336,
          10,
        );
        for (const dz of [-0.184, 0.184])
          rod(
            [cx, y, z + dz - 0.033],
            [cx, y, z + dz + 0.033],
            0.169,
            0xf2d9a3,
            10,
          );
      }
      for (const u of [-0.639, 0.639]) {
        const p: Point = [x + u, D + 0.205, z + 0.475];
        rod(p, [p[0], D + 1.322, p[2]], 0.027, frame);
        rod(
          [p[0], D + 1.322, p[2]],
          [p[0], D + 1.322, z - 0.463],
          0.027,
          0xba6244,
        );
      }
    }
  } else {
    const bay = (w - 0.98) / 4;
    for (const s of [-1, 1])
      for (let i = 0; i < 4; i++) {
        const x = s * (0.878 + i * bay) - (s < 0 ? bay - 0.155 : 0);
        const right = x + bay - 0.155;
        // Bevel each surround back towards the glass. A projecting
        // top lip catches light above the darker rubber seal.
        const corners = [
          bow(x, 0.438, 0.041),
          bow(right, 0.438, 0.041),
          bow(right, 0.863, 0.041),
          bow(x, 0.863, 0.041),
        ] as const;
        const rim = [
          bow(x - 0.047, 0.419, 0.073),
          bow(right + 0.047, 0.419, 0.073),
          bow(right + 0.047, 0.879, 0.093),
          bow(x - 0.047, 0.879, 0.093),
        ] as const;
        const seat = rim.map(([x, y, z]): Point => [x, y, z - 0.096]);
        quad(...corners, glass, surface.tinted);
        for (let j = 0; j < 4; j++) {
          const k = (j + 1) % 4;
          quad(rim[j]!, rim[k]!, corners[k]!, corners[j]!, 0x738189);
          quad(rim[k]!, rim[j]!, seat[j]!, seat[k]!, frame);
        }
        rod(rim[3], rim[2], 0.032, 0xe3e7e6);
      }
    // Twin boarding lights over the doorway and each window bank.
    for (const x of [-3.24, 0, 3.24]) {
      const [, y, z] = bow(x, 0.957, 0.074);
      plate(x, y, z, 0.431, 0.164, 0.184, 0x606b70);
      plate(x, y + 0.094, z + 0.041, 0.482, 0.049, 0.267, frame);
      for (const dx of [-0.103, 0.103]) {
        const lens = (d: number): Point => [x + dx, y - d * 0.23, z + d];
        rod(lens(0.061), lens(0.163), 0.086, rubber, 8);
        rod(lens(0.164), lens(0.183), 0.062, 0xf4ecd4, 8);
      }
    }
  }
}

// Low roof equipment and transom fittings break up the blank upper
// surfaces in the trailing aerial camera. Positions are illustrative.
function equipment(
  { plate, rod }: Yard,
  finest: boolean,
  L: number,
  B: number,
  D: number,
  top: number,
  upper: number,
  bridge: number,
) {
  const y = top + 2.357;
  const hatch = upper + 4.25;
  plate(0, y + 0.045, hatch, 1.11, 0.111, 1.76, 0x717978);
  plate(0, y + 0.119, hatch, 1.054, 0.087, 1.7, white);
  for (const s of [-1, 1]) {
    const z = upper + 1.27;
    const x = s * B * 0.56;
    // Engine room air intakes and intake guard lips.
    plate(x, y + 0.36, z - 0.812, 1.153, 0.48, 0.081, 0x43515a);
    for (let i = 0; i < 5; i++)
      plate(x, y + 0.163 + i * 0.092, z - 0.872, 1.16, 0.047, 0.078, frame);
    rod(
      [x - s * 0.811, y + 0.056, z],
      [x - s * 0.811, y + 0.056, bridge - 0.19],
      0.052,
      frame,
    );
    for (let i = 0; i < 4; i++)
      plate(
        x - s * 0.811,
        y + 0.054,
        z + i * 1.76,
        0.25,
        0.114,
        0.086,
        0x7c8582,
      );
    const vent = bridge - 0.714;
    const a = s * B * 0.643;
    const pipe = (h: number): Point => [a, y + h, vent];
    rod(pipe(-0.036), pipe(0.18), 0.242, frame, 10);
    rod(pipe(0.164), pipe(0.64), 0.164, rubber, 10);
    rod(pipe(0.636), pipe(0.711), 0.217, 0x4d5355, 10);
    // Inclined after rail, non-slip emergency steps and boarding ladder.
    const post = s * B * 0.898;
    const aft = -L + 0.082;
    rod([post, D, aft], [post, D + 1.161, aft + 0.31], 0.045, white);
    const wall = s * B * 0.737;
    plate(wall, D - 0.192, -L - 0.016, B * 0.405, 0.285, 0.062, 0x545e5f);
    for (const side of [-1, 1]) {
      const t = wall + 0.271 * side;
      rod([t, 0.91, -L - 0.04], [t, D + 0.164, -L - 0.04], 0.031, frame);
      rod([t, D + 0.164, -L - 0.04], [t, D + 0.164, -L + 0.294], 0.031, frame);
      rod([t, D + 0.164, -L + 0.294], [t, D, -L + 0.294], 0.031, frame);
    }
    const count = finest ? 7 : 5;
    for (let j = 0; j < count; j++)
      rod(
        [wall - 0.271, D - 0.241 - j * 0.315, -L - 0.04],
        [wall + 0.271, D - 0.241 - j * 0.315, -L - 0.04],
        0.029,
        frame,
      );
  }
}
