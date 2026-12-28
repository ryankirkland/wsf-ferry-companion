import { promenadePoint } from "./bremertonQueue";
import { frame } from "./slip";
import { transferTower } from "./transferTower";
import { shipyardCranes } from "./waterfront";
import type { boxes } from "./boxes";
type Yard = ReturnType<typeof boxes>;
const steel = 0x929da1,
  dark = 0x465056,
  concrete = 0xb7afa2;

// Use a common sea-level datum for structures spanning land and water.
export function bremerton({ anchored }: Yard) {
  marinaFrontage(anchored);
  const add = anchored(340, 270);
  // Manette Bridge, from the mapped abutments. Deepen each girder
  // over its support with short stepped haunches.
  const a = Math.atan2(-152, 433),
    span = Math.hypot(433, 152) / 6;
  for (let i = 0; i <= 6; i++) {
    const x = 147 + (i * 433) / 6,
      z = -808 - (i * 152) / 6;
    add(x, 14, z, 4.7, 31, 11, concrete, a);
    add(x, 27, z, 9, 3, 16, concrete, a);
    for (const sign of [-1, 1]) {
      add(x, 29, z + sign * 5, 26, 3.7, 2.2, concrete, a);
      add(x, 33, z + sign * 7, 0.25, 6, 0.24, dark);
    }
    if (i === 6) break;
    const mid = x + 433 / 12,
      at = z - 152 / 12;
    add(mid, 31, at, span + 0.2, 3, 16, concrete, a);
    for (const side of [-1, 1])
      add(mid, 33, at + side * 7.5, span, 1, 0.32, concrete, a);
  }
  // Shipyard dry dock walls, a grey hull and the Hammer Head crane.
  for (const x of [-888, -568, -294]) {
    for (const s of [-1, 1]) {
      add(x + 24 * s, 1, 297, 12, 6, 410, 0x726e65);
      add(x + 24 * s, 4.3, 297, 11, 0.7, 409, concrete);
      for (let j = 0; j < 15; j++)
        add(x + 18 * s, 2, 110 + j * 26, 2.4, 5, 3, dark);
    }
  }
  // Tapered bow and stern, boot stripe, island, platforms and aerials.
  add(-568, 3, 310, 31, 10, 178, dark);
  add(-568, 8.3, 310, 32, 3, 180, steel);
  for (const sign of [-1, 1])
    for (let i = 0; i < 9; i++) {
      const beam = 31 - i * 3.34;
      add(-568, 3, 310 + sign * (91 + i * 2.67), beam, 10, 2.76, dark);
      add(-568, 8.51, 310 + sign * (91 + i * 2.67), beam + 0.7, 3, 2.79, steel);
    }
  for (const z of [272, 314]) {
    add(-568, 30.4, z, 16, 7.2, 11, 0x5c656b);
    add(-568, 36, z, 13, 4, 9, 0xb5b9b7);
    add(-568, 47, z, 4, 21, 4, steel, 0, 0, 0.92);
    for (const y of [40, 44, 50]) add(-568, y, z, 10, 0.51, 13, dark);
  }
  for (const sign of [-1, 1])
    for (let i = 0; i < 8; i++) {
      add(-568 + sign * 14.6, 13, 245 + 17 * i, 3, 1.4, 11, dark);
      add(-568 + sign * 14, 16, 245 + 17 * i, 2.6, 1.5, 8, 0xd7d9d1);
    }
  add(-568, 12, 310, 27, 7, 197, steel);
  add(-568, 21, 291, 24, 12, 68, steel, 0, 0, 0.3);
  add(-568, 35, 278, 2, 23, 2, dark);
  add(-401, 1, 436, 47, 6, 38, concrete);
  add(-401, 1, 277, 15, 5, 315, concrete);
  for (const s of [-1, 1]) {
    for (const k of [-1, 1]) {
      add(-401 + s * 8, 18, 436 + k * 7, 1.8, 36, 1.8, 0x556e63);
      add(-401 + s * 8, 16, 436 + k * 7, 4, 3, 3.1, 0x698179);
    }
    for (let j = 0; j < 4; j++)
      add(
        -401 + s * 8,
        6 + j * 7,
        436,
        0.72,
        0.83,
        16,
        0x66877a,
        j % 2 ? 0.46 : -0.46,
        -1,
      );
    add(-401, 36 + s * 4, 436, 96, 1.3, 15, 0x537869);
  }
  for (let i = -6; i <= 6; i++)
    add(-401 + i * 7.6, 36, 436, 0.81, 8, 14, 0x426657);
  add(-431, 38, 436, 19, 12, 17, 0x777b77);
  add(-365, 26, 436, 0.55, 18, 0.56, dark);
  shipyardCranes(add);
  // Diagonal ties articulate the open truss of the hammerhead.
  for (let i = -6; i < 6; i++)
    for (const side of [-1, 1])
      add(
        -401 + (i + 0.5) * 7.6,
        36,
        436 + side * 7,
        11,
        0.83,
        0.85,
        dark,
        i % 2 ? 0.82 : -0.82,
        -3,
      );
  for (let i = 0; i < 4; i++)
    for (const side of [-1, 1])
      add(
        -401,
        6 + i * 7,
        436 + side * 7,
        17.5,
        1,
        1,
        steel,
        i % 2 ? 0.41 : -0.41,
        -3,
      );
}

