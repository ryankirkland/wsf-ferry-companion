import { shoreHome } from "@/app/crossing/shoreHomes";
import { fireStation } from "@/app/crossing/fireStation";
import { centerDolphin } from "@/app/crossing/dolphin";
import { uphillBlocks, uphillPoint, junctions } from "@/app/crossing/uphill";
import { galleryLevels, galleryReturns } from "@/app/crossing/gallery";
import { dockFrontage } from "@/app/crossing/dockFrontage";
import { jointFloats, solveGait, shin, thigh } from "@/app/crossing/gait";
import { apronPose, bowStep, patrolPose } from "@/app/crossing/patrol";
import { parking } from "@/app/crossing/pier48";
import {
  holdingLanes,
  apronQueue,
  galleryVehicle,
  queue,
} from "@/app/crossing/vehicle";
import { strand } from "@/app/crossing/stones";
import { serviceRoof } from "@/app/crossing/roofscape";
import { fountainPark } from "@/app/crossing/fountainPark";
import { lumenField } from "@/app/crossing/lumen";
import { pier56Walk, seattle } from "@/app/crossing/seattle";
import { pier58 } from "@/app/crossing/pier58";
import { aquarium } from "@/app/crossing/aquarium";
import { overlook } from "@/app/crossing/overlook";
import { richPassage } from "@/app/crossing/richPassage";
import { edgewater } from "@/app/crossing/edgewater";
import { fastFerry, mooring } from "@/app/crossing/marina";
import { groveSize, visibleGroves } from "@/app/crossing/groves";
import { timberDeck } from "@/app/crossing/pier57";
import { landmarks } from "@/app/crossing/landmarks";
import { maxPeople } from "@/app/crossing/idle";
import { pierVisitors, riders } from "@/app/crossing/riders";
import { boardingFloat, passengerPier } from "@/app/crossing/pier50";
import { harborCruiser, tourFloat } from "@/app/crossing/pier55";
import { museumShip } from "@/app/crossing/museum";
import { terminals } from "@/app/crossing/harbor";
import { waveModes } from "@/app/crossing/ripples";
import { extrude, type Sections } from "@/app/crossing/sections";
import { departure, marinaWalk } from "@/app/crossing/bremerton";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { expect, test } from "vitest";
import { seventh, towerTrim } from "@/app/crossing/northTowers";
import { boxes } from "@/app/crossing/boxes";
import { wakeTrail } from "@/app/crossing/wake";
import { kitsap } from "@/app/crossing/kitsap";
import { shipyard, surface } from "@/app/crossing/shipyard";
import { rescueLaunch } from "@/app/crossing/fittings";
import { camera, nearPlane, shot, views } from "@/app/crossing/camera";
import { course, duration, type Point } from "@/app/crossing/course";
import geography from "../../public/crossing/course.json";

const track = course(geography.points as Point[]);
const land = gunzipSync(readFileSync("public/crossing/sound.gz"));
test("Kitsap clears the coast throughout the eastbound sailing", () => {
  expect(track.length).toBeCloseTo(25270, -1);
  expect(land.length).toBe(6400 * 4800);
  let closest = Infinity;
  let last = -1;
  for (let t = 0; t <= duration; t += 1) {
    const { x, z, s, dx, dz, speed } = track.at(t);
    if (!(s > last && speed <= 8.24 && Math.abs(Math.hypot(dx, dz) - 1) < 1e-6))
      throw Error("Invalid motion at " + t);
    last = s;
    const index =
      Math.floor((z + 14000) / 5) * 6400 + Math.floor((x + 4000) / 5);
    closest = Math.min(closest, (64 - land[index]!) * 5);
  }
  expect(closest).toBeGreaterThan(12);
  expect(track.at(0).speed).toBe(0);
  expect(track.at(duration).speed).toBe(0);
  expect(track.at(duration).x).toBeGreaterThan(21300);
});
test("all six cameras remain finite and shore shots retain a fixed eye", () => {
  for (let t = 0; t < duration; t += 120) {
    for (let i = 0; i < views.length; i++) {
      const eye = camera(track, land, t, 0, i);
      expect(Object.values(eye).every(Number.isFinite)).toBe(true);
      if (i === 4) {
        const later = camera(track, land, t + 119, 1, i);
        expect([eye.x, eye.z]).toEqual([later.x, later.z]);
      }
    }
    expect(shot(t, -1).fade).toBe(0);
    expect(shot(t + 60, -1).fade).toBe(1);
  }
});

test("aerial orbits keep Kitsap framed below the horizon on phones and TVs", () => {
  for (const aspect of [393 / 650, 16 / 9]) {
    for (const seconds of [15, 830, 1800, 3560]) {
      const ship = track.at(seconds);
      for (let step = 0; step < 16; step++) {
        const yaw = (step * Math.PI) / 8;
        const eye = camera(
          track,
          land,
          seconds,
          0,
          3,
          { yaw, tilt: 0 },
          aspect,
        );
        const dx = ship.x - eye.x,
          dz = ship.z - eye.z;
        const range = Math.hypot(dx, dz);
        expect(
          Math.hypot(
            dx / range - Math.cos(eye.yaw),
            dz / range - Math.sin(eye.yaw),
          ),
        ).toBeLessThan(0.001);
        expect(eye.pitch + Math.atan(eye.fov)).toBeGreaterThan(0);
        expect(range * aspect * eye.fov).toBeGreaterThan(50);
        if (!step)
          expect(Math.abs(dx * ship.dz - dz * ship.dx) / range).toBeGreaterThan(
            0.8,
          );
      }
    }
  }
});
test("a deck pan keeps the eye fixed and the waterline orbit clears the hull", () => {
  const eye = camera(track, land, 15, 0, 1);
  const pan = camera(track, land, 15, 0, 1, { yaw: 1, tilt: 0.2 });
  expect([pan.x, pan.z, pan.height]).toEqual([eye.x, eye.z, eye.height]);
  expect(pan.yaw - eye.yaw).toBeCloseTo(1);
  const ship = track.at(15);
  const low = camera(track, land, 15, 0, 2, { yaw: Math.PI / 2, tilt: 0 });
  expect(Math.hypot(low.x - ship.x, low.z - ship.z)).toBeGreaterThan(50);
});

test("rotating down and around at either berth stays above the piers", () => {
  for (const seconds of [15, 3550]) {
    for (const yaw of [-3, -2.55, 0, Math.PI / 2, Math.PI]) {
      for (const tilt of [0, -0.55]) {
        const low = camera(track, land, seconds, 0, 2, { yaw, tilt });
        expect(low.height).toBeGreaterThan(40);
      }
    }
  }
  expect(camera(track, land, 830, 0, 2).height).toBeLessThan(3);
});

test("the stern lens faces the departing track and zoom keeps its eye fixed", () => {
  const b = track.at(830);
  const eye = camera(track, land, 830, 0, 5);
  expect((eye.x - b.x) * b.dx + (eye.z - b.z) * b.dz).toBeCloseTo(-34.15);
  expect(Math.cos(eye.yaw) * b.dx + Math.sin(eye.yaw) * b.dz).toBeCloseTo(-1);
  expect(eye.pitch).toBeLessThan(0);
  for (let view = 0; view < views.length; view++) {
    const wide = camera(track, land, 830, 0, view);
    const tele = camera(track, land, 830, 0, view, {
      yaw: 0,
      tilt: 0,
      zoom: 6,
    });
    expect(tele).toMatchObject({ x: wide.x, z: wide.z, height: wide.height });
    expect(tele.fov).toBeCloseTo(wide.fov / 6);
  }
});

test("guest slips vary even when their indices advance by nine", () => {
  const lengths = new Set<number>();
  for (const j of [2, 3, 4, 6, 7]) {
    const berth = () => {
      const yard = boxes();
      mooring(yard.add, 154 + 8.3 * j, -70, 0, j * 9 + 8);
      return yard.data;
    };
    const hull = berth();
    expect(hull).toEqual(berth());
    lengths.add(hull[3]!);
  }
  expect(lengths.size).toBeGreaterThan(3);
});

test("each rescue launch stays with its davits", () => {
  for (const side of [-1, 1]) {
    const yard = shipyard();
    rescueLaunch(yard, side);
    let extent = 0;
    for (let i = 2; i < yard.vertices.length; i += 10) {
      const station = yard.vertices[i]! * side;
      extent = Math.max(extent, Math.abs(station - 30.53));
      // The angled cabin return narrows from 9.9 to 4.32 metres.
      const cabin = 9.9 - ((station - 27.49) * 5.58) / 3.81;
      if (yard.vertices[i - 2]! * side <= cabin)
        throw Error("Launch touches cabin");
    }
    expect(extent).toBeGreaterThan(2);
    expect(extent).toBeLessThan(3);
  }
});

test("foam retains its release station during turns, seeks and slow departures", () => {
  const sample = wakeTrail(track);
  for (const t of [830, 139, 2, 0, 3599, 830]) {
    const { samples, history } = sample(t);
    const boat = track.at(t);
    for (let i = 12; i < 100; i++) {
      const j = 4 * i;
      const age = history[j + 3]!;
      const source = track.at(t - age);
      if (age < 0 || age > t || age < history[j - 1]!)
        throw Error("Invalid wake age");
      expect(history[j + 2]).toBeCloseTo(source.s, 2);
      expect(samples[j]).toBeCloseTo(source.x - 48 * source.dx, 2);
      expect(samples[j + 1]).toBeCloseTo(source.z - 48 * source.dz, 2);
      expect(samples[j + 2]).toBeCloseTo(96 + boat.s - source.s, 2);
      expect(samples[j + 3]).toBeCloseTo(source.speed / 7.5, 4);
    }
  }
});

