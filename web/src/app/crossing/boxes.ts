import type { Gpu } from "./gpu";
const stride = 14;
export function boxes() {
  const data: number[] = [];
  // All attached parts of a structure must sample the same terrain
  // elevation, even when their own centers lie down the slope.
  function anchored(anchorX?: number, anchorZ?: number) {
    return function add(
      x: number,
      y: number,
      z: number,
      w: number,
      h: number,
      d: number,
      hex: number,
      angle = 0,
      taper = 0,
      roof = 0,
    ) {
      data.push(
        x,
        y,
        z,
        w,
        h,
        d,
        (hex >> 16) / 255,
        ((hex >> 8) & 255) / 255,
        (hex & 255) / 255,
        angle,
        taper,
        roof,
        anchorX ?? x,
        anchorZ ?? z,
      );
    };
  }
  return { add: anchored(), anchored, data };
}
export function upload(
  gl: WebGL2RenderingContext,
  device: Gpu,
  data: number[],
  mode: "boxes" | "triangles" = "boxes",
) {
  const vao = gl.createVertexArray(),
    buffer = gl.createBuffer();
  gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW);
  for (let i = 0; i < 5; i++) {
    gl.vertexAttribPointer(
      i,
      i === 4 ? 2 : 3,
      gl.FLOAT,
      false,
      stride * 4,
      i * 12,
    );
    gl.enableVertexAttribArray(i);
    gl.vertexAttribDivisor(i, mode === "boxes" ? 1 : 0);
  }
  gl.bindVertexArray(null);
  device.cleanup.push(() => {
    gl.deleteVertexArray(vao);
    gl.deleteBuffer(buffer);
  });
  return () => {
    gl.bindVertexArray(vao);
    if (mode === "triangles")
      gl.drawArrays(gl.TRIANGLES, 0, data.length / stride);
    else gl.drawArraysInstanced(gl.TRIANGLES, 0, 36, data.length / stride);
    gl.bindVertexArray(null);
  };
}
