import type { boxes } from "./boxes";

// Center dolphins between Colman Dock slips 2 and 3. Keep the mapped
// envelopes, including the quarter turn of the smaller inshore float.
// The wearing strips lie along the ferry's travel in both cases.
export function centerDolphin(
  add: ReturnType<typeof boxes>["add"],
  x: number,
  z: number,
  w: number,
  d: number,
  heading: number,
) {
  const crosswise = Math.abs(Math.sin(heading)) > Math.abs(Math.cos(heading));
  const angle = crosswise ? heading + Math.PI / 2 : heading;
  const c = Math.cos(angle),
    s = Math.sin(angle);
  const length = crosswise ? d : w,
    width = crosswise ? w : d;
  function part(
    u: number,
    v: number,
    y: number,
    l: number,
    b: number,
    h: number,
    paint: number,
  ) {
    add(x + c * u - s * v, y, z + s * u + c * v, l, h, b, paint, angle);
  }
  const steel = 0x545f5e,
    concrete = 0x9b9689,
    rubber = 0x242a2b;
  part(0, 0, 0.64, length - 1.06, width - 1.62, 2.74, 0x565651);
  // Narrow expansion joints, inset hatches and steel perimeter edging.
  const panels = Math.round(length / 3.2),
    pitch = (length - 1.06) / panels;
  for (let i = 0; i < panels; i++) {
    const u = (i + 0.5 - panels / 2) * pitch;
    part(
      u,
      0,
      2.08,
      pitch - 0.045,
      width - 1.62,
      0.16,
      i % 3 ? concrete : 0x939186,
    );
    if (i === 1 || i === panels - 2) {
      for (const side of [-1, 1]) {
        const v = side * (width * 0.5 - 2.31);
        part(u, v, 2.196, 1.14, 1.14, 0.088, steel);
        part(u, v, 2.25, 0.91, 0.91, 0.046, 0x85877e);
      }
    }
  }
  for (const side of [-1, 1]) {
    const outer = side * (width / 2 - 0.79);
    part(0, outer, 2.17, length - 0.85, 0.24, 0.26, steel);
    part(0, outer + 0.21 * side, 1.27, length - 0.79, 0.46, 2.67, 0x493e34);
    const count = Math.ceil((length - 1) / 0.68);
    const step = (length - 1) / count;
    for (let j = 0; j < count; j++) {
      const u = (j + 0.5 - count / 2) * step;
      part(
        u,
        outer + 0.58 * side,
        1.32,
        step - 0.048,
        0.34,
        3.21,
        j % 4 ? rubber : 0x393a36,
      );
      part(u, outer + 0.58 * side, 2.96, step - 0.033, 0.39, 0.11, 0x928874);
    }
    const end = side * (length / 2 - 0.53);
    part(end, 0, 1.38, 0.71, width - 1.58, 2.28, 0x544c45);
    part(end, 0, 2.56, 0.82, width - 1.52, 0.16, 0xbbb7a6);
    for (const k of [-1, 1]) {
      const u = end - side * 0.89,
        v = k * (width / 2 - 1.66);
      part(u, v, 2.42, 1.2, 1.24, 0.57, steel);
      part(u, v, 3.26, 0.76, 0.76, 1.52, rubber);
      part(u, v, 4.02, 0.81, 0.81, 0.22, 0xdab253);
      part(u, v, 4.19, 0.89, 0.89, 0.14, 0xaaa89c);
    }
  }
}