test("a released patch advances into the next row without moving with the ferry", () => {
  const sample = wakeTrail(track);
  const first = sample(830);
  const j = 4 * 27;
  const dt = first.history[j + 7]! - first.history[j + 3]!;
  const position = first.samples.slice(j, j + 2);
  const station = first.history[j + 2]!;
  const second = sample(830 + dt);
  expect(second.samples[j + 4]).toBeCloseTo(position[0]!, 2);
  expect(second.samples[j + 5]).toBeCloseTo(position[1]!, 2);
  expect(second.history[j + 6]).toBeCloseTo(station, 2);
});

test("a hillside porch samples the house elevation at every post", () => {
  const { add, anchored, data } = boxes();
  add(5666, 4, -1369, 15, 8, 10, 0xffffff);
  const attach = anchored(5666, -1369);
  for (const dx of [-6, 0, 6])
    attach(5666 + dx, -8, -1362, 0.18, 24, 0.18, 0x765432);
  expect(data).toHaveLength(4 * 14);
  for (let i = 0; i < data.length; i += 14)
    expect(data.slice(i + 12, i + 14)).toEqual([5666, -1369]);
});

test("Kitsap streams the ensign aft from its aft mast", () => {
  const mesh = kitsap();
  const z = [];
  for (let i = 0; i < mesh.length; i += 10)
    if (mesh[i + 9] === surface.flag) z.push(mesh[i + 2]!);
  expect(Math.max(...z)).toBeCloseTo(-25.21);
  expect(Math.min(...z)).toBeCloseTo(-27.818);
});

test("the Bremerton vehicle span stops just behind the stern at departure", () => {
  const yard = boxes();
  departure(yard);
  const b = track.at(0);
  let gap = Infinity;
  for (let i = 0; i < yard.data.length; i += 14) {
    const x = yard.data[i]!,
      z = yard.data[i + 2]!,
      w = yard.data[i + 3]!,
      d = yard.data[i + 5]!,
      a = yard.data[i + 9]!;
    for (const u of [-w / 2, w / 2])
      for (const v of [-d / 2, d / 2]) {
        const dx = x + u * Math.cos(a) - v * Math.sin(a) - b.x;
        const dz = z + u * Math.sin(a) + v * Math.cos(a) - b.z;
        gap = Math.min(gap, -dx * b.dx - dz * b.dz - 50);
      }
  }
  expect(gap).toBeGreaterThan(0);
  expect(gap).toBeLessThan(4);
});

test("Bremerton leaves two lanes and separates control cabinets from the tower", () => {
  const yard = boxes();
  departure(yard);
  const a = yard.data;
  const lines: number[] = [];
  let cabinets = 0;
  const arms: number[] = [];
  for (let j = 0; j < a.length; j += 14) {
    const dx = a[j]! + 3,
      dz = a[j + 2]! - 34;
    const u = dx * Math.cos(0.84) + dz * Math.sin(0.84),
      v = dz * Math.cos(0.84) - dx * Math.sin(0.84);
    const w = a[j + 3]!,
      d = a[j + 5]!;
    if (w === 46 && d === 0.125) lines.push(Math.round(v * 10) / 10);
    if (w === 1.35 && d === 1.02) {
      expect(u + w / 2).toBeLessThan(-16);
      expect(Math.abs(v) - d / 2).toBeGreaterThan(5.6);
      cabinets++;
    }
    if (w === 0.135 && d === 7.12) {
      expect(Math.abs(v)).toBeCloseTo(d / 2);
      expect(u).toBeCloseTo(-40);
      arms.push(Math.sign(v));
    }
  }
  expect(lines.map((x) => x || 0)).toEqual([-5.6, 0, 5.6]);
  expect(cabinets).toBe(2);
  expect(arms).toEqual([-1, 1]);
});

test("the waterfront street atlas contains two distinct mapped districts", () => {
  const roads = gunzipSync(readFileSync("public/crossing/streets.gz"));
  expect(roads.length).toBe(4096 * 4096);
  for (const start of [0, 2048]) {
    let paved = 0;
    for (let j = 0; j < 4096; j += 8)
      for (let i = start; i < start + 2048; i += 8)
        if (roads[j * 4096 + i]! > 200) paved++;
    expect(paved).toBeGreaterThan(1000);
    expect(paved).toBeLessThan(60000);
  }
});

test("Bremerton plaza lights and planting islands clear the street and nearby shopfront", () => {
  const street = gunzipSync(readFileSync("public/crossing/streets.gz"));
  const district = boxes(),
    trees: number[] = [];
  marinaWalk(district, trees);
  const block = geography.blocks.find(([x, z]) => x === 48 && z === -187)!;
  const [bx, bz, w, d, , , a] = block as [
    number,
    number,
    number,
    number,
    number,
    number,
    number,
  ];
  function clear(x: number, z: number) {
    const u = Math.cos(a) * (x - bx) + Math.sin(a) * (z - bz);
    const v = Math.cos(a) * (z - bz) - Math.sin(a) * (x - bx);
    expect(Math.max(Math.abs(u) - w / 2, Math.abs(v) - d / 2)).toBeGreaterThan(
      0,
    );
    expect(
      street[Math.floor(z + 2048) * 4096 + Math.floor(x + 1380)],
    ).toBeLessThan(36);
  }
  for (let i = 0; i < trees.length; i += 4) clear(trees[i]!, trees[i + 1]!);
  for (let i = 0; i < district.data.length; i += 14)
    clear(district.data[i]!, district.data[i + 2]!);
  for (const [u, v, ru, rv] of [
    [18, -40, 4.95, 3.11],
    [29, -42, 5.95, 4.1],
  ] as const) {
    for (let i = 0; i < 64; i++) {
      const angle = (i * Math.PI) / 32;
      const x = u + ru * Math.cos(angle),
        z = v + rv * Math.sin(angle);
      clear(
        24 + 0.509666 * x - 0.860372 * z,
        -146 + 0.860372 * x + 0.509666 * z,
      );
    }
  }
});

test("uphill crossings line up with the mapped approaches on both sides", () => {
  const roads = gunzipSync(readFileSync("public/crossing/streets.gz"));
  expect(junctions).toHaveLength(7);
  for (const u of junctions) {
    for (const offset of [-18, 0, 18]) {
      const [x, z] = uphillPoint(u, offset);
      const index = 4096 * Math.floor(z + 6800) + Math.floor(x - 18432);
      expect(roads[index]).toBeGreaterThan(200);
    }
  }
});

test("street furniture and tree roots stay in the triangle-sampled grade corridor", () => {
  const district = boxes();
  const trees: number[] = [];
  uphillBlocks(district, trees);
  const { data } = district;
  function check(x: number, z: number) {
    expect(x).toBeGreaterThan(21715);
    expect(x).toBeLessThan(22270);
    expect(Math.abs(z + 4510 + 0.62 * (x - 21700))).toBeLessThan(14);
  }
  for (let i = 0; i < trees.length; i += 4) check(trees[i]!, trees[i + 1]!);
  let cars = 0;
  for (let i = 0; i < data.length; i += 14) {
    check(data[i + 12]!, data[i + 13]!);
    if (data[i + 3] !== 4.36) continue;
    cars++;
    // The body intersects the road at the common anchor of all three parts.
    expect(data[i + 1]! - data[i + 4]! / 2).toBeLessThan(0);
    for (const part of [14, 28]) {
      expect(data.slice(i + part + 12, i + part + 14)).toEqual(
        data.slice(i + 12, i + 14),
      );
    }
  }
  expect(cars).toBe(12);
});

test("northern skyline trim shares its mapped tower elevation", () => {
  const parts = geography.sections as unknown as Sections;
  const anchors = new Set<string>();
  for (const [id, block] of geography.blocks.entries()) {
    const [x, z, w, d, h, , angle] = block;
    const { anchored, data } = boxes();
    const add = anchored(x, z);
    if (parts[id]) towerTrim(add, x!, z!, parts[id]);
    if (x === 21868 && z === -5697) seventh(add, x, z, w!, d!, h!, angle!);
    if (!data.length) continue;
    anchors.add([x, z].join());
    expect(data.every(Number.isFinite)).toBe(true);
    for (let i = 0; i < data.length; i += 14) {
      expect(data.slice(i + 12, i + 14)).toEqual([x, z]);
      expect(Math.min(...data.slice(i + 3, i + 6))).toBeGreaterThan(0);
    }
  }
  expect(anchors.size).toBe(8);
});

test("Seattle roof triangles cover the mapped footprint and walls have finite normals", () => {
  const mesh: number[] = [];
  for (const [key, parts] of Object.entries(
    geography.sections as unknown as Sections,
  )) {
    const [x, z] = geography.blocks[Number(key)]!;
    extrude(mesh, x!, z!, parts, 0x889999);
    for (const [low, top, , , ring, indices] of parts) {
      expect(low).toBeGreaterThanOrEqual(0);
      expect(top).toBeGreaterThan(low);
      const cross = (i: number, j: number) =>
        ring[i]![0] * ring[j]![1] - ring[i]![1] * ring[j]![0];
      let area = 0;
      for (let i = 0; i < indices.length; i += 3) {
        const a = indices[i]!,
          b = indices[i + 1]!,
          c = indices[i + 2]!;
        area += Math.abs(cross(a, b) + cross(b, c) + cross(c, a));
      }
      expect(area).toEqual(
        ring.reduce((sum, _, i) => sum + cross(i, (i + 1) % ring.length), 0),
      );
    }
  }
  expect(mesh.length).toBeGreaterThan(0);
  expect(mesh.length % (14 * 3)).toBe(0);
  expect(mesh.every(Number.isFinite)).toBe(true);
});

