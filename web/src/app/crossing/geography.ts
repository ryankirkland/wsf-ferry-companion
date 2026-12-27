import type { Sections } from "./sections";
import type { Point } from "./course";

const base = process.env.NEXT_PUBLIC_CROSSING_PATH || "/crossing/";
export async function geography(signal: AbortSignal) {
  const get = async (file: string) => {
    const res = await fetch(base + file, { signal });
    if (!res.ok) throw Error(file);
    return res;
  };
  const unpack = async (file: string) =>
    new Response(
      (await get(file)).body!.pipeThrough(new DecompressionStream("gzip")),
    ).arrayBuffer();
  const [data, field, streets] = await Promise.all([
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
  ]);
  if (field.byteLength !== 6400 * 4800 || streets.byteLength !== 4096 * 4096)
    throw Error("Incomplete terrain");
  return {
    ...data,
    land: new Uint8Array(field),
    streets: new Uint8Array(streets),
  };
}
