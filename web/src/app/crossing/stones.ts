import type { Apply } from "./forest";
import { random, type Gpu } from "./gpu";
import { common } from "./ocean";

// The first positive band of the five metre coast field follows the
// strand. Seed each cell separately so recentering never moves a stone.
export function strand(land: Uint8Array, x: number, z: number, north = false) {
  const instances: number[] = [];
  const ix = (x + 4000) / 5,
    iz = (z + (north ? 29000 : 14000)) / (north ? 6.25 : 5);
  for (let j = Math.max(0, iz - 164); j < Math.min(4800, iz + 164); j++) {
    for (let i = Math.max(960, ix - 164); i < Math.min(3300, ix + 164); i++) {
      const index = j * 6400 + i;
      const intertidal = land[index] === 63;
      if (!intertidal && land[index] !== 65) continue;
      const a = i * 5 - 3997.5,
        b = (j + 0.5) * (north ? 6.25 : 5) - (north ? 29000 : 14000);
      const rng = random(Math.imul(index, 2654435761) >>> 0);
      const shelf =
        0.49 +
        0.26 * Math.sin(a * 0.07 + b * 0.053) +
        0.23 * Math.cos(a * 0.163 - b * 0.068);
      if (intertidal && shelf < 0.55) continue;
      if (rng() > shelf + 0.2) continue;
      const size = intertidal
        ? 1.35 + 2.48 * shelf * rng()
        : 0.45 + 1.72 * rng() * shelf;
      for (let k = 0; k < 4 + 7 * shelf; k++) {
        const radius = k === 0 ? size : size * (0.14 + 0.67 * rng());
        instances.push(a + 9 * rng() - 4.5, b + 9 * rng() - 4.5, radius, rng());
      }
    }
  }
  return new Float32Array(instances);
}

// Cache contact darkening with the instance buffer. A metre per texel
// softens small gravel shadows. Bias the footprint away from the sun.
const span = 1664;
function contacts(mask: Uint8Array, data: Float32Array, x: number, z: number) {
  mask.fill(0);
  for (let i = 0; i < data.length; i += 4) {
    const r = data[i + 2]!;
    if (r < 0.28) continue;
    const a = data[i]! - x + span / 2 - 0.5 + 0.37 * r,
      b = data[i + 1]! - z + span / 2 - 0.5 - 0.33 * r;
    const width = 0.51 + 1.67 * r;
    for (let v = Math.ceil(b - width); v <= b + width; v++) {
      for (let u = Math.ceil(a - width); u <= a + width; u++) {
        const falloff = 1 - ((u - a) ** 2 + (v - b) ** 2) / (width * width);
        const index = v * span + u;
        mask[index] = Math.max(mask[index]!, Math.min(255, r * 273) * falloff);
      }
    }
  }
}
export function stones(
  gl: WebGL2RenderingContext,
  device: Gpu,
  land: Uint8Array,
  relief: string,
  north = false,
) {
  const activate = device.program(
    relief +
      `
 layout(location=0) in vec4 rock;
 void main(){
   int i=gl_VertexID%7;
   float a=6.283185*(float(i)/7.+rock.w);
   float chip=n(rock.xy+vec2(float(i)*13.,7.));
   float shoulder=gl_VertexID<7?0.:1.;
   float radius=(1.09-.34*shoulder)*(.73+.47*chip);
   vec3 local=vec3(cos(a)*radius,mix(-1.18,.12+.48*chip,shoulder),sin(a)*radius);
   if(gl_VertexID==14)local=vec3(rock.w-.5,.57+rock.w*.34,.13);
   float scale=rock.z*(1.-smoothstep(470.,730.,length(rock.xy-eye.xz)));
   local.x*=.78+rock.w*.76;
   local.y=local.y*(.68+.56*rock.w)-.16;
   world=vec3(rock.x,bankRoot(rock.xy),rock.y)+local*scale;
   detail=vec3(local.y,rock.w,rock.z);
   gl_Position=project(world);
 }`,
    common +
      `
 in vec3 world;
 centroid in vec3 detail;
 out vec4 color;
 void main(){
   vec3 normal=normalize(cross(dFdx(world),dFdy(world)));
   if(dot(normal,eye-world)<0.)normal=-normal;
   if(world.y<0.)discard;
   float grain=n(world.xz*3.2+world.y*4.7);
   float seam=n(world.xz*1.04+world.y*.53);
   vec3 c=mix(vec3(.18,.197,.192),vec3(.43,.397,.357),detail.y);
   c*=.59+.37*grain+.34*seam;
   c*=.43+.57*smoothstep(-.12,.57,detail.x);
   c*=.58+.42*smoothstep(.02,.91,world.y);
   c*=.61+.59*max(0.,dot(normal,sun));
   color=vec4(fog(daylight(c,world),length(eye-world)),1.);
 }`,
  );
  const vao = gl.createVertexArray(),
    buffer = gl.createBuffer(),
    faces = gl.createBuffer();
  gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);
  gl.vertexAttribDivisor(0, 1);
  const indices: number[] = [];
  for (let i = 0; i < 7; i++) {
    const j = (i + 1) % 7;
    indices.push(i, i + 7, j, j, i + 7, j + 7, i + 7, 14, j + 7);
  }
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, faces);
  gl.bufferData(
    gl.ELEMENT_ARRAY_BUFFER,
    new Uint8Array(indices),
    gl.STATIC_DRAW,
  );
  gl.bindVertexArray(null);
  device.cleanup.push(() => {
    gl.deleteBuffer(buffer);
    gl.deleteBuffer(faces);
    gl.deleteVertexArray(vao);
  });
  const mask = new Uint8Array(span * span);
  const texture = device.texture(13, span, span, mask);
  let lastX = NaN,
    lastZ = NaN,
    count = 0;
  function prepare(x: number, z: number) {
    if (x < 60 || x > 13240) {
      count = 0;
      lastX = NaN;
      return;
    }
    const a = Math.round(x / 150) * 150,
      b = Math.round(z / 150) * 150;
    if (a !== lastX || b !== lastZ) {
      const data = strand(land, a, b, north);
      if (data.length) {
        contacts(mask, data, a, b);
        gl.activeTexture(gl.TEXTURE13);
        gl.bindTexture(gl.TEXTURE_2D, texture);
        gl.texSubImage2D(
          gl.TEXTURE_2D,
          0,
          0,
          0,
          span,
          span,
          gl.RED,
          gl.UNSIGNED_BYTE,
          mask,
        );
      }
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW);
      count = data.length / 4;
      lastX = a;
      lastZ = b;
    }
  }
  function draw(apply: Apply, scale: number) {
    if (!count) return;
    const u = apply(activate);
    gl.uniform1i(u.lots!, 6);
    gl.uniform1f(u.qualityStep!, scale);
    gl.bindVertexArray(vao);
    gl.drawElementsInstanced(
      gl.TRIANGLES,
      indices.length,
      gl.UNSIGNED_BYTE,
      0,
      count,
    );
    gl.bindVertexArray(null);
  }
  return {
    draw,
    prepare,
    get centerX() {
      return count ? lastX : -50000;
    },
    get centerZ() {
      return count ? lastZ : 0;
    },
  };
}
