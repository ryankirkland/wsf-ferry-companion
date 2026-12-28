import type { Mode } from "@/lib/time/sound-time";

const directions = {
  day: [-0.745, 0.497, 0.666],
  dusk: [-0.89, 0.087, -0.449],
  night: [-0.61, 0.32, -0.72],
} as const;
export function gpu(gl: WebGL2RenderingContext, island = false, regional = "") {
  let mode: Mode = "day";
  const cleanup: Array<() => void> = [];
  const tiled = gl.getParameter(gl.MAX_TEXTURE_SIZE) < 6400;
  function program(vertex: string, fragment: string) {
    const program = gl.createProgram()!;
    cleanup.push(() => gl.deleteProgram(program));
    for (const [type, source] of [
      [gl.VERTEX_SHADER, vertex],
      [gl.FRAGMENT_SHADER, fragment],
    ] as const) {
      const s = gl.createShader(type)!;
      gl.shaderSource(
        s,
        tiled || island || regional
          ? source.replace(
              "#version 300 es",
              "#version 300 es" +
                (tiled ? "\n#define TILED_COAST" : "") +
                (island ? "\n#define EAGLE_HARBOR" : "") +
                regional,
            )
          : source,
      );
      gl.compileShader(s);
      gl.attachShader(program, s);
      gl.deleteShader(s);
    }
    gl.linkProgram(program);
    // Submit both shaders together. Defer the synchronizing link check
    // until first use so other programs and mesh generation can overlap.
    let applied: Mode | undefined;
    let uniforms: Record<string, WebGLUniformLocation> | undefined;
    return () => {
      if (!uniforms) {
        if (!gl.getProgramParameter(program, gl.LINK_STATUS))
          throw Error(
            [
              gl.getProgramInfoLog(program),
              ...(gl.getAttachedShaders(program) ?? []).map((shader) =>
                gl.getShaderInfoLog(shader),
              ),
            ].join(" "),
          );
        uniforms = {};
        const count = gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS);

        for (let i = 0; i < count; i++) {
          const name = gl.getActiveUniform(program, i)!.name;
          uniforms[name] = gl.getUniformLocation(program, name)!;
        }
      }
      gl.useProgram(program);
      if (applied !== mode) {
        applied = mode;
        if (uniforms.sun) {
          const [x, y, z] = directions[mode];
          const length = Math.hypot(x, y, z);
          gl.uniform3f(uniforms.sun, x / length, y / length, z / length);
        }
        if (uniforms.dusk) gl.uniform1i(uniforms.dusk, Number(mode === "dusk"));
        if (uniforms.night)
          gl.uniform1i(uniforms.night, Number(mode === "night"));
      }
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
  function coast(data: Uint8Array) {
    if (!tiled) {
      texture(1, 6400, 4800, data);
      return;
    }
    // One neighbor on either side of each split for linear sampling.
    // Upload strided slices directly, without a second terrain allocation.
    const target = gl.TEXTURE_2D_ARRAY,
      tex = gl.createTexture();
    cleanup.push(() => gl.deleteTexture(tex));
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(target, tex);
    gl.texStorage3D(target, 1, gl.R8, 3201, 2401, 4);
    gl.texParameteri(target, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    for (const axis of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T])
      gl.texParameteri(target, axis, gl.CLAMP_TO_EDGE);
    gl.pixelStorei(gl.UNPACK_ROW_LENGTH, 6400);
    try {
      for (let layer = 0; layer < 4; layer++)
        gl.texSubImage3D(
          target,
          0,
          0,
          0,
          layer,
          3201,
          2401,
          1,
          gl.RED,
          gl.UNSIGNED_BYTE,
          data,
          (layer % 2) * 3199 + Math.floor(layer / 2) * 2399 * 6400,
        );
    } finally {
      gl.pixelStorei(gl.UNPACK_ROW_LENGTH, 0);
    }
  }
  return {
    setLight(next: Mode) {
      mode = next;
    },
    coast,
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
