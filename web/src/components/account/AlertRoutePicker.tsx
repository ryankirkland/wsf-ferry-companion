import { useRef } from "react";
import type { AlertRoute } from "@/lib/trip/alert-groups";
import styles from "./alerts.module.css";

export function AlertRoutePicker({ routes, value, onSelect, preferred }: {
  routes: Map<number, AlertRoute>;
  preferred?: number;
  value: string;
  onSelect: (value: string) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const options = [...routes].sort(([, a], [, b]) => a.label.localeCompare(b.label));
  const codes = options.filter(([, item]) => !item.terminals.length);
  const label = value === "" ? "All routes" : value === "system" ? "Systemwide only"
    : routes.get(Number(value))?.label ?? `WSF route ${value}`;

  function open(event: React.MouseEvent<HTMLButtonElement>) {
    event.currentTarget.focus({ preventScroll: true });
    const panel = dialog.current!;
    panel.showModal();
    const current = panel.querySelector<HTMLButtonElement>('[data-preferred]') ?? panel.querySelector<HTMLButtonElement>('[aria-pressed="true"]');
    current?.focus({ preventScroll: true });
    current?.scrollIntoView({ block: "nearest" });
  }

  function option(id: string, text: string) {
    return (
      <button key={id} type="button" data-guide="alertRoute" data-preferred={String(preferred) === id || undefined} value={id} aria-pressed={value === id}
        onClick={() => {
          onSelect(id);
          dialog.current?.close();
        }}>
        {text}{String(preferred) === id && <small>Your crossing</small>}
        {value === id && <span aria-hidden="true">✓</span>}
      </button>
    );
  }

  return (
    <>
      <button className={styles.filterButton} type="button" data-guide="alerts" aria-haspopup="dialog"
        aria-label={`Filter by route, ${label}`} onClick={open}>
        {label}<span aria-hidden="true">⌄</span>
      </button>
      <dialog className={styles.routePicker} ref={dialog} aria-labelledby="alert-route-title"
        onClick={e => { if (e.target === e.currentTarget) e.currentTarget.close(); }}>
        <div>
          <header>
            <h2 id="alert-route-title">Filter by route</h2>
            <button type="button" aria-label="Close route filter" onClick={() => dialog.current?.close()}>×</button>
          </header>
          <div className={styles.routeChoices}>
            {option("", "All routes")}
            {option("system", "Systemwide only")}
            {options.filter(([, item]) => item.terminals.length).map(([id, item]) => option(String(id), item.label))}
            {codes.length > 0 && <h3>Other WSF routes</h3>}
            {codes.map(([id, item]) => option(String(id), item.label))}
          </div>
        </div>
      </dialog>
    </>
  );
}