// Align the vehicle span with the simulated departure heading. The
// center of Kitsap's stern is west of the first course point on the bend.
export function departure({ anchored }: Yard) {
  const add = anchored(340, 270);
  const a = 0.84,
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
  ) {
    add(-3 + c * u - s * v, y, 34 + s * u + c * v, w, h, d, paint, a);
  }
  place(-26, 0, 2.41, 47, 15.6, 1.04, 0x504d47);
  // Underhung longitudinal girders, articulated lip and hinge barrels.
  for (let j = -4; j <= 4; j++) {
    place(-13, j * 1.67, 1.55, 20, 0.28, 0.89, 0x35383a);
    place(-13, j * 1.67, 1.12, 20, 0.49, 0.14, 0x726e67);
  }
  for (let j = -7; j <= 7; j++) {
    place(-2.42, j * 0.94, 2.83, 1.61, 0.92, 0.21, 0x888883);
    place(-1.66, j * 0.94, 2.92, 0.17, 0.89, 0.07, 0xddad45);
    place(-3.23, j * 0.94, 2.9, 0.32, 0.74, 0.21, 0x4f5959);
    for (const side of [-1, 1])
      place(-2.1, j * 0.94 + side * 0.29, 2.95, 0.09, 0.09, 0.05, 0x4b4b44);
  }
  for (let j = -1; j <= 1; j++) {
    // Two running lanes and a shoulder beside each attendant.
    place(-26.5, j * 5.6, 2.95, 46, 0.125, 0.035, 0xebe6d7);
    for (let i = 0; i < 12; i++)
      place(-51.5 - 4 * i, j * 5.6, 2.921, 3, 0.12, 0.037, 0xddd7ac);
  }
  for (const u of [-9, -15, -21]) {
    place(u, 0, 1.03, 0.84, 15.9, 0.63, 0x4f5452);
  }
  for (const v of [-6.86, 6.86]) {
    for (const u of [-4, -8, -13.9, -16]) {
      place(u, v, 3.48, 0.24, 0.21, 1.07, 0xd58520);
      place(u, v, 3.79, 0.25, 0.22, 0.14, 0xe4ddc1);
    }
    for (const h of [3.46, 3.96]) {
      place(-6, v, h, 4, 0.085, 0.071, 0xb8bfbc);
      place(-14.95, v, h, 2.1, 0.085, 0.071, 0xb8bfbc);
    }
    place(-17.1, v, 4.07, 1.21, 0.86, 2.2, 0x517273);
    place(-17.1, v, 5.26, 1.35, 1.02, 0.22, 0xf4ebd4);
  }
  for (const side of [-1, 1]) {
    // Stop the curbs at the concrete tower caps so the base plates
    // remain exposed. The lane-facing railing ends at the cabinet.
    for (const [lo, hi] of [
      [-49.5, -13.62],
      [-8.38, -2.5],
    ] as const) {
      const length = hi - lo,
        mid = (hi + lo) / 2;
      place(mid, 7.65 * side, 3.31, length, 0.46, 0.94, 0x477779);
      place(mid, 7.6 * side, 3.86, length, 0.43, 0.16, 0xf1c56f);
    }
    // Security gate leaves lie open along the curb. The striped
    // traffic arm is separate and shown down during departure.
    const v = side * 7.12;
    for (const u of [-47, -41]) {
      place(u, v, 4.32, 0.23, 0.23, 2.78, 0xa9afaf);
    }
    for (const y of [3.02, 5.65]) place(-44, v, y, 6.08, 0.12, 0.14, 0xadb8b7);
    for (let i = 1; i < 50; i++)
      place(-47 + i * 0.12, v, 4.34, 0.041, 0.052, 2.63, 0x909b9c);
    place(-40, v, 3.62, 0.65, 0.56, 1.38, 0xe7a637);
    place(-40, v, 4.33, 0.77, 0.66, 0.16, 0x393c3e);
    place(-40, side * 3.56, 4.09, 0.135, 7.12, 0.19, 0xeeeade);
    for (let j = 0; j < 7; j++) {
      place(-40, side * (0.53 + j), 4.09, 0.15, 0.47, 0.198, 0xb93224);
    }
    // Counterweight enclosure and rub strips between the guides.
    for (const u of [-14.9, -6.52]) {
      place(u, side * 10, 2.19, 2.36, 3.3, 6.5, 0x333739);
      place(u, side * 10, 5.5, 2.44, 3.41, 0.21, 0x918e82);
      // Replaceable timber fender faces and through-bolt heads.
      for (const off of [-1.25, -0.63, 0, 0.63, 1.25]) {
        place(
          u + 1.19,
          side * 10 + off,
          2.37,
          0.16,
          0.59,
          5.92,
          off === 0 ? 0x443e37 : 0x302e2c,
        );
        for (const y of [1.38, 3.8, 4.96])
          place(u + 1.28, side * 10 + off, y, 0.069, 0.14, 0.14, 0x747370);
      }
      for (const offset of [-0.8, 0, 0.8])
        place(u + offset, side * 8.31, 2.77, 0.35, 0.21, 5.75, 0x262e31);
    }
  }
  // Reverse the tower to face the water and rotate its vertical
  // bracing planes into the departure span's local frame.
  const yaw = a - Math.PI;
  transferTower(
    (x, y, z, w, h, d, paint, tilt = 0, kind = 0) => {
      const u = -11 - (x - 21472),
        v = -z;
      const vertical = kind === -1 || kind === -3;
      add(
        -3 + c * u - s * v,
        y - 0.62,
        34 + s * u + c * v,
        w,
        h,
        d,
        paint,
        vertical ? yaw : yaw + tilt,
        vertical ? (kind === -1 ? -5 : -6) : kind,
        vertical ? tilt : 0,
      );
    },
    0,
    1,
    false,
  );
}

