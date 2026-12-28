import { houseSize } from "./shoreHomes";
import { random, type Gpu } from "./gpu";

// Bake branch coverage and local illumination once. Each column holds a
// separate tree, with the crown at the top of the canvas.
export const canopyColumns = 15;
export function canopy(gl: WebGL2RenderingContext, device: Gpu) {
  const rand = random(731);
  const canvas = document.createElement("canvas");
  canvas.width = 256 * canopyColumns;
  canvas.height = 512;
  const ctx = canvas.getContext("2d")!;
  function branch(x: number, y: number, u: number, v: number, w: number) {
    ctx.strokeStyle = "#413933";
    ctx.lineWidth = w;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(u, v);
    ctx.stroke();
  }
  function spray(x: number, y: number, r: number, light: number) {
    for (let j = 0; j < 15; j++) {
      const a = rand() * 6.283,
        b = Math.sqrt(rand()) * r;
      const tone = Math.max(
        0,
        Math.min(
          240,
          Math.floor((light * (0.6 + rand() * 0.65) - Math.sin(a) * 25) / 16) *
            16,
        ),
      );
      ctx.fillStyle = "rgb(" + tone + "," + tone + "," + tone + ")";
      const size = r * (0.09 + 0.31 * rand());
      ctx.fillRect(
        x + b * Math.cos(a),
        y + b * Math.sin(a) * 0.79,
        size,
        size * 0.81,
      );
    }
  }
  // On older shoreline trees, the live crown starts well above
  // the ground. Model missing whorls and separate hanging tips.
  function mature(i: number) {
    const top = i === 8 ? 58 : 16,
      foot = i === 10 ? 395 : 312;
    const stem = (y: number) => 128 + (i - 9.5) * 14 * (1 - y / 512) ** 2;
    let y = top;
    while (y < 512) {
      const next = Math.min(512, y + 10 + rand() * 9);
      branch(stem(y), y, stem(next), next, 2 + y * 0.013);
      if (y < foot) {
        for (const sign of [-1, 1]) {
          if (rand() < (i === 10 ? 0.08 : 0.2)) continue;
          const age = (y - top) / (foot - top);
          const span =
            (i === 8 ? 48 : 14) + Math.pow(age, 0.54) * (i === 8 ? 56 : 89);
          const reach =
            sign *
            span *
            (0.59 + 0.41 * rand()) *
            (i === 11 && sign === 1 ? 0.56 : 1);
          const drop = span * (0.5 * rand() - 0.27 + (i === 10 ? 0.24 : 0));
          const light = 84 + rand() * 84;
          let x = stem(y),
            v = y;
          for (let j = 1; j <= 8; j++) {
            const t = j / 8,
              u = stem(y) + t * reach,
              b = y + drop * t + span * 0.12 * Math.sin(t * Math.PI);
            branch(x, v, u, b, 2.9 - 1.6 * t);
            const tip = b + span * (0.04 + rand() * 0.23);
            branch(u, b, u + reach * 0.065, tip, 1.2);
            spray(u, b, 6 + rand() * 7, light + 26);
            spray(u + reach * 0.065, tip, 5 + rand() * 6, light - 21);
            x = u;
            v = b;
          }
        }
      } else if (rand() < 0.36)
        branch(stem(y), y, stem(y) + rand() * 44 - 22, y - 9, 2);
      y = next;
    }
  }
  for (let i = 0; i < canopyColumns; i++) {
    ctx.save();
    ctx.translate(256 * i, 0);
    ctx.beginPath();
    ctx.rect(4, 4, 248, 508);
    ctx.clip();
    if (i >= 12) {
      // Low shoreline thickets grow from several stems. Separate sprays
      // overlap down to ground level, leaving gaps between their tips.
      for (let j = 0; j < 23; j++) {
        const x = 31 + rand() * 193;
        const y =
          453 -
          (0.38 + 0.62 * rand()) *
            (368 - 1.95 * Math.abs(x - (i - 12) * 45 - 81));
        const root = 128 + (x - 128) * 0.58;
        branch(root, 512, x, y, 3);
        for (let k = 0; k < 36; k++) {
          const t = rand();
          const light = 48 + 65 * rand() + t * 71;
          spray(
            root + (x - root) * t + rand() * 39 - 20,
            501 + (y - 501) * t,
            12 + rand() * 15,
            light,
          );
        }
      }
      ctx.restore();
      continue;
    }
    if (i >= 8) {
      mature(i);
      ctx.restore();
      continue;
    }
    const broad = i >= 5;
    branch(128, 512, 128, broad ? 211 : 92, broad ? 8 : 6);
    if (broad) {
      ctx.translate(128, 512);
      ctx.scale(0.49, 0.82);
      ctx.translate(-128, -512);
      // Bend outer branches back inside the sprite before adding
      // leaves. Hard clipping at the atlas border squares off crowns.
      const limb = (a: number) => {
        const r = Math.abs(a - 128);
        return (
          128 +
          Math.sign(a - 128) *
            (r < 140 ? r : 140 + 62 * Math.tanh((r - 140) / 62))
        );
      };
      const tip = (a: number) =>
        a > 44 ? a : 44 + 76 * Math.tanh((a - 44) / 76);
      function fork(
        x: number,
        y: number,
        angle: number,
        len: number,
        level: number,
      ) {
        const u = x + Math.sin(angle) * len,
          v = y - Math.cos(angle) * len;
        branch(limb(x), tip(y), limb(u), tip(v), level + 1);
        if (level > 0) {
          for (const sign of [-1, 1])
            fork(
              u,
              v,
              angle * 0.75 + sign * (0.16 + rand() * 0.75),
              len * (0.58 + 0.23 * rand()),
              level - 1,
            );
        } else {
          const light = 87 + rand() * 85 + (0.5 - v / 360) * 62;
          for (let j = 0; j < 8; j++)
            spray(
              limb(u) + rand() * 35 - 18,
              tip(v) + rand() * 56 - 28,
              12 + rand() * 13,
              light,
            );
        }
      }
      for (let j = 0; j < 8; j++)
        fork(128, 349 - j * 14, (rand() - 0.5) * 1.5, 61 + rand() * 23, 5);
    } else {
      branch(128, 240, 128, 9, 2);
      for (let j = 0; j < 185; j++) {
        const y = 10 + rand() * (406 - i * 18),
          span = Math.pow(y / 425, 0.67 + i * 0.09) * (69 + rand() * 55);
        const dx = Math.cos(j * 2.4) * span;
        const dy = (rand() * 0.51 - 0.24 + i * 0.072) * span;
        branch(128, y, 128 + dx, y + dy, 1.6);
        const light = 64 + rand() * 98;
        for (let t = 0.04; t < 1; t += 0.077)
          spray(
            128 + dx * t,
            y + dy * t + Math.sin(t * 3.14) * span * 0.087,
            3 + Math.sqrt(span) * 1.03,
            light + t * 35,
          );
      }
    }
    ctx.restore();
  }
  const texture = gl.createTexture();
  gl.activeTexture(gl.TEXTURE5);
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, canvas);
  gl.generateMipmap(gl.TEXTURE_2D);
  device.cleanup.push(() => gl.deleteTexture(texture));
}