test("the two wind bands wrap at the tile edges and advance at the deep-water rate", () => {
  const modes = waveModes();
  expect(modes).toHaveLength(32 * 4);
  for (let i = 0; i < modes.length; i += 4) {
    const x = modes[i]!,
      z = modes[i + 1]!;
    expect(Number.isInteger(x) && Number.isInteger(z)).toBe(true);
    const k = (2 * Math.PI * Math.hypot(x, z)) / (i < 64 ? 57 : 8.6);
    expect(k).toBeGreaterThan(0);
    expect(modes[i + 2]! ** 2).toBeCloseTo(9.81 * k, 4);
  }
});

test("Turner Joy follows the mapped berth and measured length", () => {
  const yard = shipyard();
  museumShip(yard);
  expect(yard.vertices.every(Number.isFinite)).toBe(true);
  const stations = [];
  for (let i = 0; i < yard.vertices.length; i += 10) {
    const x = yard.vertices[i]! - 243,
      z = yard.vertices[i + 2]! + 308;
    stations.push(x * Math.cos(0.047) + z * Math.sin(0.047));
  }
  expect(Math.min(...stations)).toBeCloseTo(-63.8, 1);
  expect(Math.max(...stations)).toBeCloseTo(63.8, 1);
});

test("Seattle transfer lip clears the outer corners of the angled apron", () => {
  const { data, add } = boxes();
  terminals(add);
  const end = track.at(duration);
  const bowX = end.x + end.dx * 50.21 + Math.abs(end.dz) * 7.25;
  let nearest = Infinity;
  for (let i = 0; i < data.length; i += 14) {
    const [x, y, z, w, h, d] = data.slice(i, i + 6) as [
      number,
      number,
      number,
      number,
      number,
      number,
    ];
    if (
      x < 21455 ||
      Math.abs(z - end.z) > 7.25 + d / 2 ||
      y - h / 2 > 3.15 ||
      y + h / 2 < 1.9
    )
      continue;
    nearest = Math.min(nearest, x - w / 2);
  }
  expect(nearest - bowX).toBeGreaterThan(0.04);
  expect(nearest - bowX).toBeLessThan(0.75);
});

test("both watchkeepers stand on the apron with a separate radio arm", () => {
  const mesh = kitsap();
  let stripeEnd = 0;
  for (let i = 0; i < mesh.length; i += 10) {
    if (
      Math.round(mesh[i + 6]! * 255) === 199 &&
      Math.round(mesh[i + 7]! * 255) === 183 &&
      Math.round(mesh[i + 8]! * 255) === 130
    )
      stripeEnd = Math.max(stripeEnd, Math.abs(mesh[i + 2]!));
  }
  expect(stripeEnd).toBeGreaterThan(44);
  for (const end of [-1, 1]) {
    let nearestBoot = Infinity;
    let elbow = Infinity,
      sleeve = Infinity,
      antenna = -Infinity;
    const soles = [Infinity, Infinity];
    for (let i = 0; i < mesh.length; i += 10) {
      if (mesh[i + 2]! * end < 46) continue;
      const kind = mesh[i + 9]!;
      if (kind === surface.leftLeg || kind === surface.rightLeg) {
        const leg = kind - surface.leftLeg;
        soles[leg] = Math.min(soles[leg]!, mesh[i + 1]!);
        // Allow for the bow watch stepping 29 cm inboard.
        if (mesh[i + 1]! < 3.03)
          nearestBoot = Math.min(nearestBoot, end * mesh[i + 2]! - 0.29);
        if (mesh[i - (i % 30) + 9] !== kind) throw Error("Split leg triangle");
      }
      if (kind === surface.handset) elbow = Math.min(elbow, mesh[i + 1]!);
      if (kind === surface.sleeve) sleeve = Math.min(sleeve, mesh[i + 1]!);
      if (kind === surface.radio) antenna = Math.max(antenna, mesh[i + 1]!);
    }
    expect(nearestBoot).toBeGreaterThan(stripeEnd + 0.2);
    for (const sole of soles) expect(Math.abs(sole - 2.92)).toBeLessThan(0.02);
    expect(elbow).toBeGreaterThan(3.91);
    expect(elbow).toBeLessThan(4.18);
    expect(Math.abs(sleeve - elbow)).toBeLessThan(0.07);
    expect(antenna).toBeGreaterThan(4.65);
    expect(antenna).toBeLessThan(4.8);
  }
});

test("waiting passengers keep their own pivot and arm tags across the crossing", () => {
  const yard = shipyard();
  riders(yard);
  const afloat = yard.people.length;
  pierVisitors(yard, false);
  const west = yard.people.length;
  pierVisitors(yard, true);
  expect(afloat).toBeGreaterThan(0);
  expect(west).toBeGreaterThan(afloat);
  expect(yard.people.length).toBeGreaterThan(west);
  expect(yard.people.length).toBeLessThanOrEqual(4 * maxPeople);
  const ids = new Set<number>();
  const arms = new Set<number>();
  const headings = new Map<number, number>();
  const groups = new Set<number>();
  for (let i = 0; i < yard.vertices.length; i += 10) {
    const tag = yard.vertices[i + 9]!;
    if (tag < surface.person) continue;
    const id = Math.floor(tag) - surface.person;
    const h = yard.vertices[i + 1]! - yard.people[4 * id + 1]!;
    const dx = yard.vertices[i]! - yard.people[4 * id]!;
    const dz = yard.vertices[i + 2]! - yard.people[4 * id + 2]!;
    if (!(Math.hypot(dx, dz) < 0.8 && h >= -0.01 && h < 2.1))
      throw Error("Invalid passenger pivot");
    if (yard.vertices[i - (i % 30) + 9] !== tag || Math.fround(tag) !== tag)
      throw Error("Unstable pose tag");
    ids.add(id);
    const code = (tag - Math.floor(tag)) * 2048 - 1;
    if (code < 0 || code >= 1536 || !Number.isInteger(code))
      throw Error("Invalid body tag");
    const group = Math.floor(code / 256);
    groups.add(group);
    if (group === 0 || group === 2 || group === 3) arms.add(id);
    const heading = code % 256;
    if (headings.has(id) && headings.get(id) !== heading)
      throw Error("Arm and body axes disagree");
    headings.set(id, heading);
  }
  expect(ids.size).toBe(yard.people.length / 4);
  expect(arms.size).toBeGreaterThan(5);
  expect(groups).toEqual(new Set([0, 1, 2, 3, 4, 5]));
});

test("the whole moving watchkeeper follows the step, including tubular sleeves", () => {
  const yard = shipyard();
  riders(yard);
  const moving = new Set([
    surface.freeArm,
    surface.leftLeg,
    surface.rightLeg,
    surface.watch,
    surface.handset,
    surface.radio,
    surface.sleeve,
  ]);
  const mesh = yard.vertices;
  for (let i = 0; i < mesh.length; i += 10) {
    if (Math.abs(mesh[i + 2]!) > 46 && !moving.has(mesh[i + 9]!))
      throw Error("Stationary watchkeeper vertex");
  }
});

test("the Seattle reveal keeps the northern skyline and tower crowns in frame", () => {
  expect(shot(3400, -1).view).toBe(3);
  const eye = camera(track, land, 3400, 0, 3);
  for (const [x, y, z] of [
    [20746, 184, -6505],
    [21731, 245, -5023],
    [21258, 55, -4910],
  ] as const) {
    const dx = x - eye.x,
      dz = z - eye.z,
      dy = y - eye.height;
    const along = dx * Math.cos(eye.yaw) + dz * Math.sin(eye.yaw);
    const across = dz * Math.cos(eye.yaw) - dx * Math.sin(eye.yaw);
    const forward = along * Math.cos(eye.pitch) + dy * Math.sin(eye.pitch);
    const vertical = dy * Math.cos(eye.pitch) - along * Math.sin(eye.pitch);
    expect(forward).toBeGreaterThan(0);
    expect(Math.abs(across / forward)).toBeLessThan((0.94 * eye.fov * 16) / 9);
    expect(Math.abs(vertical / forward)).toBeLessThan(0.94 * eye.fov);
  }
});

test("Pier 57 leaves open water under the deck and bears on submerged piles", () => {
  const { add, data } = boxes();
  timberDeck(add);
  const deckTop = data[1]! + data[4]! / 2;
  const underside = deckTop - data[4]!;
  expect(deckTop).toBeCloseTo(3.35);
  expect(underside).toBeGreaterThan(2.5);
  let bents = 0;
  for (let i = 14; i < data.length; i += 14) {
    if (data[i + 5] !== 44.7) continue;
    bents++;
    const top = data[i + 1]! + data[i + 4]! / 2;
    expect(top).toBeGreaterThanOrEqual(underside);
    let supports = 0;
    for (let j = 14; j < data.length; j += 14) {
      if (data[j] !== data[i] || data[j + 3] !== 0.65) continue;
      expect(data[j + 1]! - data[j + 4]! / 2).toBeLessThan(0);
      expect(data[j + 1]! + data[j + 4]! / 2).toBeGreaterThanOrEqual(
        top - data[i + 4]!,
      );
      supports++;
    }
    expect(supports).toBeGreaterThanOrEqual(4);
  }
  expect(bents).toBeGreaterThan(20);
  // The rail must stop on each side of the ramp, leaving room
  // for the end posts on the 3 m landing.
  for (let i = 0; i < data.length; i += 14) {
    if (
      Math.abs(data[i + 2]! + 4879.5) > 0.75 ||
      data[i + 1]! + data[i + 4]! / 2 <= deckTop
    )
      continue;
    expect(Math.abs(data[i]! - 21306.5) - data[i + 3]! / 2).toBeGreaterThan(
      1.4,
    );
  }
});