// Pale production sheds along the eastern yard boundary. Keep the
// north-south sawtooth roofs separate from the downtown storefronts.
export function yardSheds({ anchored }: Yard) {
  const add = anchored(-202, -23);
  for (let i = 0; i < 3; i++) {
    const x = -241 + i * 44,
      w = 42,
      d = 174 - i * 9,
      h = 14 + i * 2;
    add(x, h / 2 - 4, -23, w, h + 8, d, 0xd0cdc3);
    add(x, h + 2.1, -23, d + 1, 4.21, w + 1, 0xb5b7b4, Math.PI / 2, 0, -0.98);
    add(x, h + 4.35, -23, 3.6, 1.15, d - 9, 0x7d8d8e);
    for (let j = -3; j <= 3; j++) {
      add(x, h + 5.12, -23 + j * 20, 4, 0.41, 14, 0xe2e1d5);
      if (i === 2) {
        const door = -23 + j * 20;
        add(
          x + 21.23,
          4.09,
          door,
          0.57,
          10.73,
          9.7,
          j % 3 === 0 ? 0x243037 : 0x747e7d,
        );
        add(x + 22, 9.63, door, 2.75, 0.48, 11.3, 0x535958);
        for (let k = 1; k <= 8; k++)
          add(x + 21.57, k + 0.2, door, 0.19, 0.078, 9.57, 0x525a57);
        for (const side of [-1, 1]) {
          add(
            x + 21.2,
            h / 2 - 2,
            door + side * 6,
            0.62,
            h + 4,
            0.39,
            0x858885,
          );
          add(x + 22, 0.56, door + side * 5, 0.36, 1.98, 0.36, 0xe7b450);
        }
      }
      for (const sign of [-1, 1]) {
        add(
          x + (sign * w) / 2,
          h - 3,
          -23 + j * 20,
          0.43,
          3.07,
          18.6,
          0x566569,
        );
        add(
          x + (sign * w) / 2,
          h / 2 - 2,
          -13 + j * 20,
          0.94,
          h + 4,
          0.83,
          0xb8b7af,
        );
      }
    }
    for (const sign of [-1, 1]) {
      add(x + sign * 10, 4, -23 + d / 2, 12, 13, 0.54, 0x787f7e);
      add(x + sign * 10, 10.81, -23 + d / 2, 14, 0.64, 3.2, 0x4f5758);
    }
  }
}

