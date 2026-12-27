import { expect, it } from "vitest";
import { pacing } from "@/app/crossing/pacing";
import { indexMesh } from "@/app/crossing/indexed";
it("reuses only bit-identical vertices, preserving ordering and seams", () => {
  const mesh = new Float32Array(60);
  mesh[10] = -0;
  mesh[29] = 1;
  mesh[39] = 1;
  mesh[45] = 1;
  const original = new Uint32Array(mesh.buffer.slice(0));
  const { indices, vertices } = indexMesh(mesh);
  expect(vertices.length).toBeLessThan(mesh.length);
  const words = new Uint32Array(
    vertices.buffer,
    vertices.byteOffset,
    vertices.length,
  );
  for (let i = 0; i < original.length; i++)
    expect(words[indices[Math.floor(i / 10)]! * 10 + (i % 10)]).toBe(
      original[i],
    );
});
it("limits cadence before lowering resolution and restores pixels with headroom", () => {
  const pace = pacing();
  function sample(n: number, ms: number) {
    for (let i = 0; i < n; i++) pace.sample(ms);
  }
  sample(95, 25);
  expect(pace.fps).toBe(30);
  expect(pace.scale).toBe(1);
  sample(90, 49);
  expect(pace.scale).toBeCloseTo(0.88);
  sample(810, 33);
  expect(pace.scale).toBe(1);
  sample(450, 33);
  expect(pace.fps).toBe(60);
});
it("keeps a healthy high refresh display near 60 fps", () => {
  const pace = pacing();
  let last = 0,
    frames = 0;
  for (let i = 0; i < 1440; i++) {
    const now = (i * 1000) / 144;
    if (!pace.due(now, i === 0)) continue;
    pace.sample(now - last);
    last = now;
    frames++;
  }
  expect(frames).toBe(600);
});
