import { ChoicePicker } from "../ChoicePicker";
import type { AlertRoute } from "@/lib/trip/alert-groups";

export function AlertRoutePicker({ routes, value, onSelect, preferred }: {
  routes: Map<number, AlertRoute>;
  preferred?: number;
  value: string;
  onSelect: (value: string) => void;
}) {
  const options = [...routes].sort(([, a], [, b]) => a.label.localeCompare(b.label));
  const codes = options.filter(([, item]) => !item.terminals.length);
  const label = value === "" ? "All routes" : value === "system" ? "Systemwide only"
    : routes.get(Number(value))?.label ?? `WSF route ${value}`;

  return (
    <ChoicePicker alerts title="Filter by route" label={`Filter by route, ${label}`}
      trigger={<>{label}<span aria-hidden="true">⌄</span></>}
      preferred={String(preferred)} value={value} onSelect={onSelect}
      choices={[
        { id: "", text: "All routes" },
        { id: "system", text: "Systemwide only" },
        ...options.filter(([, item]) => item.terminals.length).map(([id, item]) => ({ id: String(id), text: item.label })),
        ...codes.map(([id, item], index) => ({
          id: String(id), text: item.label, section: index === 0 ? "Other WSF routes" : undefined,
        })),
      ]} />
  );
}