// These return walls overlook the marina, where the view from the
// fast ferry runs almost parallel to the glass. Keep the same anchors
// and shell dimensions as portBlock so the trim follows the hillside.
function marinaFrontage(anchored: Yard["anchored"]) {
  const stone = 0xd3c5ae,
    bronze = 0x455051;
  const blocks = [
    // Mapped centre, frontage, depth, angle, subdivision, facing,
    // return windows, upper storeys, trim.
    [48, -187, 79, 23, 0.441, 2, 1, 7, 4, 0x935041],
    [57, -241, 65, 30, -2.733, 0, -1, 11, 3, 0xb09d79],
    [76, -281, 66, 39, 0.345, 1, 1, 14, 3, 0x738486],
  ] as const;
  for (const [
    x,
    z,
    w,
    d,
    angle,
    index,
    face,
    windows,
    floors,
    trim,
  ] of blocks) {
    const count = Math.round(w / 30);
    const offset = w * ((index + 0.5) / count - 0.5);
    const east = x + offset * Math.cos(angle),
      south = z + offset * Math.sin(angle);
    // Rotate both horizontal axes at the north-facing end of the block.
    const part = frame(
      anchored(east, south),
      east,
      south,
      angle + (face < 0 ? Math.PI : 0),
    );
    const width = (w * 0.93) / count,
      depth = d * 0.87;
    const end = width / 2,
      front = depth / 2;
    const top = (floors + 1) * 3.3,
      rise = (top - 4) / floors;
    const pitch = depth / windows;
    // Deep jambs divide groups of windows. The sills project past
    // the dark underside of the head in a different rhythm on each wall.
    const group = index === 0 ? 3 : 2;
    for (let i = 0; i < windows; i += group) {
      const span = Math.min(group, windows - i) * pitch;
      const v = i * pitch - front;
      part(end + 0.17, (top + 4) / 2, v, 0.45, top - 4, 0.38, trim);
      for (let j = 0; j < floors; j++) {
        const sill = 4 + rise * j + 0.38;
        part(
          end + 0.22,
          sill,
          v + span / 2,
          0.57,
          0.19,
          span - 0.18,
          index === 1 ? bronze : stone,
        );
        if (j === floors - 1 || index === 2)
          part(
            end + 0.17,
            4 + rise * (j + 1) - 0.27,
            v + span / 2,
            0.48,
            0.25,
            span - 0.24,
            trim,
          );
      }
    }
    part(end + 0.18, (top + 4) / 2, front, 0.49, top - 4, 0.44, trim);
    part(end + 0.31, 4.06, 0, 0.87, 0.36, depth + 0.76, stone);
    // The return has a continuous plinth in the generic block.
    // Set display glazing behind a deep canopy with substantial piers.
    const bays = Math.round(depth / 5);
    const bay = depth / bays;
    for (let j = 0; j < bays; j++) {
      const v = -front + (j + 0.5) * bay;
      part(end + 0.06, 1.95, v, 0.19, 3.77, bay - 0.2, 0x395260, 0, 14);
      part(end + 0.32, 1.88, v - bay / 2, 0.77, 4.02, 0.48, trim);
      part(end + 0.19, 2.92, v, 0.18, 0.14, bay - 0.26, bronze);
      part(end + 0.21, 1.53, v, 0.22, 2.93, 0.125, bronze);
      if ((j + index) % 3 !== 0)
        part(
          end + 0.68,
          3.35,
          v,
          1.57,
          0.24,
          bay - 0.15,
          index === 2 ? 0x355a58 : bronze,
        );
    }
    part(end + 0.32, 1.88, front, 0.77, 4.02, 0.48, trim);

    // The red corner building has four paired bays between the five
    // existing pilasters. Retain their glass and add actual masonry
    // depth at the heads, sills and receding side of each opening.
    if (index === 2) {
      const bay = width / 5;
      for (const j of [-1.5, -0.5, 0.5, 1.5]) {
        const u = j * bay;
        part(u, (top + 4) / 2, front + 0.15, 0.27, top - 4, 0.41, trim);
        for (let k = 0; k < floors; k++) {
          const y = 4 + k * rise;
          part(u, y + 0.43, front + 0.21, bay - 0.48, 0.18, 0.59, stone);
          part(u, y + rise - 0.36, front + 0.16, bay - 0.47, 0.26, 0.46, trim);
        }
      }
      // Two flues break the parapet above the recessed mechanical room.
      for (const u of [-8.7, -7.56]) {
        part(u, top + 1.46, -4.3, 0.91, 2.37, 1.19, trim);
        part(u, top + 2.67, -4.3, 1.13, 0.19, 1.44, stone);
      }
    }
  }
}

