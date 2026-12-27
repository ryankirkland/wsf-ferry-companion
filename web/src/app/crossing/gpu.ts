export function gpu(gl: WebGL2RenderingContext) {
  const cleanup: Array<() => void> = [];
  function program(vertex: string, fragment: string) {
    const program = gl.createProgram()!;
    cleanup.push(() => gl.deleteProgram(program));
    for (const [type, source] of [
      [gl.VERTEX_SHADER, vertex],
      [gl.FRAGMENT_SHADER, fragment],
    ] as const) {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, source);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS))
        throw Error(gl.getShaderInfoLog(s) ?? "shader");
      gl.attachShader(program, s);
      gl.deleteShader(s);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS))
      throw Error(gl.getProgramInfoLog(program) ?? "link");
    const uniforms: Record<string, WebGLUniformLocation> = {};
    for (
      let i = 0;
      i < gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS);
      i++
    ) {
      const name = gl.getActiveUniform(program, i)!.name;
      uniforms[name] = gl.getUniformLocation(program, name)!;
    }
    return () => {
      gl.useProgram(program);
      return uniforms;
    };
  }
  function texture(
    unit: number,
    w: number,
    h: number,
    data: Uint8Array | null,
  ) {
    const tex = gl.createTexture()!;
    cleanup.push(() => gl.deleteTexture(tex));
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      data ? gl.R8 : gl.RGBA8,
      w,
      h,
      0,
      data ? gl.RED : gl.RGBA,
      gl.UNSIGNED_BYTE,
      data,
    );
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    for (const axis of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T])
      gl.texParameteri(
        gl.TEXTURE_2D,
        axis,
        unit ? gl.CLAMP_TO_EDGE : gl.REPEAT,
      );
    return tex;
  }
  return {
    program,
    texture,
    cleanup,
    dispose: () => cleanup.forEach((f) => f()),
  };
}
export type Gpu = ReturnType<typeof gpu>;
export function random(seed: number) {
  return () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
}
