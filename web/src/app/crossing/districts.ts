import type { Frustum } from "./groves";
import { upload } from "./boxes";
import type { Gpu } from "./gpu";

// Group static instances once at initialisation. Keep all geometry for
// the roof maps, then submit only groups that may enter each camera.
export function districts(data: number[]) {
  const groups = new Map<
    string,
    {
      x: number;
      z: number;
      radius: number;
      height: number;
      instances: number[];
    }
  >();
  const cell = 1536;
  for (let i = 0; i < data.length; i += 14) {
    const x = data[i]!,
      z = data[i + 2]!;
    const cx = Math.round(x / cell) * cell,
      cz = Math.round(z / cell) * cell;
    const key = cx + "," + cz;
    let group = groups.get(key);
    if (!group) {
      group = { x: cx, z: cz, radius: 0, height: 0, instances: [] };
      groups.set(key, group);
    }
    // Include the full range of traffic, flared Needle legs, terrain
    // (bounded by 360 m) and the complete diagonal of tilted parts.
    const style = data[i + 10]!;
    const travel = style === -4 ? 166 : style === -2 ? 50 : 0;
    const extent =
      0.5 * Math.hypot(data[i + 3]!, data[i + 4]!, data[i + 5]!) + travel + 1;
    group.radius = Math.max(group.radius, Math.hypot(x - cx, z - cz) + extent);
    group.height = Math.max(
      group.height,
      Math.abs(data[i + 1]!) + extent + 360,
    );
    for (let j = 0; j < 14; j++) group.instances.push(data[i + j]!);
  }
  return Array.from(groups.values());
}

type Bounds = { x: number; z: number; radius: number; height: number };
export function inView(bounds: Bounds, view: Frustum) {
  const dx = bounds.x - view.x,
    dz = bounds.z - view.z;
  const horizontal = Math.hypot(view.forwardX, view.forwardZ);
  const depth =
    dx * view.forwardX +
    dz * view.forwardZ +
    bounds.radius +
    Math.abs(view.tilt) * (bounds.height + Math.abs(view.height));
  // Both mirrored and normal passes share the same horizontal axis.
  const across = Math.abs(dx * view.forwardZ - dz * view.forwardX);
  return (
    depth >= 0 && across <= (depth * view.lensX + bounds.radius) * horizontal
  );
}

export function uploadDistricts(
  gl: WebGL2RenderingContext,
  device: Gpu,
  data: number[],
) {
  const batches = districts(data).map(({ instances, ...bounds }) => ({
    bounds,
    draw: upload(gl, device, instances),
  }));
  return (view?: Frustum, boat?: { x: number; z: number }) => {
    for (const { bounds, draw } of batches) {
      if (boat) {
        // Match the light camera bound used in the city vertex shader.
        if (
          Math.hypot(bounds.x - boat.x, bounds.z - boat.z) >
          500 + bounds.radius
        )
          continue;
      } else if (view && !inView(bounds, view)) continue;
      draw();
    }
  };
}