test("all Great Wheel cabins clear the Pier 57 deck", () => {
  const { add, data } = boxes();
  landmarks(add);
  const angles = new Set<number>();
  for (let i = 0; i < data.length; i += 14) {
    const style = data[i + 10];
    if (style !== 12 && style !== 13) continue;
    const phase = data[i + 9]!;
    angles.add(phase);
    const pivot = 31.15 + 25 * Math.sin(phase);
    const lowest = 31.15 - 25 + (data[i + 1]! - pivot) - data[i + 4]! / 2;
    expect(lowest).toBeGreaterThan(3.35);
  }
  expect(angles.size).toBe(42);
  let count = 0;
  for (let i = 0; i < data.length; i += 14) {
    if (data[i] !== 21258 || data[i + 3] !== 2.41) continue;
    count++;
    expect(data[i + 1]! - data[i + 4]! / 2).toBeGreaterThan(3.35);
  }
  expect(count).toBe(42);
});

test("the raked salon panes face outboard and clear the gallery rails", () => {
  const mesh = kitsap();
  const sides = new Set<number>();
  for (let i = 0; i < mesh.length; i += 10) {
    const x = mesh[i]!,
      y = mesh[i + 1]!,
      z = mesh[i + 2]!;
    if (mesh[i + 9] !== surface.glass || y < 10 || y > 11.6 || Math.abs(z) > 27)
      continue;
    sides.add(Math.sign(x));
    expect(mesh[i + 3]! * x).toBeGreaterThan(0);
    expect(mesh[i + 4]!).toBeLessThan(0);
    expect(Math.abs(x)).toBeGreaterThan(9.9);
    expect(Math.abs(x)).toBeLessThan(10.5);
  }
  expect(sides.size).toBe(2);
});

test("tree groups preserve visible and reflected stands at partial grid edges", () => {
  const side = 466,
    step = 19,
    start = (-side * step) / 2;
  const max = Math.ceil(side / groveSize) ** 2;
  const groups = new Float32Array(max * 2);
  expect(visibleGroves(groups, side, step, start, start)).toBe(max);
  for (const pitch of [-1.16, -0.38, 0.05, 0.45]) {
    const tilt = Math.sin(pitch),
      horizontal = Math.cos(pitch);
    for (const yaw of [0, 1.28, 3.41, 5.14]) {
      const c = Math.cos(yaw),
        s = Math.sin(yaw);
      const count = visibleGroves(groups, side, step, start, start, {
        x: 0,
        z: 0,
        height: 68,
        forwardX: c * horizontal,
        forwardZ: s * horizontal,
        tilt,
        lensX: 0.66,
        lensY: 0.35,
      });
      expect(count).toBeLessThan(max);
      const kept = new Set<number>();
      for (let k = 0; k < count; k++)
        kept.add(groups[k * 2]! + side * groups[k * 2 + 1]!);
      for (let i = 0; i < side; i += 5)
        for (let j = 0; j < side; j += 5) {
          const x = start + i * step,
            z = start + j * step;
          const along = x * c + z * s,
            across = z * c - x * s;
          for (const elevation of [-420, 0, 60, 420]) {
            const depth = along * horizontal + tilt * (elevation - 68);
            if (
              Math.abs(across) > depth * 0.66 ||
              Math.abs((elevation - 68) * horizontal - along * tilt) >
                depth * 0.35
            )
              continue;
            if (!kept.has(i - (i % groveSize) + side * (j - (j % groveSize))))
              throw Error("Culled a visible tree");
          }
        }
    }
  }
});

test("Pier 55 cruiser lies alongside its float and clear of the shed", () => {
  const yard = shipyard();
  harborCruiser(yard);
  const boat = yard.vertices.length;
  tourFloat(yard);
  expect(yard.vertices.every(Number.isFinite)).toBe(true);
  const coord = (start: number, end: number, axis: number) =>
    yard.vertices.slice(start, end).filter((_, i) => i % 10 === axis);
  const xs = coord(0, boat, 0);
  expect(Math.min(...xs)).toBeCloseTo(21362);
  expect(Math.max(...xs)).toBeCloseTo(21395);
  expect(Math.min(...coord(0, boat, 2))).toBeGreaterThan(
    Math.max(...coord(boat, yard.vertices.length, 2)),
  );
});

test("both center dolphins face the slips with their rubbing strips parallel to the approach", () => {
  const floats = geography.blocks.filter(
    ([x, z]) => z === -4528 && (x === 21399 || x === 21434),
  );
  expect(floats).toHaveLength(2);
  for (const row of floats) {
    const [x, z, w, d, , , angle] = row as [
      number,
      number,
      number,
      number,
      number,
      number,
      number,
    ];
    const { add, data } = boxes();
    centerDolphin(add, x, z, w, d, angle);
    let strips = 0;
    for (let i = 0; i < data.length; i += 14) {
      if (data[i + 4] !== 2.67) continue;
      const axis = data[i + 9]!;
      expect(Math.abs(Math.sin(axis))).toBeLessThan(0.03);
      const run = Math.abs(Math.cos(angle)) > 0.7 ? w : d;
      expect(data[i + 3]!).toBeCloseTo(run - 0.79);
      strips++;
    }
    expect(strips).toBe(2);
  }
});

test("Pier 50 leaves open water under the shelter and connects to the float", () => {
  const district = boxes();
  passengerPier(district.add);
  expect(district.data[1]! - district.data[4]! / 2).toBeGreaterThan(2);
  const { add, data } = boxes();
  boardingFloat(add, 21536, -4367, 2.586);
  expect(data.every(Number.isFinite)).toBe(true);
  const parts = Array.from({ length: data.length / 14 }, (_, i) =>
    data.slice(i * 14, i * 14 + 12),
  );
  const landing = parts.find((p) => p[5] === 4.6 && p[10] === 0)!;
  const deck = parts.find((p) => p[5] === 4.6 && p[10] === -6)!;
  const panel = parts.find((p) => p[5] === 30 * 0.3048 && p[4] === 0.31)!;
  const angle = deck[11]!;
  expect(angle).toBeLessThan(0);
  expect(Math.abs(Math.tan(angle))).toBeLessThan(1 / 12);
  const middle = deck[1]! + Math.cos(angle) * deck[4]! / 2;
  const rise = -Math.sin(angle) * deck[3]! / 2;
  expect(middle + rise).toBeCloseTo(landing[1]! + landing[4]! / 2);
  expect(middle - rise).toBeCloseTo(panel[1]! + panel[4]! / 2);
  // All three tracks finish at z = -4330. Include the yawed roof
  // and every fender in the clearance check for the widest boat.
  for (const p of parts) {
    const width = p[10] === -6
      ? Math.abs(Math.cos(p[11]!)) * p[3]! + Math.abs(Math.sin(p[11]!)) * p[4]!
      : p[3]!;
    const extent =
      Math.abs(Math.sin(p[9]!)) * width + Math.abs(Math.cos(p[9]!)) * p[5]!;
    expect(p[2]! + extent / 2).toBeLessThan(-4330 - 38 * 0.3048 / 2);
  }
});

test("Pier 50 railing spans meet posts and stop at the boarding opening", () => {
  const { add, data } = boxes();
  passengerPier(add);
  for (const z of [-4404, -4359.8]) {
    const posts = new Set<number>();
    const spans: number[] = [];
    for (let i = 0; i < data.length; i += 14) {
      if (data[i + 2] !== z) continue;
      if (data[i + 1] === 3.87) posts.add(data[i]!);
      if (data[i + 1] === 4.42) spans.push(data[i]!);
    }
    expect(spans).toHaveLength(z === -4404 ? 30 : 25);
    for (const center of spans) {
      expect(posts.has(center - 2) && posts.has(center + 2)).toBe(true);
      if (z === -4359.8) expect(Math.abs(center - 21524)).toBeGreaterThan(10);
    }
  }
});

test("Pier 50 ceiling lights meet their local roof panel", () => {
  const { add, data } = boxes();
  passengerPier(add);
  const parts = Array.from({ length: data.length / 14 }, (_, i) =>
    data.slice(i * 14, i * 14 + 6),
  );
  const lamps = parts.filter((part) => part[3] === 7 && part[5] === 0.43);
  expect(lamps).toHaveLength(12);
  for (const lamp of lamps) {
    const panel = parts.find(
      (p) =>
        p[5] === 10 &&
        p[4] === 0.46 &&
        p[2] === lamp[2] &&
        Math.abs(p[0]! - lamp[0]!) < p[3]! / 2,
    );
    expect(panel).toBeDefined();
    const gap = panel![1]! - panel![4]! / 2 - lamp[1]! - lamp[4]! / 2;
    expect(Math.abs(gap)).toBeLessThan(0.02);
  }
});

test("both hands of the forward commuter meet the upper rail", () => {
  const yard = shipyard();
  riders(yard);
  const contact = [Infinity, Infinity];
  for (let i = 0; i < yard.vertices.length; i += 10) {
    if (yard.vertices[i + 9] !== surface.commuter) continue;
    const side = yard.vertices[i]! < 10.05 ? 0 : 1;
    const distance = Math.hypot(
      yard.vertices[i + 1]! - 10.24,
      yard.vertices[i + 2]! - 37.08,
    );
    contact[side] = Math.min(contact[side]!, distance);
  }
  for (const radius of contact) {
    expect(radius).toBeGreaterThan(0.032);
    expect(radius).toBeLessThan(0.052);
  }
});

test("deck passengers leave the default forward sightline open", () => {
  const yard = shipyard();
  riders(yard);
  for (let i = 0; i < yard.vertices.length; i += 10) {
    const x = yard.vertices[i]!,
      y = yard.vertices[i + 1]!,
      z = yard.vertices[i + 2]!;
    if (y < 9 || z <= 32.1) continue;
    if (Math.abs(x - 5.55) < (z - 32.1) * 0.81)
      throw Error("Passenger in forward view");
  }
});

