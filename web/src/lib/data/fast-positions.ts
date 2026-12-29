import { STALE_S } from "@/config";
import { FAST_ROUTES, FAST_UNASSIGNED } from "@/lib/map/routes";
import { ROUTES } from "@/lib/trip/routes";
import { fastFerries } from "./fast-ferries";
import type { VesselFix } from "./types";

const FAST_CURRENT_S = 150;

export function currentFastPosition(fix: VesselFix, now: number) {
  if (!fix.fast || fix.state === "stale") return false;
  const age = Math.floor(now / 1000) - fix.fast.at;
  return age >= -15 && age <= FAST_CURRENT_S;
}

const services = new Map(Object.entries(ROUTES).filter(([, r]) => r.fast)
  .map(([slug, r]) => [r.fast!, { slug, ...r }]));
const roster = new Map(fastFerries.map(f => [f.slug, f]));

interface Position {
  boat: string;
  at: number;
  lat: number;
  lon: number;
  speed_kn: number | null;
  bearing: number | null;
  route: string | null;
  routeUntil?: number | null;
  unverified?: boolean;
  inferredRoute?: string;
}

export function fastPositions(value: unknown, now: number): VesselFix[] | null {
  const doc = value as { v: number; positions: Position[]; asOf: number } | null;
  if (doc?.v !== 1 || !Array.isArray(doc.positions) || !Number.isFinite(doc.asOf) ||
      doc.asOf * 1000 > now + 60000 || now - doc.asOf * 1000 > STALE_S * 1000) return null;
  const fixes = new Map<number, VesselFix>();
  for (const p of doc.positions) {
    const boat = roster.get(p?.boat);
    if (!boat || !Number.isFinite(p.at) || !Number.isFinite(p.lat) || !Number.isFinite(p.lon) ||
      !(p.lat > 47.3 && p.lat < 48 && p.lon > -123 && p.lon < -122.2)) continue;
    const age = Math.floor(now / 1000) - p.at;
    if (age < -15 || age > STALE_S || (fixes.get(boat.id)?.fast?.at ?? 0) >= p.at) continue;
    const current = p.routeUntil === undefined ||
      (Number.isFinite(p.routeUntil) && p.routeUntil! * 1000 > now);
    const service = p.route && current && age <= FAST_CURRENT_S ? services.get(p.route) : undefined;
    const route = service && FAST_ROUTES.find(r =>
      r.terminals.includes(service.dep) && r.terminals.includes(service.arr));
    const speed = typeof p.speed_kn === "number" && p.speed_kn >= 0 && p.speed_kn <= 49
      ? p.speed_kn : null;
    const heading = typeof p.bearing === "number" && p.bearing >= 0 && p.bearing <= 360
      ? p.bearing : null;
    const inferred = p.route === null && p.inferredRoute && age <= FAST_CURRENT_S && speed !== null && speed >= 5 && heading !== null
      ? services.get(p.inferredRoute) : undefined;
    fixes.set(boat.id, {
      id: boat.id, name: boat.name, lat: p.lat, lon: p.lon,
      age_s: Math.max(0, age), speed: speed ?? 0, heading: heading ?? 0,
      state: age > FAST_CURRENT_S ? "stale" : speed !== null && speed >= 1 ? "underway" : "docked",
      dep: service?.dep ?? 0, arr: service?.arr ?? null, routes: [route?.abbrev ?? FAST_UNASSIGNED],
      insvc: !!service, sched: null, eta: null, eta_basis: null, left: null, pos: null,
      fast: { at: p.at, inferred, routeMissing: p.route === null && !p.unverified, speed, heading, service },
    });
  }
  return [...fixes.values()];
}