// The conference centre block faces the marina. Segment the barrel
// roof across its span so the glazing and rib ends meet the same arc.
export function conference({ anchored }: Yard) {
  const x = 24,
    z = -146,
    a = 1.036,
    c = Math.cos(a),
    s = Math.sin(a);
  const add = anchored(x, z);
  function part(
    u: number,
    v: number,
    y: number,
    w: number,
    d: number,
    h: number,
    paint: number,
    style = 0,
  ) {
    add(x + c * u - s * v, y, z + s * u + c * v, w, h, d, paint, a, style);
  }
  // A recessed public level runs all the way around the block.
  // Drop the footing well below the local hillside at the outer edge.
  const pale = 0xb2ab9d;
  part(0, 0, -3.78, 96, 46, 10.1, 0x676964);
  // The sloping marina side exposes a second course of concrete
  // below the colonnade. Separate the recessed panels from its piers.
  for (let i = -7; i <= 7; i++) {
    const u = 6.31 * i;
    part(u, -23.23, -1.88, 0.71, 0.65, 5.92, pale);
    if (i < 7) {
      part(u + 3.155, -23.06, -0.87, 5.65, 0.22, 1.92, 0x384446);
      part(u + 3.155, -23.15, -1.87, 5.72, 0.54, 0.17, 0xa6a397);
      for (let j = 1; j <= 4; j++)
        part(u + 0.36 + j * 1.12, -23.21, -0.86, 0.09, 0.17, 1.95, 0x6e7069);
    }
  }
  part(0, 0, 3.81, 92, 43, 5.7, 0x48616b, 2);
  part(0, 0, 6.28, 97, 47, 0.66, 0x464849);
  part(0, 0, 6.72, 97, 47, 0.31, pale);
  for (const sign of [-1, 1]) {
    for (let j = -7; j <= 7; j++) {
      part(j * 6.31, sign * 22.36, 0.94, 0.84, 1.46, 10.7, pale);
      part(j * 6.31, sign * 22.36, 5.73, 1.32, 2.06, 0.56, 0x787971);
    }
    for (let j = -3; j <= 3; j++)
      part(sign * 46.43, j * 6.33, 0.84, 1.44, 0.88, 10.7, pale);
    part(sign * 46.41, 0, 10.63, 0.42, 36, 6.2, 0x537180, 2);
  }
  // The uphill return borders the footpath to the terminal.
  // Recess dark door pairs behind the light concrete portico.
  for (let j = 0; j < 14; j++) {
    const u = (j - 6.5) * 6.31;
    part(u, 23.09, 1.36, 5.59, 0.24, 6.87, 0x445863, 2);
    part(u, 23.29, 3.31, 5.62, 0.31, 0.22, 0x77756b);
    part(u, 23.31, -0.58, 5.72, 0.41, 0.35, pale);
    for (const side of [-1, 1])
      part(u + side * 1.38, 23.27, 1.49, 0.14, 0.19, 6.34, 0x727a78);
    if (j === 2 || j === 9 || j === 12) {
      part(u, 23.73, 2.95, 5.87, 3.11, 0.28, 0x668089);
      part(u, 23.3, 1.1, 2.92, 0.36, 3.19, 0x293641);
      part(u, 23.51, 1.12, 0.14, 0.09, 3.29, pale);
    }
  }
  part(0, 23.61, 4.81, 89.1, 2.39, 0.23, 0xc3bcab);
  // Extend the curved bay over a recessed lower gallery facing
  // the terminal. Its solid backing conceals the inland grade.
  for (let j = -5; j <= 5; j++) {
    const v = j * 4.09;
    const u = 48.43 + 2.91 * Math.cos(v * 0.073);
    part(u - 2.78, v, -3.38, 5.58, 4.17, 5.1, 0x887d68);
    part(u - 2.74, v, 1.75, 5.54, 4.15, 5.23, 0x3d5b65, 2);
    part(u - 0.27, v, 4.49, 6.34, 4.22, 0.32, 0x535f65);
    part(u + 2.89, v, 4.64, 0.16, 4.26, 0.19, 0xe1d3ba);
    part(u + 0.36, v - 1.92, -0.43, 0.66, 0.41, 9.84, pale);
    part(u + 0.24, v, 2.93, 0.42, 4.12, 0.14, 0x64645e);
    part(u + 0.12, v, -0.8, 0.34, 4.13, 0.26, 0xd6d1c5);
    // A row of vents breaks up the exposed foundation.
    for (let k = 0; k < 4; k++)
      part(u + 0.049, v, -1.42 - 0.17 * k, 0.107, 2.56, 0.094, 0x464744);
    for (const offset of [-0.96, 0, 0.96])
      part(u + 0.075, v + offset, 1.73, 0.15, 0.096, 5.09, 0x778381);
  }
  // The lower bay sweeps around the marina plaza. Give each pane
  // the tangent of the arc and carry its base down to the lower walk.
  for (let j = -10; j <= 10; j++) {
    const arc = j * 0.061;
    const angle = a + arc;
    const u = 7 + 44 * Math.sin(arc),
      v = 10 - 44 * Math.cos(arc);
    const bay = (
      out: number,
      y: number,
      w: number,
      h: number,
      d: number,
      color: number,
      style = 0,
    ) =>
      add(
        x + c * u - s * v + out * Math.sin(angle),
        y,
        z + s * u + c * v - out * Math.cos(angle),
        w,
        h,
        d,
        color,
        angle,
        style,
      );
    bay(-5, -3.24, 2.76, 4.54, 10.11, 0x807e72);
    bay(-4.4, 2.48, 2.72, 7.1, 8.89, 0x405865, 2);
    bay(0.18, 2.54, 0.18, 7.24, 0.32, 0x9fa7a3);
    bay(0.13, 1.44, 2.78, 0.26, 0.26, 0x435353);
    bay(-4.95, 6.23, 2.91, 0.46, 11.83, 0xa29f91);
    bay(-4.9, 6.59, 2.94, 0.29, 11.98, 0x586669);
    if (j % 3 === 0) bay(0.54, 0.34, 0.54, 11.17, 0.6, pale);
  }
  // Curved, blue-grey projecting bay toward the ferry terminal.
  for (let j = -8; j <= 8; j++) {
    const bend = j * 0.069,
      angle = a + bend;
    const u = 20 + 30 * Math.cos(bend),
      v = 30 * Math.sin(bend);
    const east = x + c * u - s * v,
      south = z + s * u + c * v;
    add(east, 9.72, south, 8, 6.15, 2.23, 0x476876, angle, 2);
    add(east, 13.1, south, 8.5, 0.64, 2.51, 0x8a9b9e, angle);
    add(
      east + 3.97 * Math.cos(angle),
      9.7,
      south + 3.97 * Math.sin(angle),
      0.32,
      6.7,
      0.23,
      0xd1c9b8,
      angle,
    );
    if (j % 4 === 0) add(east, 1.16, south, 1.36, 11.51, 1.36, pale, angle);
  }
  part(0, 2, 10.66, 93, 42, 8.11, 0xaeaca1, 4);
  part(0, -20.9, 10.67, 87, 5.7, 8.18, 0x577a84, 2);
  part(0, -22.51, 6.61, 94, 6.95, 0.56, 0xe5dfd4);
  for (let j = -10; j <= 10; j++) {
    const rise = 3.81 * Math.sqrt(1 - (j / 10.7) ** 2);
    part(0, j * 2.22, 14.48 + rise / 2, 94, 2.24, rise + 0.37, 0x838b8c);
    part(0, j * 2.22, 14.75 + rise, 96, 2.24, 0.31, 0xb0b6b5);
    part(j * 4.34, -23.8, 10.62, 0.25, 0.48, 8.32, 0x435253);
    if (j % 2 === 0) part(j * 4.34, -24.33, 1.58, 0.92, 0.98, 10.03, 0xa59c89);
  }
  for (const u of [-32, -18, 18, 32]) {
    part(u, -23, 3.15, 11, 1, 6.5, 0x324a53, 2);
    part(u, -24, 4.77, 12, 4.2, 0.27, 0x63837d);
  }
}

