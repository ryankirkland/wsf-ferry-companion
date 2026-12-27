// Test entire groups of tree origins before issuing vertex work. The
// reflection camera reverses pitch, so include both signs of elevation.
// All distances use the same metres as the terrain and camera.
export const groveSize = 16;
export type Frustum = {
  x: number;
  z: number;
  height: number;
  forwardX: number;
  forwardZ: number;
  tilt: number;
  lensX: number;
  lensY: number;
};

export function visibleGroves(
  output: Float32Array,
  side: number,
  step: number,
  originX: number,
  originZ: number,
  view?: Frustum,
) {
  let count = 0;
  const span = step * groveSize;
  // A half diagonal, plus the existing shader's maximum crown reach.
  const radius = span * Math.SQRT1_2 + 175;
  const horizontal = view ? Math.hypot(view.forwardX, view.forwardZ) : 0;
  for (let j = 0; j < side; j += groveSize)
    for (let i = 0; i < side; i += groveSize) {
      if (view) {
        const dx = originX + i * step + span * 0.5 - view.x;
        const dz = originZ + j * step + span * 0.5 - view.z;
        const axial = dx * view.forwardX + dz * view.forwardZ;
        const depth =
          axial + radius + Math.abs(view.tilt) * (500 + view.height);
        if (depth < 0) continue;
        const across = Math.abs(dx * view.forwardZ - dz * view.forwardX);
        if (across > (view.lensX * depth + radius) * horizontal) continue;
        // A column of trees from the shore up to a generous upper bound
        // on terrain plus tree height. Never cull the sun's shadow pass.
        if (horizontal > 0.001) {
          const vertical = Math.abs((axial * view.tilt) / horizontal);
          if (
            vertical >
            depth * view.lensY + radius + horizontal * (500 + view.height)
          )
            continue;
        }
      }
      output[2 * count] = i;
      output[2 * count + 1] = j;
      count++;
    }
  return count;
}
