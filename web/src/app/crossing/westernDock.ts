import { berth, waterfront } from "./regionalPorts";
import type { boxes } from "./boxes";
import type { Port } from "./passengerRoutes";
import { kingstonPier } from "./kingstonPier";
import tracks from "./fastTracks.json";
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
  const dock = berth(
    tracks.kingston[0] as [number, number],
    tracks.kingston[1] as [number, number],
    46,
    12,
  );
  const [chart, streets] = await Promise.all([
    get(king ? "ed-king.json" : "f-v-s.json").then((r) => r.json()),
    get("roads-" + Math.round(ox) + "-" + Math.round(oz) + ".gz").then(
      async (r) => {
        const pixels = await new Response(
          r.body!.pipeThrough(new DecompressionStream("gzip")),
        ).arrayBuffer();
        if (pixels.byteLength !== 1024 * 1024)
          throw Error("Incomplete western road map");
        return new Uint8Array(pixels);
      },
    ),
  ]);
  const data = chart as {
    blocks: Parameters<typeof waterfront>[2];
    floats: Parameters<typeof waterfront>[3];
  };
  const X = (x: number) => ramp.x + ((x - ox) * 75250) / mx,
    Z = (z: number) => ramp.z + z - oz;
  const near = ([x, z]: number[]) => Math.hypot(x! - ox, z! - oz) < 1030;
  const blocks: typeof data.blocks = data.blocks
    .filter(near)
    .map(([x, z, w, d, h, pier, angle]) => {
      const east = X(x),
        south = Z(z);
      // The unmeasured residential parcels above the Southworth lot
      // include front yards. Keep the canopy exclusion and house in sync.
      const yard =
        !king &&
        !pier &&
        !h &&
        w * d < 450 &&
        Math.abs(east - ramp.x + 163) < 130 &&
        Math.abs(south - ramp.z - 213) < 16;
      const setback = yard ? 2.35 * Math.sin(x * 0.21 + z * 0.39) : 0;
      return [east, south + setback, w, d, h, pier, angle];
    });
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
    ramp.reach.toFixed(1) +
    "\n#define WESTERN_SCALE " +
    (mx / 75250).toFixed(7) +
    (king ? "" : "\n#define SOUTHWORTH WESTERN_RAMP");
  function build(district: ReturnType<typeof boxes>) {
    waterfront(
      district,
      [{ ...ramp, bowLoading: !king }],
      blocks,
      floats,
      king ? dock : undefined,
    );
    if (king) kingstonPier(district, dock);
  }
  return { defines, blocks, build, streets };
}
