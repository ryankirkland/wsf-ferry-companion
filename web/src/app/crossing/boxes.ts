import type { Gpu } from "./gpu";
export function boxes() {
  const data: number[] = [];
  function add(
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
    );
  }
  return { add, data };
}
export function upload(
  gl: WebGL2RenderingContext,
  device: Gpu,
  data: number[],
) {
  const vao = gl.createVertexArray(),
    buffer = gl.createBuffer();
  gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW);
  for (let i = 0; i < 4; i++) {
    gl.vertexAttribPointer(i, 3, gl.FLOAT, false, 48, i * 12);
    gl.enableVertexAttribArray(i);
    gl.vertexAttribDivisor(i, 1);
  }
  gl.bindVertexArray(null);
  device.cleanup.push(() => {
    gl.deleteVertexArray(vao);
    gl.deleteBuffer(buffer);
  });
  return () => {
    gl.bindVertexArray(vao);
    gl.drawArraysInstanced(gl.TRIANGLES, 0, 36, data.length / 12);
    gl.bindVertexArray(null);
  };
}
