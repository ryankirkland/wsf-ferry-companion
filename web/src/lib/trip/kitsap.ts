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

export function fastDay(route: Route, date: string, now: number,
  table?: Timetable, alerts?: Notices) {
  const id = route.fast!;
  const fare = table?.fares?.[id];
  const trips = table?.days?.[date]?.[id];
  const known = table?.v === 1 && date <= table.expires && table.checked <= now + 60000 && now - table.checked < 86400000 &&
    Array.isArray(trips) && trips.every(t => t && Number.isFinite(new Date(t.depart).getTime()) && Number.isFinite(t.depart) &&
      Number.isFinite(new Date(t.arrive).getTime()) && Number.isFinite(t.arrive) && t.arrive > t.depart && soundDate(new Date(t.depart)) === date);
  const fresh = alerts?.v === 1 && now - alerts.asOf < 600000 && alerts.asOf <= now + 60000 &&
    Array.isArray(alerts.items) && alerts.items.every(n => n && Array.isArray(n.routes) &&
      typeof n.title === "string" && typeof n.body === "string" && Array.isArray(n.periods) &&
      n.periods.every(p => Array.isArray(p) && Number.isFinite(p[0]) && Number.isFinite(new Date(p[0]).getTime()) &&
        (p[1] === null || (Number.isFinite(p[1]) && Number.isFinite(new Date(p[1]).getTime())))));
  const notices = fresh ? alerts.items.filter(n => n.routes.includes(id) &&
    n.periods.some(([from, to]) => soundDate(new Date(from)) <= date &&
      (to === null || soundDate(new Date(to - 1)) >= date))) : [];
  const items = (known ? trips : []).map(t => {
    const cancelled = notices.some(n => n.suspended === true &&
      n.periods.some(([from, to]) => from <= t.depart && (to === null || t.depart < to)));
    const sailing: Sailing = {
      fast: { arrival: t.arrive, from: dock(route.depName), to: dock(route.arrName),
        fare: typeof fare === "string" && /^\d+(\.\d{1,2})?$/.test(fare) ? "$" + fare.replace(/\.00$/, "") : null },
      depart: new Date(t.depart).toISOString(), depart_ms: t.depart,
      vessel: "Fast Ferry", vessel_id: 0, pos_num: null, accessible: false,
      loading_rule: 1, after_midnight: false, added: false, notes: [],
    };
    const signal: Signal = { live: false, tone: "muted", detail: null, headline: "Scheduled",
      state: cancelled ? "cancelled" : t.depart <= now ? "gone" : "comfortable" };
    return { sailing, signal, cancelledReason: cancelled ? "Fast Ferry service suspended" : null };
  });
  return { items, notices, known, fresh };
}
