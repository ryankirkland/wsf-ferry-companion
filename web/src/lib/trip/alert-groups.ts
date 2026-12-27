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
  // Seasonal IDs may be missing from the pairs index. Keep their bulletins
  // readable without offering a long list of numeric IDs in the picker.
  for (const alert of alerts) {
    if (alert.all_routes || alert.route_ids.length !== 1) continue;
    const id = alert.route_ids[0]!;
    if (!routes.has(id)) routes.set(id, { label: `WSF route ${id}`, terminals: [] });
  }
  return routes;
}

export const SYSTEM = "Systemwide";
export const SHARED = "Multiple routes";
export const OTHER = "Route not specified";

export function groupAlerts(
  alerts: AlertItem[], routes: Map<number, AlertRoute>, selected: string, search: string,
) {
  const groups = new Map<string, AlertItem[]>();
  const terms = search.toLowerCase().trim().split(/\s+/);
  for (const alert of alerts) {
    const ids = [...new Set(alert.route_ids)];
    const system = alert.all_routes;
    if (selected === "system" && !system) continue;
    if (selected && selected !== "system" && !system && !ids.includes(Number(selected))) continue;
    const known = ids.flatMap((id) => {
      const route = routes.get(id);
      return route && route.terminals.length ? [route] : [];
    });
    const label = system ? SYSTEM : selected ? routes.get(Number(selected))!.label
      : !ids.length ? OTHER
      : known.length === 1 ? known[0]!.label
      : ids.length === 1 ? `WSF route ${ids[0]}` : SHARED;
    const text = [label, alert.title, alert.text, alert.body,
      ...known.flatMap((route) => route.terminals)].join(" ").toLowerCase();
    if (!terms.every((term) => text.includes(term))) continue;
    const group = groups.get(label) ?? [];
    group.push(alert);
    groups.set(label, group);
  }
  const priority = (label: string) => label === SYSTEM ? 0 : label === SHARED ? 2 : label === OTHER ? 3 : 1;
  return [...groups].sort(([a], [b]) => priority(a) - priority(b) || a.localeCompare(b));
}