test("the Edgewater roof covers both outer ways and the diagonal frontage", () => {
  const walls: number[] = [];
  edgewater(boxes(), walls);
  let area = 0;
  for (let i = 0; i < walls.length; i += 42) {
    if (walls[i + 1] !== 17.14 || walls[i + 9] !== 0) continue;
    const x = walls[i]!,
      z = walls[i + 2]!;
    area +=
      Math.abs(
        (walls[i + 14]! - x) * (walls[i + 30]! - z) -
          (walls[i + 28]! - x) * (walls[i + 16]! - z),
      ) * 0.5;
  }
  expect(area).toBeCloseTo(4173);
});

test("the fast ferry lines clear the apron edge and meet both dock posts", () => {
  const { add, data } = boxes();
  fastFerry(add);
  const c = Math.cos(-2.159),
    s = Math.sin(-2.159);
  let crossings = 0,
    ends = 0,
    guides = 0;
  // Project each post onto the horizontal normal of the loaded
  // line. Both post corners and the entire rope must fit.
  for (let i = 0; i < data.length; i += 14) {
    if (data[i + 4] !== 0.207) continue;
    const j = i + (guides % 2 === 0 ? 28 : 14);
    expect(data[j + 10]).toBe(-6);
    const yaw = data[j + 9]! + 2.159;
    const du = c * (data[i]! - data[j]!) + s * (data[i + 2]! - data[j + 2]!);
    const dv = -s * (data[i]! - data[j]!) + c * (data[i + 2]! - data[j + 2]!);
    const half =
      (Math.abs(Math.sin(yaw)) * data[i + 3]! +
        Math.abs(Math.cos(yaw)) * data[i + 5]!) /
      2;
    const gap = Math.abs(du * Math.sin(yaw) - dv * Math.cos(yaw)) - half;
    expect(gap).toBeGreaterThan(data[j + 5]! / 2);
    guides++;
  }
  expect(guides).toBe(4);
  for (let i = 0; i < data.length; i += 14) {
    if (data[i + 10] !== -6) continue;
    const x = data[i]! - 145,
      z = data[i + 2]! - 37;
    const v = 28 - s * x + c * z;
    const half = data[i + 3]! / 2;
    const dy = half * Math.sin(data[i + 11]!);
    const dv = half * Math.cos(data[i + 11]!) * Math.sin(data[i + 9]! + 2.159);
    if (v - dv < 5.915 && v + dv >= 5.915) {
      const y = data[i + 1]! + (dy * (5.915 - v)) / dv;
      expect(y - data[i + 4]! / 2).toBeGreaterThan(3.05);
      crossings++;
    }
    if (v + dv > 6.12) {
      expect(v + dv).toBeLessThan(6.22);
      expect(data[i + 1]! + dy).toBeCloseTo(3.257, 2);
      ends++;
    }
  }
  expect([crossings, ends]).toEqual([2, 2]);
});

test("Bremerton fast ferry has raked twin bows, suspended center bow and two open tunnels", () => {
  const yard = shipyard();
  richPassage(yard);
  const v = yard.vertices;
  expect(v.every(Number.isFinite)).toBe(true);
  const c = Math.cos(-2.159),
    s = Math.sin(-2.159);
  const sidelights = new Set<number>();
  let top = -Infinity,
    water = -Infinity,
    stern = Infinity,
    center = Infinity;
  for (let i = 0; i < v.length; i += 10) {
    const x = v[i]! - 145,
      z = v[i + 2]! - 37,
      y = v[i + 1]!;
    const across = -s * x + c * z + 28,
      along = -(c * x + s * z + 24);
    const paint =
      Math.round(v[i + 6]! * 255) * 65536 +
      Math.round(v[i + 7]! * 255) * 256 +
      Math.round(v[i + 8]! * 255);
    if (paint === 0x158064 || paint === 0xaa2316) {
      expect(across * (paint === 0x158064 ? -1 : 1)).toBeGreaterThan(2.4);
      expect(y).toBeGreaterThan(6);
      expect(y).toBeLessThan(6.4);
      sidelights.add(paint);
    }
    stern = Math.min(stern, along);
    top = Math.max(top, along);
    if (y < 0.1) water = Math.max(water, along);
    if (y < 1.5 && Math.abs(across) < 2) {
      if (Math.abs(across) > 0.74 || along < 4.3 || along > 10.36)
        throw Error("Blocked catamaran tunnel");
      center = Math.min(center, y);
    }
    if (y > 2.32 && y < 4.27 && across > 3.88 && Math.abs(along + 8.65) < 1.1)
      throw Error("Blocked gate");
  }
  expect(sidelights.size).toBe(2);
  expect(center).toBeCloseTo(0.48);
  expect(top - stern).toBeCloseTo(21.95, 1);
  expect(top - water).toBeGreaterThan(1.25);
});

test("market, aquarium and park plantings root in the structures above the piers", () => {
  const district = boxes(),
    plants: number[] = [];
  aquarium(district, plants);
  overlook(district, plants);
  pier58(district, [], plants);
  const { data } = district;
  expect(plants.length % 4).toBe(0);
  expect(plants.length).toBeGreaterThan(0);
  for (let i = 0; i < plants.length; i += 4) {
    const [x, z, root, height] = plants.slice(i, i + 4) as [
      number,
      number,
      number,
      number,
    ];
    expect(height).toBeGreaterThan(0);
    let supported = false;
    for (let j = 0; j < data.length; j += 14) {
      if (Math.abs(data[j + 1]! - root) > data[j + 4]! / 2) continue;
      const dx = x - data[j]!,
        dz = z - data[j + 2]!,
        a = data[j + 9]!;
      if (
        Math.abs(dx * Math.cos(a) + dz * Math.sin(a)) <= data[j + 3]! / 2 &&
        Math.abs(dz * Math.cos(a) - dx * Math.sin(a)) <= data[j + 5]! / 2
      ) {
        supported = true;
        break;
      }
    }
    expect(supported, "Missing planter at " + x + ", " + z).toBe(true);
  }
});

test("distant pier trim stays separated by several depth samples", () => {
  for (const view of [0, 2, 3]) {
    const near = nearPlane(view, 0, 0, 0.45, 16 / 9);
    const steps = (1 / 500 - 1 / 500.07) * near * (2 ** 24 - 1);
    expect(steps).toBeGreaterThan(5);
  }
});

test("long lenses keep the cabin visible when panned inboard", () => {
  for (const aspect of [393 / 650, 16 / 9, 3]) {
    for (const view of [1, 5]) {
      const fov = (view === 1 ? 0.45 : 0.435) / 6;
      expect(nearPlane(view, -2.54, 0, fov, aspect)).toBe(0.2);
      expect(nearPlane(view, Math.PI, 0.6, fov, aspect)).toBe(0.2);
      expect(nearPlane(view, 2 * Math.PI, 0, fov, aspect)).toBeCloseTo(1.55);
      const wide = nearPlane(view, 0, 0, 0.45, aspect);
      if (aspect === 3) expect(wide).toBeLessThan(0.5);
      else expect(wide).toBeGreaterThan(1);
    }
  }
  expect(nearPlane(1, -0.46, 0, 0.075, 16 / 9)).toBeCloseTo(1.55);
});

test("Pier 56 crossbeams meet the underside of the deck and piles reach below water", () => {
  const yard = boxes();
  seattle(yard);
  const members = [];
  for (let i = 0; i < yard.data.length; i += 14) {
    const [x, y, z, w, h, d] = yard.data.slice(i, i + 6) as [
      number,
      number,
      number,
      number,
      number,
      number,
    ];
    if (x < 21308 || x > 21410 || Math.abs(z + 4831) > 21 || y > 3) continue;
    members.push({ x, z, w, d, bottom: y - h / 2, top: y + h / 2 });
  }
  const deck = members.find((m) => m.w > 120 && m.d > 40)!;
  const beams = members.filter((m) => m.d > 35 && m.w < 2);
  expect(beams.length).toBeGreaterThan(8);
  for (const beam of beams) {
    expect(beam.top).toBeGreaterThanOrEqual(deck.bottom);
    const supports = members.filter(
      (m) => m.x === beam.x && m.bottom < 0 && m.top >= beam.bottom,
    );
    expect(supports.some((m) => m.z < beam.z)).toBe(true);
    expect(supports.some((m) => m.z > beam.z)).toBe(true);
  }
});

test("mapped Pier 56 walks have a shared datum and submerged supports", () => {
  let count = 0;
  for (const [x, z, w, d, , pier, a] of geography.blocks as [
    number,
    number,
    number,
    number,
    number,
    number,
    number,
  ][]) {
    if (!pier) continue;
    const yard = boxes();
    if (!pier56Walk(yard, x, z, w, d, a)) continue;
    count++;
    const { data } = yard;
    expect(data.length).toBeGreaterThan(14);
    for (let j = 0; j < data.length; j += 14) {
      expect(data.slice(j + 12, j + 14)).toEqual([20700, -4500]);
      if (j === 0) continue;
      const dx = data[j]! - x,
        dz = data[j + 2]! - z;
      const offset = dz * Math.cos(a) - dx * Math.sin(a);
      if (x === 21391 && offset > 1.9) continue;
      expect(data[j + 1]! - data[j + 4]! / 2).toBeLessThan(0);
      expect(data[j + 1]! + data[j + 4]! / 2).toBeGreaterThanOrEqual(
        data[1]! - data[4]! / 2,
      );
      expect(data[j + 1]! + data[j + 4]! / 2).toBeLessThan(
        data[1]! + data[4]! / 2,
      );
    }
  }
  expect(count).toBe(3);
});

