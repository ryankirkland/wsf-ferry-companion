import type { boxes } from "./boxes";

// Mapped shore seats, in local east/south metres. The Warren Avenue
// approaches change from concrete to steel across the navigation spans.
export function narrows(add: ReturnType<typeof boxes>["add"]) {
  bridge(147, -808, 580, -960, 32.5, 32.5, 16, Array<number>(6).fill(1), false);
  bridge(
    -589,
    -1765,
    -477,
    -2282,
    29,
    36,
    20.6,
    // Relative lengths in feet, including the shorter land approaches.
    [
      62, 132, 131.42, 132.5, 180.67, 250, 180.67, 132.5, 131.42, 132, 50.5,
      49.2, 50.5, 50.5, 50.9,
    ],
    true,
  );

  function bridge(
    x: number,
    z: number,
    endX: number,
    endZ: number,
    south: number,
    north: number,
    width: number,
    spans: number[],
    warren: boolean,
  ) {
    const yaw = Math.atan2(endZ - z, endX - x),
      c = Math.cos(yaw),
      s = Math.sin(yaw);
    const length = Math.hypot(endX - x, endZ - z),
      grade = (north - south) / length;
    const unit = length / spans.reduce((sum, next) => sum + next, 0);
    const edge = width / 2 - 0.25,
      stone = warren ? 0xaaa698 : 0xbeb7a9;
    function beam(
      u: number,
      v: number,
      dy: number,
      l: number,
      h: number,
      d: number,
      color: number,
      slope = grade,
    ) {
      add(
        x + c * u - s * v,
        south + grade * u + dy,
        z + s * u + c * v,
        l * Math.hypot(1, slope),
        h,
        d,
        color,
        yaw,
        -6,
        Math.atan(slope),
      );
    }
    beam(length / 2, 0, -0.5, length, 1, width, stone);
    for (const side of [-1, 1]) {
      beam(length / 2, edge * side, 0.33, length, 0.66, 0.46, stone);
      beam(
        length / 2,
        edge * side,
        1.14,
        length,
        0.23,
        0.22,
        warren ? 0x505a5a : 0x215745,
      );
    }
    // Both mapped decks end above the coarse shoreline mesh. Seat each
    // end on a concrete bent and carry the road back into the hillside.
    for (const sign of [-1, 1]) {
      const end = sign < 0 ? 0 : length,
        height = south + grade * end;
      beam(end, 0, -2.75, 7, 4, width, stone, 0);
      for (const side of [-1, 1]) {
        beam(
          end,
          side * width * 0.31,
          -height / 2 - 2,
          4.6,
          height,
          3.8,
          stone,
          0,
        );
      }
      const run = warren ? 48 : 86;
      const fall = sign < 0 && !warren ? 14 : 7;
      beam(
        end + (sign * run) / 2,
        0,
        -1.7 - fall / 2 - (grade * sign * run) / 2,
        run,
        3.4,
        width,
        0x898a81,
        (-sign * fall) / run,
      );
      beam(
        end + sign * run * 0.45,
        0,
        -height / 2 - 4 - grade * sign * run * 0.45,
        6,
        height - fall + 3,
        width * 0.74,
        0x908e85,
        0,
      );
    }
    let u = 0;
    for (const [i, part] of spans.entries()) {
      const span = part * unit,
        top = south + grade * u;
      const steel = warren && i >= 4 && i <= 6;
      beam(
        u + span / 2,
        0,
        -2.14,
        span + 0.04,
        steel ? 3.15 : 2.5,
        width - 2.6,
        steel ? 0x495957 : 0x918e83,
      );
      if (i > 0) {
        for (const side of [-1, 1]) {
          beam(
            u,
            side * width * 0.24,
            -top / 2 - 2,
            warren ? 3 : 4.4,
            top,
            3.6,
            stone,
            0,
          );
          if (!warren)
            beam(u + side * 7, 0, -3.75, 15, 2, 12, stone, grade + side * 0.14);
        }
        if (!warren) {
          // Outboard pilasters frame the pedestrian viewing bays.
          for (const side of [-1, 1]) {
            beam(u, side * 7.62, -4.1, 3.4, 9.4, 1.46, stone);
            beam(u, side * 8.1, -0.62, 7.7, 1.35, 2.68, stone);
            beam(u, side * 9.35, 0.6, 7.6, 1.2, 0.21, 0x245745);
            beam(u, side * 8.38, -4.8, 1.69, 5.1, 0.24, 0x918777);
          }
        }
        beam(u, 0, -4.2, 6, 2.3, width - 1, stone);
        beam(u, 0, 0.4 - top, 7, 2.8, width - 2, 0x726f65, 0);
      }
      u += span;
    }
    const lightIntervals = Math.round(length / 35);
    for (let i = 0; i <= lightIntervals; i++) {
      const at = (length * i) / lightIntervals,
        side = i % 2 ? 1 : -1;
      beam(at, side * edge, 4.1, 0.22, 8.2, 0.22, 0x596364, 0);
      beam(at, side * (edge - 1), 8.2, 0.25, 0.22, 2.2, 0x596364);
      add(
        x + c * at - s * side * (edge - 2),
        south + grade * at + 8,
        z + s * at + c * side * (edge - 2),
        1.12,
        0.62,
        1.26,
        0xffdfa1,
        yaw,
        20,
      );
    }
  }
}
