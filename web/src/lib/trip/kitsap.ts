import type { Route } from "./routes";
import type { Sailing } from "./types";
import type { Signal } from "./signal";
import { soundDate } from "@/lib/time/sound-time";

type Trip = { service?: string; trip: string; depart: number; arrive: number };
export type Timetable = {
  v: 1; checked: number; expires: string; fares: Record<string, string>;
  days: Record<string, Record<string, Trip[]>>;
};
export type Notice = {
  title: string; body: string; routes: string[]; suspended: boolean;
  periods: [number, number | null][];
};
type Cancellation = { route: string; trip: string; service: string };
type Suspension = {
  title: string; body: string; lastReported: number;
  alertExpiresAt: number | null; estimatedRestoration: number | null;
};
export type Notices = {
  suspensions?: Record<string, Suspension>;
  v: 1; asOf: number; items: Notice[];
  updates?: { asOf: number; cancellations: Cancellation[] } | null;
};

function dock(name: string) {
  if (name === "Seattle") return "Pier 50";
  return name === "Bremerton" ? "Fast Ferry Dock" : name + " dock";
}

function validTime(value: number) {
  return Number.isFinite(value) && Number.isFinite(new Date(value).getTime());
}

export function fastDay(route: Route, date: string, now: number,
  table?: Timetable, alerts?: Notices) {
  const id = route.fast!;
  const fare = table?.fares?.[id];
  const trips = table?.days?.[date]?.[id];
  const known = table?.v === 1 && date <= table.expires &&
    table.checked <= now + 60000 && now - table.checked < 86400000 &&
    Array.isArray(trips) && trips.every(t => t && validTime(t.depart) && validTime(t.arrive) &&
      t.arrive > t.depart && soundDate(new Date(t.depart)) === date);
  const fresh = alerts?.v === 1 && now - alerts.asOf < 600000 && alerts.asOf <= now + 60000 &&
    Array.isArray(alerts.items) && alerts.items.every(n => n && Array.isArray(n.routes) &&
      typeof n.title === "string" && typeof n.body === "string" && typeof n.suspended === "boolean" && Array.isArray(n.periods) && n.periods.length > 0 &&
      n.periods.every(p => Array.isArray(p) && validTime(p[0]) &&
        (p[1] === null || (validTime(p[1]) && p[1] > p[0]))));
  const applicable = fresh ? alerts.items.filter(n => n.routes.includes(id)) : [];
  const active = applicable.find(n => n.suspended &&
    n.periods.some(([from, to]) => from <= now && (to === null || now < to)));
  const prior = alerts?.suspensions?.[id];
  // Old snapshots can still contain the expired repair bulletin during rollout.
  const legacy = !alerts?.suspensions && applicable.find(n => n.suspended &&
    /until (?:further notice|.*repair)|no (?:estimated|confirmed) (?:date|time)/i.test(n.title + " " + n.body) &&
    n.periods.some(([from]) => from <= now));
  const pending = active ? undefined : prior || legacy || undefined;
  const notices = applicable.filter(n =>
    n.periods.some(([from, to]) => soundDate(new Date(from)) <= date &&
      (to === null || (to > now && soundDate(new Date(to - 1)) >= date))));
  const updates = alerts?.updates;
  const current = updates && updates.asOf <= now + 60000 && now - updates.asOf < 600000 &&
    Array.isArray(updates.cancellations);
  const updatesMissing = fresh && alerts.updates !== undefined && !current;
  const cancellations = current ? updates.cancellations.filter(c =>
    c?.route === id && typeof c.trip === "string" && c.trip && typeof c.service === "string") : [];
  const today = soundDate(new Date(now));
  const items = (known ? trips : []).map(t => {
    const suspended = applicable.some(n => n.suspended === true &&
      n.periods.some(([from, to]) => from <= t.depart && (to === null || t.depart < to)));
    // Trip IDs recur. A late trip can belong to the previous service day.
    const cancelled = suspended || cancellations.some(c => c.trip === t.trip &&
      /^\d{8}$/.test(c.service) && c.service === t.service);
    const ambiguous = date === today && cancellations.some(c => c.trip === t.trip &&
      (!c.service || !t.service));
    const unconfirmed = !cancelled && (!fresh || updatesMissing || ambiguous || !!pending || !!active);
    const cutoffPassed = t.depart - 120000 <= now;
    const warning = unconfirmed ? "Unconfirmed" : cutoffPassed ? "Boarding cutoff passed" : undefined;
    const sailing: Sailing = {
      fast: { warning, arrival: t.arrive, from: dock(route.depName), to: dock(route.arrName),
        fare: typeof fare === "string" && /^\d+(\.\d{1,2})?$/.test(fare) ? "$" + fare.replace(/\.00$/, "") : null },
      depart: new Date(t.depart).toISOString(), depart_ms: t.depart,
      vessel: "Fast Ferry", vessel_id: 0, pos_num: null, accessible: false,
      loading_rule: 1, after_midnight: false, added: false, notes: [],
    };
    const signal: Signal = { live: false, tone: "muted", detail: null, headline: "Scheduled",
      state: cancelled ? "cancelled" : t.depart <= now ? "gone" : "comfortable" };
    return { sailing, signal, cancelledReason: suspended ? "Fast Ferry service suspended" : cancelled ? "Kitsap Transit cancelled this sailing" : null };
  });
  const port = route.depName === "Seattle" ? route.arrName : route.depName;
  const source = "https://www.kitsaptransit.com/service/fast-ferry/" + port.toLowerCase() + "-fast-ferry";
  return { items, notices, known, fresh, source,
    alternate: (id === "402" || id === "405") && known && trips.length > 0 ? source + "-wsf-2-boat-schedule" : null,
    updatesMissing, active, pending };
}
