// Compact in place. Hash collisions only cost a missed reuse. Compare
// every attribute as bits so even signed zeros and material seams survive.
export function indexMesh(mesh: Float32Array) {
  const words = new Uint32Array(mesh.buffer, mesh.byteOffset, mesh.length);
  const indices = new Uint32Array(mesh.length / 10);
  const table = new Int32Array(65536).fill(-1);
  let size = 0;
  for (let i = 0; i < indices.length; i++) {
    const src = i * 10;
    let hash = 0;
    for (let j = 0; j < 3; j++)
      hash = Math.imul(hash ^ words[src + j]!, 0x9e3779b1);
    const key = hash >>> 16;
    let index = table[key]!;
    if (index >= 0) {
      for (let j = 0; j < 10; j++)
        if (words[index * 10 + j] !== words[src + j]) {
          index = -1;
          break;
        }
    }
    if (index < 0) {
      index = size++;
      table[key] = index;
      if (index !== i)
        for (let j = 0; j < 10; j++) words[index * 10 + j] = words[src + j]!;
    }
    indices[i] = index;
  }
  return { vertices: mesh.subarray(0, size * 10), indices };
}
