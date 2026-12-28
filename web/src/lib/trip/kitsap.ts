import type { Route } from "./routes";
import type { Sailing } from "./types";
import type { Signal } from "./signal";
import { soundDate } from "@/lib/time/sound-time";

type Trip = { trip: string; depart: number; arrive: number };
export type Timetable = {
  v: 1; checked: number; expires: string; fares: Record<string, string>;
  days: Record<string, Record<string, Trip[]>>;
};
export type Notice = {
  title: string; body: string; routes: string[]; suspended: boolean;
  periods: [number, number | null][];
};
export type Notices = { v: 1; asOf: number; items: Notice[] };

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
  // An advisory expiry can be the next repair update, not a reopening.
  // Keep the warning only while the operator still reports the closure.
  const uncertain = applicable.filter(n => n.suspended === true &&
    /until (?:further notice|.*repair)|no (?:estimated|confirmed) (?:date|time)|do not have an estimated date/i.test(n.title + " " + n.body) &&
    n.periods.some(([from, to]) => from <= now && to !== null));
  const notices = applicable.filter(n => uncertain.includes(n) ||
    n.periods.some(([from, to]) => soundDate(new Date(from)) <= date &&
      (to === null || (to > now && soundDate(new Date(to - 1)) >= date))));
  const items = (known ? trips : []).map(t => {
    const cancelled = applicable.some(n => n.suspended === true &&
      n.periods.some(([from, to]) => from <= t.depart && (to === null || t.depart < to)));
    const unconfirmed = !cancelled && (!fresh || uncertain.some(n =>
      n.periods.some(([from, to]) => from <= now && to !== null && t.depart >= to)));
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
    return { sailing, signal, cancelledReason: cancelled ? "Fast Ferry service suspended" : null };
  });
  const port = route.depName === "Seattle" ? route.arrName : route.depName;
  const source = "https://www.kitsaptransit.com/service/fast-ferry/" + port.toLowerCase() + "-fast-ferry";
  return { items, notices, known, fresh, source, uncertain: uncertain.length > 0 };
}
