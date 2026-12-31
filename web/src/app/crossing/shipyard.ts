// Cross sections are metres across the beam, above the waterline, and
// along the keel. Join adjacent sections with plated, flat-shaded faces.
type V = [number, number, number];
type Section = [number, number, number, number]; // station, half-beam, bottom, top
export const surface = {
  boardingGate: -1,
  steel: 0,
  glass: 1,
  shell: 2,
  funnel: 3,
  flag: 4,
  name: 5,
  operator: 6,
  enamel: 7,
  clearcoat: 8,
  deck: 9,
  windshield: 10,
  mesh: 11,
  port: 12,
  apron: 13,
  roof: 14,
  watch: 15,
  handset: 16,
  leftLeg: 17,
  rightLeg: 18,
  fixture: 19,
  sleeve: 20,
  radio: 21,
  tinted: 22,
  commuter: 23,
  cabGlass: 24,
  freeArm: 25,
  // Larger vertex tags encode the index into the waiting passenger list.
  person: 26,
};
export function shipyard(people: number[] = []) {
  const vertices: number[] = [];
  function point(p: V, normal: V, paint: number, kind: number) {
    vertices.push(
      ...p,
      ...normal,
      (paint >> 16) / 255,
      ((paint >> 8) & 255) / 255,
      (paint & 255) / 255,
      kind,
    );
  }
  function unit(x: number, y: number, z: number): V {
    const length = Math.hypot(x, y, z) || 1;
    return [x / length, y / length, z / length];
  }
  function quad(a: V, b: V, c: V, d: V, paint: number, kind = 0) {
    const u = b.map((p, i) => p - a[i]!),
      v = d.map((p, i) => p - a[i]!);
    const nx = u[1]! * v[2]! - u[2]! * v[1]!,
      ny = u[2]! * v[0]! - u[0]! * v[2]!,
      nz = u[0]! * v[1]! - u[1]! * v[0]!;
    const l = Math.hypot(nx, ny, nz);
    if (!l) return;
    const normal: V = [nx / l, ny / l, nz / l];
    for (const p of [a, b, c, a, c, d]) point(p, normal, paint, kind);
  }
  function skin(rings: V[][], paint: number, kind: number) {
    // Derivatives along and across the profile give each shared vertex
    // a continuous highlight, including across the wrap of the ring.
    const normals = rings.map((ring, i) =>
      ring.map((p, j) => {
        const next = ring[(j + 1) % ring.length]!,
          prev = ring[(j + ring.length - 1) % ring.length]!;
        const above = rings[i + 1]?.[j] ?? p,
          below = rings[i - 1]?.[j] ?? p;
        const ax = next[0] - prev[0],
          ay = next[1] - prev[1],
          az = next[2] - prev[2];
        const bx = above[0] - below[0],
          by = above[1] - below[1],
          bz = above[2] - below[2];
        return unit(ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx);
      }),
    );
    function emit(i: number, j: number) {
      point(rings[i]![j]!, normals[i]![j]!, paint, kind);
    }
    for (let i = 1; i < rings.length; i++) {
      const count = rings[i]!.length;
      for (let j = 0; j < count; j++) {
        const k = (j + 1) % count;
        emit(i - 1, j);
        emit(i - 1, k);
        emit(i, k);
        emit(i - 1, j);
        emit(i, k);
        emit(i, j);
      }
    }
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
  function loft(
    stations: Section[],
    paint: number,
    flare = 0,
    x = 0,
    kind = 0,
    endKind = 0,
  ) {
    const section = ([z, w, b, t]: Section): V[] => [
      [x - w + flare, b, z],
      [x + w - flare, b, z],
      [x + w, t, z],
      [x - w, t, z],
    ];
    const rings = stations.map(section);
    for (let i = 1; i < rings.length; i++)
      connect(rings[i - 1]!, rings[i]!, paint, kind);
    for (const ring of [rings[0]!.slice().reverse(), rings.at(-1)!])
      quad(ring[0]!, ring[1]!, ring[2]!, ring[3]!, paint, endKind);
  }
  function rod(
    a: V,
    b: V,
    r: number,
    color: number,
    segments = 6,
    endRadius = r,
  ) {
    const dx = b[0] - a[0],
      dy = b[1] - a[1],
      dz = b[2] - a[2];
    const length = Math.hypot(dx, dy, dz),
      h = Math.hypot(dx, dz);
    const ux = h ? dz / h : 1,
      uz = h ? -dx / h : 0;
    function ring([x, y, z]: V, radius: number) {
      return Array.from({ length: segments }, (_, i): V => {
        const theta = (i * 2 * Math.PI) / segments,
          c = radius * Math.cos(theta),
          s = (radius * Math.sin(theta)) / length;
        return [
          x + ux * c + dy * uz * s,
          y + (dz * ux - dx * uz) * s,
          z + uz * c - dy * ux * s,
        ];
      });
    }
    const base = ring(a, r),
      top = ring(b, endRadius);
    skin([base, top], color, surface.enamel);
    for (let i = 1; i < segments - 1; i++)
      quad(top[0]!, top[i]!, top[i + 1]!, top[i + 1]!, color);
  }
  return { plate, rod, loft, quad, skin, vertices, people };
}
