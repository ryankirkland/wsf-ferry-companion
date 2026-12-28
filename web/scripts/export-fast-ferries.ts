// Offline GLB export. Keep the browser's ten-float shipyard layout out
// of the interchange format, where vertex colours are linear RGB.
import { mkdirSync, writeFileSync, copyFileSync } from "node:fs";
import { join } from "node:path";
import { fastFerryMesh } from "../src/app/crossing/fastFleet";
import { fastFerries } from "../src/lib/data/fast-ferries";

function linear(c: number) {
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

function glb(name: string, vertices: number[]) {
  const count = vertices.length / 10;
  const bytes = Buffer.alloc(count * 36);
  const min = [Infinity, Infinity, Infinity],
    max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < count; i++) {
    for (let j = 0; j < 9; j++) {
      const value = vertices[i * 10 + j]!;
      bytes.writeFloatLE(j < 6 ? value : linear(value), i * 36 + j * 4);
      if (j < 3) {
        min[j] = Math.min(min[j]!, Math.fround(value));
        max[j] = Math.max(max[j]!, Math.fround(value));
      }
    }
  }
  const json = JSON.stringify({
    asset: { version: "2.0" },
    scene: 0,
    scenes: [{ nodes: [0] }],
    nodes: [{ name, mesh: 0 }],
    meshes: [
      { name, primitives: [{ attributes: { POSITION: 0, NORMAL: 1, COLOR_0: 2 }, material: 0 }] },
    ],
    materials: [
      { doubleSided: true, pbrMetallicRoughness: { metallicFactor: 0.08, roughnessFactor: 0.52 } },
    ],
    buffers: [{ byteLength: bytes.length }],
    bufferViews: [{ buffer: 0, byteLength: bytes.length, byteStride: 36, target: 34962 }],
    accessors: [0, 12, 24].map((byteOffset) => ({
      bufferView: 0,
      byteOffset,
      componentType: 5126,
      count,
      type: "VEC3",
      ...(byteOffset === 0 ? { min, max } : {}),
    })),
  });
  const metadata = Buffer.from(json + " ".repeat((4 - (Buffer.byteLength(json) % 4)) % 4));
  const header = Buffer.alloc(20);
  header.write("glTF");
  header.writeUInt32LE(2, 4);
  header.writeUInt32LE(28 + metadata.length + bytes.length, 8);
  header.writeUInt32LE(metadata.length, 12);
  header.write("JSON", 16);
  const binary = Buffer.alloc(8);
  binary.writeUInt32LE(bytes.length);
  binary.write("BIN", 4);
  return Buffer.concat([header, metadata, binary, bytes]);
}

const out = process.argv[2];
if (!out) throw new Error("Pass an output directory");
mkdirSync(join(out, "kitsap"), { recursive: true });
for (const boat of fastFerries) {
  writeFileSync(join(out, boat.slug + ".glb"), glb(boat.name, fastFerryMesh(boat)));
  copyFileSync(join("public", boat.profile), join(out, boat.profile));
}
writeFileSync(join(out, "fleet.json"), JSON.stringify(fastFerries, null, 2) + "\n");