test("Pier 56 keeps the south promenade clear inside its angled railing", () => {
  const yard = boxes();
  seattle(yard);
  const [x, z, w, d, , , a] = geography.blocks.find(
    (b) => b[0] === 21391 && b[1] === -4812,
  )! as [number, number, number, number, number, number, number];
  pier56Walk(yard, x, z, w, d, a);
  const { data } = yard;
  let posts = 0;
  for (let j = 0; j < data.length; j += 14) {
    const dx = data[j]! - x,
      dz = data[j + 2]! - z;
    const u = dx * Math.cos(a) + dz * Math.sin(a);
    const v = dz * Math.cos(a) - dx * Math.sin(a);
    const y = data[j + 1]!,
      h = data[j + 4]!;
    if (y + h / 2 < 3.3 || y - h / 2 > 5.32 || Math.abs(u) > w / 2 - 0.45)
      continue;
    if (v > 0 && v < d / 2 + 0.65) {
      expect(v - data[j + 5]! * 0.5).toBeGreaterThan(d / 2 - 0.24);
      posts++;
    }
  }
  expect(posts).toBeGreaterThan(30);
});

test("Kitsap carries both nameboards against the bridge fascia below the wipers", () => {
  const mesh = kitsap();
  for (const end of [-1, 1]) {
    let back = Infinity,
      face = 0,
      top = 0,
      base = Infinity;
    const wipers = new Set<number>();
    for (let i = 0; i < mesh.length; i += 10) {
      const x = mesh[i]!,
        y = mesh[i + 1]!,
        station = mesh[i + 2]! * end;
      if (station < 32) continue;
      if (mesh[i + 9] === surface.name) {
        back = Math.min(back, station);
        top = Math.max(top, y);
        base = Math.min(base, y);
      }
      if (
        y > 14 &&
        y < 14.4 &&
        Math.abs(x) > 4 &&
        Math.abs(x) < 4.4 &&
        mesh[i + 9] === surface.steel
      )
        face = Math.max(face, station);
      if (
        y > 15.29 &&
        y < 16.18 &&
        mesh[i + 9] === surface.enamel &&
        Math.round(mesh[i + 6]! * 255) === 33
      ) {
        const pane = (x * 7) / (8.1 + (y - 14.99) / 1.34);
        expect(Math.abs(pane - Math.round(pane))).toBeLessThan(0.39);
        wipers.add(Math.round(pane));
      }
    }
    expect(face).toBeGreaterThan(33);
    expect(back - face).toBeGreaterThan(0);
    expect(back - face).toBeLessThan(0.12);
    expect(base).toBeLessThan(14.33);
    expect(top).toBeGreaterThan(14.09);
    expect(top).toBeLessThan(14.99);
    expect(wipers.size).toBe(7);
  }
});

test("Pier 50 leaves both queue connectors open and seats the outer caps on piles", () => {
  const { data, add } = boxes();
  passengerPier(add);
  let piles = 0;
  for (let j = 0; j < data.length; j += 14) {
    const x = data[j]!,
      y = data[j + 1]!,
      z = data[j + 2]!,
      w = data[j + 3]!,
      h = data[j + 4]!,
      d = data[j + 5]!;
    // No individual component, including partly submerged pieces,
    // should exceed the main slab's span along either local axis.
    expect(Math.max(w, d)).toBeLessThanOrEqual(123);
    expect(Math.min(w, h, d)).toBeGreaterThan(0);
    if (w === 2.64) {
      const stem = j + 14;
      expect(data[stem]).toBe(x);
      expect(Math.abs(data[stem + 2]! - z)).toBeLessThan(d / 2);
      expect(data[stem + 1]! + data[stem + 4]! / 2).toBeGreaterThan(y - h / 2);
      expect(data[stem + 1]! - data[stem + 4]! / 2).toBeLessThan(0);
      piles++;
    }
    if (Math.abs(x - 21539) < w / 2 + 2 && y + h / 2 > 3.35 && y - h / 2 < 5.7)
      for (const edge of [-4393.75, -4374.25])
        expect(Math.abs(z - edge)).toBeGreaterThan(d / 2 + 0.4);
  }
  expect(piles).toBe(26);
});

test("Lumen Field arches sit on both bearings across the 720 foot span", () => {
  const district = boxes();
  lumenField(district);
  const a = district.data;
  const rails = new Map<number, number[]>();
  for (let j = 0; j < a.length; j += 14) {
    const x = a[j]!,
      z = a[j + 2]!,
      w = a[j + 3]!,
      h = a[j + 4]!,
      d = a[j + 5]!;
    expect(Math.min(w, h, d)).toBeGreaterThan(0);
    expect(a.slice(j + 12, j + 14)).toEqual([22075, -3685]);
    if (a[j + 10] === -3) {
      const angle = a[j + 9]!;
      const rise =
        (w * Math.abs(Math.sin(angle)) + h * Math.abs(Math.cos(angle))) / 2;
      expect(a[j + 1]! + rise).toBeLessThan(61);
    }
    if (a[j + 10] !== -1 || w !== 1.63) continue;
    const dz = Math.cos(a[j + 9]!) * d * 0.5;
    const points = rails.get(x) ?? [];
    points.push(z - dz, z + dz);
    rails.set(x, points);
  }
  expect(rails.size).toBe(4);
  for (const points of rails.values()) {
    expect(Math.max(...points) - Math.min(...points)).toBeCloseTo(
      720 * 0.3048,
      0,
    );
    for (let i = 2; i < points.length; i += 2)
      expect(points[i]).toBeLessThanOrEqual(points[i - 1]!);
  }
});

test("Harborside trees clear all five fountain basins and stand on raised beds", () => {
  const district = boxes(),
    mesh: number[] = [],
    plants: number[] = [];
  fountainPark(district, mesh, plants);
  expect(plants.length).toBe((27 * 4 + 5 * 3) * 4);
  const sculptures = new Set<number>();
  for (let j = 0; j < mesh.length; j += 14)
    if (mesh[j + 9] === 8) sculptures.add(mesh[j + 8]!);
  expect(sculptures).toEqual(new Set([0, 1, 2, 3, 4]));
  const a = district.data;
  for (let i = 0; i < plants.length; i += 4) {
    const x = plants[i]!,
      z = plants[i + 1]!,
      root = plants[i + 2]!;
    for (let k = 0; k < 5; k++)
      expect(Math.hypot(x + 52 + 12 * k, z - 42 - 14 * k)).toBeGreaterThan(9);
    const across = (14 * (x + 76) + 12 * (z - 70)) / Math.sqrt(340);
    const along = (-12 * (x + 76) + 14 * (z - 70)) / Math.sqrt(340);
    const tall = plants[i + 3]! > 2.2;
    if (across > 0)
      for (const station of [-2, 0, 2])
        expect(Math.abs(along - station * Math.sqrt(340))).toBeGreaterThan(
          1.91 + (tall ? 5.58 / 2 : 1.02),
        );
    let supported = false;
    for (let j = 0; j < a.length; j += 14) {
      const dx = x - a[j]!,
        dz = z - a[j + 2]!;
      const c = Math.cos(a[j + 9]!),
        s = Math.sin(a[j + 9]!);
      const top = 1 - a[j + 11]!;
      if (
        Math.abs(c * dx + s * dz) < (a[j + 3]! * top) / 2 &&
        Math.abs(c * dz - s * dx) < (a[j + 5]! * top) / 2 &&
        Math.abs(a[j + 1]! + 0.5 * a[j + 4]! - root) < 0.1
      )
        supported = true;
    }
    expect(supported).toBe(true);
  }
});

test("Seattle service equipment stays within the rotated roof and shares its datum", () => {
  for (const [x, z, w, d, angle] of [
    [21732, -4497, 40, 37, -0.554],
    [21750, -4469, 31, 40, 1.013],
    [21766, -4442, 16, 16, 2.578],
  ] as const) {
    const district = boxes();
    serviceRoof(district.anchored(x, z), x, z, w, d, 25.2, angle);
    const a = district.data;
    expect(a.length).toBeGreaterThan(0);
    for (let i = 0; i < a.length; i += 14) {
      const dx = a[i]! - x,
        dz = a[i + 2]! - z,
        c = Math.cos(angle),
        s = Math.sin(angle);
      expect(a.slice(i + 12, i + 14)).toEqual([x, z]);
      expect(Math.abs(c * dx + s * dz) + a[i + 3]! / 2).toBeLessThan(w / 2);
      expect(Math.abs(c * dz - s * dx) + a[i + 5]! / 2).toBeLessThan(d / 2);
      expect(a[i + 1]! - a[i + 4]! / 2).toBeGreaterThanOrEqual(25.199);
    }
  }
});

test("recentring the shoreline cache preserves stones in the visible overlap", () => {
  const boat = track.at(900);
  const x = Math.round(boat.x / 150) * 150,
    z = Math.round(boat.z / 150) * 150;
  function visible(cx: number) {
    const data = strand(land, cx, z);
    const nearby: number[] = [];
    for (let i = 0; i < data.length; i += 4) {
      if (Math.hypot(data[i]! - x - 75, data[i + 1]! - z) < 730)
        nearby.push(data[i]!, data[i + 1]!, data[i + 2]!, data[i + 3]!);
    }
    return nearby;
  }
  const before = visible(x);
  expect(before.length).toBeGreaterThan(0);
  expect(visible(x + 150)).toEqual(before);
});

test("Colman queues fit between the stripes and outside all three loading corridors", () => {
  const { vertices } = queue();
  let reach = 0,
    width = 0;
  for (let i = 0; i < vertices.length; i += 10) {
    reach = Math.max(reach, -vertices[i + 2]!);
    width = Math.max(width, Math.abs(vertices[i]!));
  }
  expect(width).toBeLessThan(2.5);
  for (const [x, z] of holdingLanes) {
    const stripe = (z + 4582) / 5.2;
    expect(stripe % 1).toBeCloseTo(0.5);
    expect(x + reach).toBeLessThan(21570);
    for (const slip of [-4547, -4506, -4450])
      expect(Math.abs(z - slip) - width).toBeGreaterThan(9);
  }
});

