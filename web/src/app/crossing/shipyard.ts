// Cross sections are metres across the beam, above the waterline, and
// along the keel. Join adjacent sections with plated, flat-shaded faces.
type V = [number, number, number];
type Section = [number, number, number, number]; // station, half-beam, bottom, top
export const surface = {
  steel: 0,
  glass: 1,
  shell: 2,
  funnel: 3,
  flag: 4,
  name: 5,
  operator: 6,
};
export function shipyard() {
  const vertices: number[] = [];
  function quad(a: V, b: V, c: V, d: V, paint: number, kind = 0) {
    const u = b.map((p, i) => p - a[i]!),
      v = d.map((p, i) => p - a[i]!);
    const nx = u[1]! * v[2]! - u[2]! * v[1]!,
      ny = u[2]! * v[0]! - u[0]! * v[2]!,
      nz = u[0]! * v[1]! - u[1]! * v[0]!;
    const l = Math.hypot(nx, ny, nz);
    if (!l) return;
    for (const p of [a, b, c, a, c, d])
      vertices.push(
        ...p,
        nx / l,
        ny / l,
        nz / l,
        (paint >> 16) / 255,
        ((paint >> 8) & 255) / 255,
        (paint & 255) / 255,
        kind,
      );
  }
  function connect(a: V[], b: V[], color: number, kind: number) {
    for (let i = 0; i < a.length; i++) {
      const j = (i + 1) % a.length;
      quad(a[i]!, a[j]!, b[j]!, b[i]!, color, kind);
    }
  }
  function plate(
    x: number,
    y: number,
    z: number,
    width: number,
    height: number,
    length: number,
    color: number,
    kind = 0,
    topWidth = width,
    topLength = length,
    shift = 0,
  ) {
    const section = (h: number, w: number, l: number, s: number): V[] => [
      [x - w / 2, h, z + s - l / 2],
      [x - w / 2, h, z + s + l / 2],
      [x + w / 2, h, z + s + l / 2],
      [x + w / 2, h, z + s - l / 2],
    ];
    const lower = section(y - height / 2, width, length, 0),
      upper = section(y + height / 2, topWidth, topLength, shift);
    connect(lower, upper, color, kind);
    quad(lower[3]!, lower[2]!, lower[1]!, lower[0]!, color, kind);
    quad(upper[0]!, upper[1]!, upper[2]!, upper[3]!, color, kind);
  }
  function loft(stations: Section[], paint: number, flare = 0, x = 0) {
    const section = ([z, w, b, t]: Section): V[] => [
      [x - w + flare, b, z],
      [x + w - flare, b, z],
      [x + w, t, z],
      [x - w, t, z],
    ];
    const rings = stations.map(section);
    for (let i = 1; i < rings.length; i++)
      connect(rings[i - 1]!, rings[i]!, paint, 0);
    for (const ring of [rings[0]!.slice().reverse(), rings.at(-1)!])
      quad(ring[0]!, ring[1]!, ring[2]!, ring[3]!, paint);
  }
  function rod(a: V, b: V, r: number, color: number, segments = 6) {
    const dx = b[0] - a[0],
      dy = b[1] - a[1],
      dz = b[2] - a[2];
    const length = Math.hypot(dx, dy, dz),
      h = Math.hypot(dx, dz);
    const ux = h ? dz / h : 1,
      uz = h ? -dx / h : 0;
    function ring([x, y, z]: V) {
      return Array.from({ length: segments }, (_, i): V => {
        const theta = (i * 2 * Math.PI) / segments,
          c = r * Math.cos(theta),
          s = (r * Math.sin(theta)) / length;
        return [
          x + ux * c + dy * uz * s,
          y + (dz * ux - dx * uz) * s,
          z + uz * c - dy * ux * s,
        ];
      });
    }
    const base = ring(a),
      top = ring(b);
    connect(base, top, color, 0);
    for (let i = 1; i < segments - 1; i++)
      quad(top[0]!, top[i]!, top[i + 1]!, top[i + 1]!, color);
  }
  return { plate, rod, loft, quad, vertices };
}
