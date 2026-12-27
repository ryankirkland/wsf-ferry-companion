import type { AlertItem, PairsIndex } from "./types";

export interface AlertRoute {
  label: string;
  terminals: string[];
}

// San Juan sailings share a route ID across several terminal pairs.
// Using just the first pair would hide the other islands from search.
export function alertRoutes(index: PairsIndex | null, alerts: AlertItem[]) {
  const names = new Map<number, Set<string>>();
  for (const pair of index?.pairs ?? []) {
    if (typeof pair.route_id !== "number") continue;
    const stops = names.get(pair.route_id) ?? new Set<string>();
    for (const name of [pair.dep_name, pair.arr_name]) {
      if (typeof name === "string" && name.trim()) stops.add(name);
    }
    names.set(pair.route_id, stops);
  }
  const routes = new Map<number, AlertRoute>();
  for (const [id, stops] of names) {
    const terminals = [...stops].sort();
    if (terminals.length < 2) continue;
    const label = terminals.includes("Anacortes") && terminals.length > 2
      ? "Anacortes & San Juan Islands" : terminals.join(" ↔ ");
    routes.set(id, { label, terminals });
  }
  // Seasonal IDs may be missing from the pairs index. Keep each one filterable.
  for (const alert of alerts) {
    if (alert.all_routes) continue;
    for (const id of alert.route_ids) {
      if (!routes.has(id)) routes.set(id, { label: `WSF route ${id}`, terminals: [] });
    }
  }
  return routes;
}

export const SYSTEM = "Systemwide";
export const SHARED = "Multiple routes";

export function groupAlerts(
  alerts: AlertItem[], routes: Map<number, AlertRoute>, selected: string, search: string,
) {
  const groups = new Map<string, AlertItem[]>();
  const terms = search.toLowerCase().trim().split(/\s+/);
  for (const alert of alerts) {
    const ids = [...new Set(alert.route_ids)];
    // Match the notifier when WSF supplies no route restriction.
    const system = alert.all_routes || !ids.length;
    if (selected === "system" && !system) continue;
    if (selected && selected !== "system" && !system && !ids.includes(Number(selected))) continue;
    const route = selected ? Number(selected) : ids[0];
    const label = system ? SYSTEM
      : !selected && ids.length > 1 ? SHARED
      : routes.get(route!)!.label;
    const text = [label, alert.title, alert.text, alert.body,
      ...ids.flatMap((id) => routes.get(id)?.terminals ?? [])].join(" ").toLowerCase();
    if (!terms.every((term) => text.includes(term))) continue;
    const group = groups.get(label) ?? [];
    group.push(alert);
    groups.set(label, group);
  }
  const priority = (label: string) => label === SYSTEM ? 0 : label === SHARED ? 2 : 1;
  return [...groups].sort(([a], [b]) => priority(a) - priority(b) || a.localeCompare(b));
}