test("Pier 48 reuses complete queue vehicles within painted parking bays", () => {
  const angle = geography.blocks.find(
    ([x, z]) => x === 21606 && z === -4239,
  )![6]!;
  const groups = parking(angle);
  const { vertices, models } = queue();
  expect(models.length).toBe(groups.length);
  const spaces = new Set<string>();
  for (const [index, group] of groups.entries()) {
    expect(group.length).toBeLessThanOrEqual(4 * 30);
    const { station, start, count } = models[index]!;
    expect(count % 3).toBe(0);
    let width = 0,
      length = 0;
    for (let j = start * 10; j < (start + count) * 10; j += 10) {
      width = Math.max(width, Math.abs(vertices[j]!));
      length = Math.max(length, Math.abs(vertices[j + 2]! - station));
    }
    for (let k = 0; k < group.length; k += 4) {
      const x = group[k]! - 21606,
        z = group[k + 1]! + 4239;
      const c = Math.cos(angle),
        s = Math.sin(angle);
      const u = c * x + s * z - 23.6,
        v = c * z - s * x - 15;
      const i = Math.round(u / 3.21),
        row = Math.round(v / 9.4);
      const yaw = Math.atan2(group[k + 3]!, group[k + 2]!) - angle;
      expect(
        Math.abs(u - i * 3.21) + width + length * Math.abs(Math.sin(yaw)),
      ).toBeLessThan(1.55);
      expect(
        Math.abs(v - row * 9.4) + length + width * Math.abs(Math.sin(yaw)),
      ).toBeLessThan(2.95);
      const id = i + ":" + row;
      expect(spaces.has(id)).toBe(false);
      spaces.add(id);
    }
  }
  expect(spaces.size).toBeGreaterThan(40);
});

test("the stern patrol plants a foot through each turn, stride and loop", () => {
  let before = patrolPose(0);
  let farthest = 0;
  for (let frame = 1; frame <= 54 * 60; frame++) {
    const pose = patrolPose(frame / 60);
    if (!pose.every(Number.isFinite)) throw Error("Invalid patrol pose");
    if (Math.min(pose[3]!, pose[7]!) > 0.00001)
      throw Error("Both boots lifted");
    for (const j of [0, 4]) {
      if (
        pose[j]! < -3.45 ||
        pose[j]! > 0.001 ||
        Math.abs(pose[j + 1]!) > 0.001
      )
        throw Error("Patrol outside clear corridor");
      if (
        Math.abs(pose[j]! - before[j]!) > 0.06 ||
        Math.abs(pose[j + 2]! - before[j + 2]!) > 0.13
      )
        throw Error("Patrol discontinuity");
      farthest = Math.max(farthest, -pose[j]!);
    }
    before = pose;
  }
  expect(farthest).toBeCloseTo(3.44);
  expect(before).toEqual(patrolPose(0));
});

test("a speed change cannot combine a second step with the stern patrol", () => {
  for (let frame = 0; frame < 1200; frame++) {
    const dt = frame / 60;
    const { speed } = track.at(47.74 + dt);
    const pose = apronPose(12 + dt, bowStep(speed, undefined, 0));
    for (const boot of [0, 8]) {
      if (Math.min(pose[boot + 3]!, pose[boot + 7]!) > 0.0001)
        throw Error("Both feet off the apron");
    }
    if (frame === 184) expect(pose.slice(0, 8)).toEqual(patrolPose(12 + dt));
  }
});

test("the bow watch steps at walking pace even when the ship accelerates instantly", () => {
  expect(bowStep(8, undefined, 0)).toBe(1);
  expect(bowStep(8, 0.35, 0)).toBe(0.35);
  for (const target of [0, 1]) {
    let step = 1 - target;
    for (let frame = 1; frame <= 60; frame++) {
      step = bowStep(8 * target, step, 1 / 60);
      expect(Math.abs(step - target)).toBeCloseTo(1 - frame / 60, 5);
    }
  }
});

test("knees stay connected, soles clear the deck and each landing has support", () => {
  const joints = new Float32Array(jointFloats);
  const previous = joints.slice();
  for (let frame = 0; frame <= 54 * 60; frame++) {
    solveGait(apronPose(frame / 60, Math.min(1, frame / 60)), joints);
    for (const base of [0, 20]) {
      const size = base === 0 ? 0.986 : 1.021;
      const heading = (base === 0 ? 3.83159 : 0.69) + joints[base + 3]!;
      let support = false;
      for (const k of [-1, 1]) {
        const j = base + 8 + 4 * k;
        const pitch = joints[j + 3]!;
        const clearance =
          joints[j + 1]! +
          size *
            ((pitch < 0 ? 0.186 : -0.084) * Math.sin(pitch) -
              0.091 * Math.cos(pitch));
        if (clearance < -0.00001) throw Error("Sole below deck");
        if (clearance < 0.00001) support = true;
        const lower = Math.hypot(
          joints[j + 4]! - joints[j]!,
          joints[j + 5]! - joints[j + 1]!,
          joints[j + 6]! - joints[j + 2]!,
        );
        const upper = Math.hypot(
          joints[base]! + k * 0.094 * size * Math.cos(heading) - joints[j + 4]!,
          joints[base + 1]! - joints[j + 5]!,
          joints[base + 2]! +
            k * 0.094 * size * Math.sin(heading) -
            joints[j + 6]!,
        );
        if (!(
          Math.abs(lower - shin * size) < 0.00001 &&
          Math.abs(upper - thigh * size) < 0.00001
        ))
          throw Error("Leg changed length");
        if (
          frame &&
          Math.hypot(
            joints[j + 4]! - previous[j + 4]!,
            joints[j + 5]! - previous[j + 5]!,
            joints[j + 6]! - previous[j + 6]!,
          ) > 0.055
        )
          throw Error("Knee jumped at frame " + frame);
      }
      if (!support) throw Error("No support");
    }
    previous.set(joints);
  }
});

test("the leading knee accepts weight, extends and folds for heel recovery", () => {
  const joints = new Float32Array(jointFloats);
  for (const start of [13, 36]) {
    // Follow the second landing through the next swing on either leg.
    const side = start === 13 ? 1 : -1;
    const ankle = 8 + side * 4;
    function sample(elapsed: number) {
      solveGait(apronPose(start + 1.36 + elapsed, 1), joints);
      const heading = 3.83159 + joints[3]!;
      const reach =
        Math.hypot(
          joints[0]! +
            side * 0.094 * 0.986 * Math.cos(heading) -
            joints[ankle]!,
          joints[1]! - joints[ankle + 1]!,
          joints[2]! +
            side * 0.094 * 0.986 * Math.sin(heading) -
            joints[ankle + 2]!,
        ) / 0.986;
      const knee =
        (Math.acos((reach ** 2 - shin ** 2 - thigh ** 2) / (2 * shin * thigh)) *
          180) /
        Math.PI;
      const pitch = joints[ankle + 3]!;
      const toe =
        joints[ankle + 1]! +
        0.986 * (0.186 * Math.sin(pitch) - 0.091 * Math.cos(pitch));
      return { knee, toe };
    }
    const strike = sample(1.25),
      loaded = sample(1.38),
      stance = sample(1.67),
      swing = sample(2.04),
      passing = sample(2.18);
    expect(strike.knee).toBeLessThan(14);
    expect(loaded.knee).toBeGreaterThan(strike.knee + 5);
    expect(loaded.toe).toBeCloseTo(0, 4);
    expect(stance.knee).toBeLessThan(loaded.knee - 5);
    expect(swing.knee).toBeGreaterThan(53);
    expect(swing.knee).toBeLessThan(66);
    expect(passing.toe).toBeGreaterThan(0.01);
    expect(passing.toe).toBeLessThan(0.03);
  }
});

test("the free arm follows through from shoulder to elbow to wrist in both directions", () => {
  for (const start of [13, 36]) {
    const peak = [-Infinity, -Infinity, -Infinity],
      at = [0, 0, 0];
    let low = Infinity;
    // Isolate a single mid-walk forward swing, away from both pivots.
    for (let i = 0; i <= 120; i++) {
      const t = start + 1.36 + (start === 13 ? 1.8 : 1.2) + i / 120;
      const pose = apronPose(t, 1);
      low = Math.min(low, pose[21]!);
      for (let j = 0; j < 3; j++) {
        if (pose[20 + j]! > peak[j]!) {
          peak[j] = pose[20 + j]!;
          at[j] = t;
        }
      }
    }
    expect(at[1]! - at[0]!).toBeGreaterThan(0.025);
    expect(at[2]! - at[1]!).toBeGreaterThan(0.02);
    expect(at[2]! - at[0]!).toBeLessThan(0.14);
    const arc = ((peak[1]! - low) * 180) / Math.PI;
    expect(arc).toBeGreaterThan(22);
    expect(arc).toBeLessThan(32);
    expect(Math.abs(apronPose(start, 1)[23]!)).toBeGreaterThan(0.1);
    for (const angle of apronPose(start + 8, 1).slice(20, 24))
      expect(angle).toBeCloseTo(0, 6);
  }
});

test("the stern boots leave room for each other during pivots", () => {
  const joints = new Float32Array(jointFloats);
  for (const start of [13, 18.56, 36, 41.56]) {
    for (let frame = 0; frame <= 82; frame++) {
      solveGait(apronPose(start + frame / 60, 1), joints);
      // Find a separating axis for the two oval boot profiles.
      let gap = -Infinity;
      for (let axis = 0; axis < Math.PI; axis += Math.PI / 60) {
        let separation = 0,
          radii = 0;
        for (const j of [4, 12]) {
          const angle = axis - 3.83159 - joints[j + 7]!;
          const forward = Math.sin(angle);
          const centre =
            joints[j]! * Math.cos(axis) +
            joints[j + 2]! * Math.sin(axis) +
            0.986 * 0.051 * forward;
          separation += j === 4 ? centre : -centre;
          radii += 0.986 * Math.hypot(0.072 * Math.cos(angle), 0.14 * forward);
        }
        gap = Math.max(gap, Math.abs(separation) - radii);
      }
      if (!(gap > 0.005))
        throw Error("Boots overlap at " + (start + frame / 60));
    }
  }
});

