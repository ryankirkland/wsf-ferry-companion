import { berth, waterfront } from "./regionalPorts";
import type { boxes } from "./boxes";
import type { Port } from "./passengerRoutes";
import { frame } from "./slip";
// Reproject the mapped neighborhood about the shared WSF ramp into
// Seattle metres. The Kingston catamaran ties up south of the ramp.
export async function westernDock(
  port: Port,
  get: (path: string) => Promise<Response>,
) {
  const king = port === "kingston";
  const [ox, oz, mx] = king
    ? ([7921.93, -1441.52, 74776] as const)
    : ([8551.06, -1217.94, 75178] as const);
  const ramp = king
    ? berth([9817, -25902], [9959, -25816], 210, 12)
    : berth([9716.51, 5451.62], [9821, 5324], 155, 20);
  const dock = berth([9749, -25791], [9783, -25674], 46, 12);
  const data = (await (
    await get(king ? "ed-king.json" : "f-v-s.json")
  ).json()) as {
    blocks: Parameters<typeof waterfront>[2];
    floats: Parameters<typeof waterfront>[3];
  };
  const X = (x: number) => ramp.x + ((x - ox) * 75250) / mx,
    Z = (z: number) => ramp.z + z - oz;
  const near = ([x, z]: number[]) => Math.hypot(x! - ox, z! - oz) < 1030;
  const blocks: typeof data.blocks = data.blocks
    .filter(near)
    .map(([x, z, ...rest]) => [X(x), Z(z), ...rest]);
  const floats: typeof data.floats = data.floats
    .filter(near)
    .map(([x, z, a, b]) => [X(x), Z(z), X(a), Z(b)]);
  const defines =
    "\n#define WESTERN_RAMP vec2(" +
    ramp.x.toFixed(2) +
    "," +
    ramp.z.toFixed(2) +
    ")" +
    "\n#define WESTERN_AXIS vec2(" +
    ramp.c.toFixed(7) +
    "," +
    ramp.s.toFixed(7) +
    ")" +
    "\n#define WESTERN_REACH " +
    ramp.reach.toFixed(1);
  function build(district: ReturnType<typeof boxes>) {
    waterfront(district, [ramp], blocks, floats, king ? dock : undefined);
    if (!king) return;
    const place = frame(
      district.anchored(dock.x, dock.z),
      dock.x,
      dock.z,
      dock.angle,
    );
    place(7, 1.04, 11, 56, 1.15, 8, 0x838789);
    // Trestle runs landward along the boarding float axis.
    place(-124, 1.42, 11, 208, 0.68, 5.5, 0x9c9b8b);
    for (const v of [8.4, 13.6]) {
      for (let i = -22; i >= -226; i -= 3) {
        place(i, 2.3, v, 0.095, 1.2, 0.095, 0xe6e4d9);
        if ((i + 22) % 9 === 0) place(i, 0.17, v, 0.69, 2.72, 0.69, 0x55473e);
      }
      for (const h of [2.2, 2.88]) place(-124, h, v, 208, 0.08, 0.09, 0xc9cdca);
    }
    for (let i = -18; i <= 32; i += 5) {
      place(i, 0.45, 7.2, 0.7, 4.1, 0.73, 0x303439);
      place(i, 1.11, 14, 0.87, 6.4, 0.87, 0x595049);
      place(i, 3.2, 13, 0.13, 3.4, 0.13, 0xe4ded0);
    }
    place(7, 4.94, 12, 54, 0.31, 5.2, 0x425559);
    for (const v of [10, 14]) {
      place(7, 4.66, v, 54, 0.32, 0.25, 0xccc8b8);
      for (let u = -18; u <= 32; u += 5)
        place(u, 3.24, v, 0.18, 3.3, 0.19, 0x9aa8a9);
    }
  }
  return { defines, blocks, build };
}
