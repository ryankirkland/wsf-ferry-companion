import type { Sections } from "./sections";
import type { Point } from "./course";
import type { CrossingRoute } from "./routes";
const base = process.env.NEXT_PUBLIC_CROSSING_PATH || "/crossing/";
export async function geography(
  signal: AbortSignal,
  points: Point[],
  line: CrossingRoute,
) {
  const get = async (file: string) => {
    const res = await fetch(base + file, { signal });
    if (!res.ok) throw Error(file);
    return res;
  };
  const unpack = async (file: string) =>
    new Response(
      (await get(file)).body!.pipeThrough(new DecompressionStream("gzip")),
    ).arrayBuffer();
  const region = line.region;
  const regionalStreets = async () => {
    const maps = await Promise.all(
      [points[0]!, points.at(-1)!].map(([x, z]) =>
        unpack("roads-" + Math.round(x) + "-" + Math.round(z) + ".gz"),
      ),
    );
    const combined = new Uint8Array(1024 * 2048);
    maps.forEach((map, i) => {
      if (map.byteLength !== 1024 * 1024) throw Error("Incomplete street map");
      combined.set(new Uint8Array(map), i * map.byteLength);
    });
    return combined.buffer;
  };
  const [
    data,
    field,
    streets,
    extra,
    harborScene,
    regional,
    passenger,
    western,
  ] = await Promise.all([
    get(region ? region.region + ".json" : "course.json").then(
      (res) =>
        res.json() as Promise<{
          floats?: [number, number, number, number][];
          sections?: Sections;
          blocks: [number, number, number, number, number, number, number][];
        }>,
    ),
    unpack(
      region
        ? region.region + ".gz"
        : line.fast === "kingston"
          ? "north-sound.gz"
          : "sound.gz",
    ),
    region ? regionalStreets() : unpack("streets.gz"),
    line.terminal === 3
      ? import("./bainbridge/blocks.json").then((m) => m.default)
      : line.terminal === 4
        ? import("./portOrchardHomes.json").then((m) => m.default)
        : [],
    line.terminal === 3
      ? import("./eagleHarbor").then((m) => m.eagleHarbor)
      : undefined,
    region ? import("./regionalPorts") : undefined,
    line.fast ? import("./catamaran").then((m) => m.catamaran) : undefined,
    line.fast && line.fast !== "bremerton"
      ? import("./westernDock").then((m) => m.westernDock(line.fast!, get))
      : undefined,
  ]);
  if (
    field.byteLength !== 6400 * 4800 ||
    streets.byteLength !== (region ? 1024 * 2048 : 4096 * 4096)
  )
    throw Error("Incomplete terrain");
  return {
    ...data,
    harborScene,
    passenger,
    western,
    ports:
      regional && region
        ? regional.ports(region, points, data.blocks, data.floats ?? [])
        : undefined,
    points,
    line,
    blocks: data.blocks.concat(extra as typeof data.blocks),
    land: new Uint8Array(field),
    streets: new Uint8Array(streets),
  };
}
