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
  const [data, field, streets, extra, harborScene] = await Promise.all([
    get("course.json").then(
      (res) =>
        res.json() as Promise<{
          points: Point[];
          sections?: Sections;
          blocks: [number, number, number, number, number, number, number][];
        }>,
    ),
    unpack("sound.gz"),
    unpack("streets.gz"),
    line.terminal === 3
      ? import("./bainbridge/blocks.json").then((m) => m.default)
      : [],
    line.terminal === 3
      ? import("./eagleHarbor").then((m) => m.eagleHarbor)
      : undefined,
  ]);
  if (field.byteLength !== 6400 * 4800 || streets.byteLength !== 4096 * 4096)
    throw Error("Incomplete terrain");
  return {
    ...data,
    harborScene,
    points,
    line,
    blocks: data.blocks.concat(extra as typeof data.blocks),
    land: new Uint8Array(field),
    streets: new Uint8Array(streets),
  };
}