// The promenade follows the diagonal waterfront path from the covered
// pier to the conference center. Keep the seawall on the pier datum even
// where the sampled coastline falls away under the concrete cap.
function landingWalk(add: Yard["add"]) {
  const length = 58 * Math.SQRT2;
  function place(
    u: number,
    v: number,
    y: number,
    w: number,
    d: number,
    h: number,
    color: number,
  ) {
    const [x, z] = promenadePoint(u, v);
    add(x, y, z, w, h, d, color, -Math.PI / 4);
  }
  place(length / 2, 0, 0.92, length, 2.68, 3.2, 0x746e63);
  place(length / 2, 0, 2.75, length, 2.9, 0.54, 0xc7baa5);
  for (const sign of [-1, 1])
    place(length / 2, sign * 1.25, 3.013, length, 0.28, 0.065, 0x976f59);
  for (let u = 8; u < length; u += 4)
    place(u, 0, 3.016, 0.074, 2.23, 0.052, 0x928877);

  // Leave the full width of the pier end clear for arrivals.
  const rail = 0x344345;
  for (const y of [3.47, 3.77, 4.08])
    place(47, 1.14, y, 34, 0.093, 0.085, rail);
  for (let u = 30; u <= 64; u += 2)
    place(u, 1.14, 3.55, 0.116, 0.116, 1.13, rail);
  for (const u of [30, 47, 64]) {
    place(u, 1.02, 3.33, 0.56, 0.56, 0.65, 0x746d60);
    place(u, 1.02, 5.64, 0.14, 0.14, 4.56, rail);
    place(u, 1.02, 8.05, 0.44, 0.44, 0.66, 0xe1d5b4);
    place(u, 1.02, 8.43, 0.57, 0.57, 0.15, rail);
  }
}