test("alternates landings while the stern watch keeps moving through each step", () => {
  for (const start of [13, 36]) {
    const direction = start === 13 ? -1 : 1;
    const origin = direction < 0 ? 0 : -3.44;
    const landings = [0.6632, 1.2771, 1.8444, 2.3935, 2.9559, 3.5576];
    for (let beat = 1; beat <= 6; beat++) {
      const t = start + 1.36 + landings[beat - 1]!;
      const pose = apronPose(t, 1);
      expect(pose.length).toBe(27);
      expect(pose[0]! - pose[4]!).toBeCloseTo((beat % 2 ? -1 : 1) * (3.44 / 6));
      expect(pose[16]).toBeCloseTo(
        origin + direction * (beat - 0.5) * (3.44 / 6),
      );
      const travel = apronPose(t + 0.01, 1)[16]! - apronPose(t - 0.01, 1)[16]!;
      expect(direction * travel).toBeGreaterThan(0.017);
    }
  }
});

test("Alaskan Way storefronts leave the roadway clear and rooftop plant stays within each parapet", () => {
  const yard = boxes();
  dockFrontage(yard.anchored);
  let buildings = 0;
  let main: number[] | undefined;
  for (let i = 0; i < yard.data.length; i += 14) {
    const part = yard.data.slice(i, i + 14);
    expect(part[0]! - part[3]! / 2).toBeGreaterThan(21616);
    const plaza = part[0] === 21689 && part[2] === -4395 && part[3] === 29 && part[5] === 44;
    if (plaza || (part[4]! > 18 && part[3]! > 20)) {
      main = part;
      buildings++;
      // The plaza entrance is recessed. Its ground floor now has a
      // separate foundation supporting the full-width upper storeys.
      const foundation = plaza ? yard.data.slice(i + 14, i + 28) : main;
      if (plaza) {
        expect(foundation[0]! - foundation[3]! / 2).toBeCloseTo(21676.3);
        expect(foundation[1]! + foundation[4]! / 2).toBeCloseTo(main[1]! - main[4]! / 2);
        expect(foundation[5]).toBe(main[5]);
      }
      expect(foundation[1]! - foundation[4]! / 2).toBeLessThanOrEqual(-6);
      expect(main.slice(12)).toEqual([21610, -4500]);
      continue;
    }
    if (!main) throw Error("Missing building");
    expect(part.slice(12)).toEqual(main.slice(12));
    const x = main[0]!,
      z = main[2]!;
    const top = main[1]! + main[4]! / 2;
    if (part[1]! + part[4]! / 2 > top + 1.3) {
      expect(Math.abs(part[0]! - x) + part[3]! / 2).toBeLessThan(main[3]! / 2);
      expect(Math.abs(part[2]! - z) + part[5]! / 2).toBeLessThan(main[5]! / 2);
      expect(part[1]! - part[4]! / 2).toBeGreaterThanOrEqual(top + 0.29);
    }
  }
  expect(buildings).toBe(6);
});

test("short center lanes clear the casing door and neighboring mirrors at both ends", () => {
  for (const end of [-1, 1]) {
    const bounds: {
      left: number;
      right: number;
      start: number;
      stop: number;
      center: boolean;
    }[] = [];
    for (const side of [-1, 1])
      apronQueue(side, end, (draw) => {
        const yard = shipyard();
        draw(yard);
        let left = Infinity,
          right = -Infinity,
          start = Infinity,
          stop = -Infinity;
        for (let i = 0; i < yard.vertices.length; i += 10) {
          const across = yard.vertices[i]!,
            along = end * yard.vertices[i + 2]!;
          left = Math.min(left, across);
          right = Math.max(right, across);
          start = Math.min(start, along);
          stop = Math.max(stop, along);
        }
        bounds.push({
          left,
          right,
          start,
          stop,
          center: Math.abs(left + right) < 4 && start < 39,
        });
      });
    const inner = bounds.filter((b) => b.center);
    expect(inner).toHaveLength(2);
    for (const a of inner) {
      expect(a.start - 28.3).toBeGreaterThan(4);
      for (const b of bounds)
        if (a !== b)
          expect(
            Math.max(
              b.left - a.right,
              a.left - b.right,
              b.start - a.stop,
              a.start - b.stop,
            ),
          ).toBeGreaterThan(0.05);
    }
  }
});

test("Kitsap has full-depth rounded vehicle openings including the last bay", () => {
  for (const side of [-1, 1]) {
    const yard = shipyard();
    galleryReturns(yard, side);
    const bays = new Map<string, number[]>();
    for (let i = 0; i < yard.vertices.length; i += 10) {
      const x = yard.vertices[i]! * side,
        y = yard.vertices[i + 1]!,
        z = yard.vertices[i + 2]!;
      const level = y < 5.37 ? 3.96 : 6.53;
      const bay = Math.round(z / 2.18);
      const id = level + "/" + bay;
      const edges = bays.get(id) ?? [
        Infinity,
        -Infinity,
        Infinity,
        -Infinity,
        Infinity,
        -Infinity,
      ];
      edges[4] = Math.min(edges[4]!, y);
      edges[5] = Math.max(edges[5]!, y);
      edges[0] = Math.min(edges[0]!, x);
      edges[1] = Math.max(edges[1]!, x);
      edges[2] = Math.min(edges[2]!, z - bay * 2.18);
      edges[3] = Math.max(edges[3]!, z - bay * 2.18);
      bays.set(id, edges);
      const inward =
        (level - y) * yard.vertices[i + 4]! +
        (bay * 2.18 - z) * yard.vertices[i + 5]!;
      if (inward <= 0) throw Error("Opening faces away from its centre");
    }
    expect(bays.size).toBe(52);
    for (const [key, edges] of bays) {
      expect(key).not.toMatch(/^6\.53\/-?3$/);
      expect(edges[0]).toBeCloseTo(11.722, 4);
      expect(edges[1]).toBeCloseTo(11.815, 4);
      expect(edges[2]).toBeCloseTo(-0.939, 4);
      expect(edges[3]).toBeCloseTo(0.939, 4);
      const lower = key.startsWith("3.96/");
      expect(edges[4]).toBeCloseTo(lower ? 3.024 : 5.844, 4);
      expect(edges[5]).toBeCloseTo(lower ? 4.896 : 7.216, 4);
    }
  }
});

test("gallery vehicles clear the overhead beams, guard rails and next car", () => {
  for (const side of [-1, 1]) {
    for (const level of galleryLevels) {
      let previous = -Infinity;
      for (let i = -5; i <= 5; i++) {
        const yard = shipyard();
        galleryVehicle(
          yard,
          side,
          level,
          i * 5.39 + (level > 4 ? 0.65 : 0),
          i + 6 + (level > 4 ? 13 : 0) + (side > 0 ? 23 : 0),
        );
        let front = -Infinity,
          back = Infinity,
          bottom = Infinity,
          height = 0;
        for (let j = 0; j < yard.vertices.length; j += 10) {
          const x = side * yard.vertices[j]!;
          if (x > 11.17) throw Error("mirror intersects rail");
          bottom = Math.min(bottom, yard.vertices[j + 1]!);
          height = Math.max(height, yard.vertices[j + 1]!);
          front = Math.max(front, yard.vertices[j + 2]!);
          back = Math.min(back, yard.vertices[j + 2]!);
        }
        expect(bottom).toBeCloseTo(level > 4 ? 5.475 : 2.92, 6);
        expect(height).toBeLessThan(level > 4 ? 7.38 : 5);
        expect(back - previous).toBeGreaterThan(0.32);
        previous = front;
      }
    }
  }
});

test("the Pier 53 gangway meets both decks through the rail opening", () => {
  const { data, add } = boxes();
  fireStation(add);
  let slope = false;
  for (let i = 0; i < data.length; i += 14) {
    const [x, y, z, w, h, d] = data.slice(i, i + 6) as [
      number,
      number,
      number,
      number,
      number,
      number,
    ];
    if (Math.abs(z + 4633) < d / 2 + 1.4 && Math.abs(x - 21534) < w / 2 + 0.5) {
      if (data[i + 10] === -3) {
        slope = true;
        const angle = data[i + 9]!;
        for (const sign of [-1, 1]) {
          const dx = (sign * w) / 2;
          expect(
            x + dx * Math.cos(angle) - (h / 2) * Math.sin(angle),
          ).toBeCloseTo(21521.5 + 12.5 * sign);
          expect(
            y + dx * Math.sin(angle) + (h / 2) * Math.cos(angle),
          ).toBeCloseTo(3.18 + 0.38 * sign);
        }
      } else expect(y + h / 2).toBeLessThanOrEqual(3.561);
    }
  }
  expect(slope).toBe(true);
});

test("shoreline profiles preserve surveyed wall heights and share one terrain datum", () => {
  for (const [x, z] of [
    [4377, -3241],
    [4446, -3293],
  ] as const) {
    for (const estimated of [true, false]) {
      const { anchored, data } = boxes();
      shoreHome(anchored(x, z), x, z, 19, 12, 8, 0x796351, 0.37, estimated);
      expect(data.every(Number.isFinite)).toBe(true);
      const top = data[1]! + data[4]! * 0.5;
      if (estimated) expect(top).toBeLessThan(5);
      else expect(top).toBeCloseTo(8);
      for (let i = 0; i < data.length; i += 14)
        expect(data.slice(i + 12, i + 14)).toEqual([x, z]);
    }
  }
});