// Eight metres per texel over the mapped waterfront. Clear nearby trees
// from the footprint and leave a wider, irregular fringe of low shrubs.
export function clearings(
  device: Gpu,
  blocks: number[][],
  regional = false,
  western?: number[][],
  north = false,
) {
  // Match parcelUV in forest.ts. Keep the atlas size fixed on mobile.
  const origin = north ? 28500 : western ? 8750 : 12000;
  const step = north ? 16 : 8;
  const mask = new Uint8Array(4096 * 2048);
  for (const block of western ? blocks.concat(western) : blocks) {
    const [x = 0, z = 0, w = 0, d = 0, , pier, angle = 0] = block;
    if (pier) continue;
    // The residential blocks include yard space. Leave the actual
    // roof and porch clear, allowing trees along the property edges.
    const home =
      regional || (western && (z < -24000 || z > 4400))
        ? w * d < 450 && (block[4] ?? 0) < 10
        : x > 800 && x < 12500 && !(x > 7100 && z < -4500 && w * d > 580);
    const { width, depthSize } = home
      ? houseSize(x, z, w, d)
      : { width: w, depthSize: d };
    const halfWidth = width * 0.5 + (home ? 1 : 0);
    const halfDepth = depthSize * 0.5 + (home ? 2.2 : 0);
    const feather = home
      ? step - 1 + 2 * Math.sin(x * 0.037 + z * 0.043) ** 2
      : 24;
    const r = Math.hypot(w, d) * 0.5 + 25;
    for (
      let j = Math.floor((z + origin - r) / step);
      j <= (z + origin + r) / step;
      j++
    )
      for (
        let i = Math.floor((x + 4000 - r) / 8);
        i <= (x + 4000 + r) / 8;
        i++
      ) {
        if (i < 0 || j < 0 || i >= 4096 || j >= 2048) continue;
        const u = i * 8 + 4 - 4000 - x,
          v = (j + 0.5) * step - origin - z;
        const c = Math.cos(angle),
          s = Math.sin(angle);
        const gap = Math.max(
          Math.abs(u * c + v * s) - halfWidth,
          Math.abs(v * c - u * s) - halfDepth,
        );
        const index = j * 4096 + i;
        mask[index] = Math.max(
          mask[index]!,
          Math.min(255, (feather - gap) * (home ? 36 : 15)),
        );
      }
  }
  device.texture(6, 4096, 2048, mask);
}