// Position planting and lights in the plaza coordinate frame. Each
// lamp shares a single grade sample with its base and lantern.
export function marinaWalk({ anchored }: Yard, plantings: number[]) {
  landingWalk(anchored(340, 270));
  const c = Math.cos(1.036),
    s = Math.sin(1.036);
  const at = (u: number, v: number) =>
    [24 + c * u - s * v, -146 + s * u + c * v] as const;
  for (const [u, v, h] of [
    [15.1, -39, 5.7],
    [19.6, -40.3, 7.6],
    [26, -42.1, 7.9],
    [31.7, -41.6, 6.25],
  ] as const) {
    const [x, z] = at(u, v);
    plantings.push(x, z, -0.15, h);
  }
  for (const [u, v] of [
    [12, -37],
    [21, -46],
    [34, -35],
    [34, -51],
  ] as const) {
    const [x, z] = at(u, v);
    const add = anchored(x, z);
    add(x, 0.12, z, 0.57, 0.83, 0.57, 0x716958);
    add(x, 2.63, z, 0.136, 4.66, 0.136, 0x383d3d);
    add(x, 5.03, z, 0.44, 0.66, 0.44, 0xe1d5b4);
    add(x, 5.45, z, 0.57, 0.25, 0.57, 0x3b4241, 0, 0, 0.56);
  }
}
