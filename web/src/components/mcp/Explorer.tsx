"use client";

import { useState, type FormEvent } from "react";
import { PAIRS } from "@/lib/trip/pairs";
import { requestTools, runTool, type Tool } from "./client";
import styles from "./mcp.module.css";

function Json({ title, value }: { title: string; value: unknown }) {
  return (
    <details>
      <summary>{title}</summary>
      <pre className={styles.snippet}>{JSON.stringify(value, null, 2)}</pre>
    </details>
  );
}

function Lookup({ tool }: { tool: Tool }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<Record<string, unknown>>();
  const fields = tool.inputSchema.properties;
  function clear() {
    setError("");
    setResult(undefined);
  }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const args: Record<string, string> = {};
    const pair = PAIRS[String(data.get("route"))];
    if (pair) {
      args.origin = pair.depName;
      args.destination = pair.arrName;
    }
    const date = String(data.get("service_date") ?? "").trim();
    if (date) args.service_date = date;
    clear();
    setBusy(true);
    try {
      setResult(await runTool(AbortSignal.timeout(27000), tool.name, args));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className={styles.stack} onSubmit={submit} onChange={clear}>
      <code className={styles.method}>POST /mcp · tools/call</code>
      <p>{tool.description}</p>
      <Json title="View tool schema" value={tool} />
      <strong>Parameters</strong>
      {Object.keys(fields).length === 0 && <p>No parameters required.</p>}
      {fields.origin && fields.destination && (
        <label>Crossing
          <select name="route" defaultValue="bremerton-seattle" disabled={busy}>
            {Object.entries(PAIRS).map(([key, pair]) => (
              <option key={key} value={key}>{pair.depName} to {pair.arrName}</option>
            ))}
          </select>
          <small><code>origin</code> and <code>destination</code> · required strings</small>
        </label>
      )}
      {fields.service_date && (
        <label>Service date (optional)
          <input name="service_date" disabled={busy} placeholder="YYYY-MM-DD or MM/DD/YYYY" />
          <small><code>service_date</code> · string. Leave blank for today in Pacific time.</small>
        </label>
      )}
      <button className={styles.action} disabled={busy}>{busy ? "Looking up…" : "Run tool"}</button>
      {error && <p role="alert">{error}</p>}
      {result && (
        <div className={styles.stack} role="status">
          {result.destinations_by_origin ? (
            <p>Available service dates from {String(result.first_service_date)} to {String(result.last_service_date)}.</p>
          ) : null}
          {Array.isArray(result.scheduled_departures) && (
            <p>{result.scheduled_departures.length} schedule entries for {String(result.service_date)}. Check individual statuses and adjustments below.</p>
          )}
          {result.destinations_by_origin ? null : <Coverage notices={result.current_bulletins ?? result} />}
          <strong>Tool result</strong>
          <pre className={styles.snippet}>{JSON.stringify(result, null, 2)}</pre>
        </div>
      )}
    </form>
  );
}

function Coverage({ notices }: { notices: unknown }) {
  const { coverage, items } = notices as { coverage?: string; items?: unknown[] };
  if (!Array.isArray(items)) return <p>Current bulletins are unavailable.</p>;
  return <p>{items.length} current bulletins. {coverage === "systemwide_only" ? "Only systemwide notices are available." : "Check dates and direction before traveling."}</p>;
}

// Keep the reference readable without spending a shared request on every visit.
const reference = [
  ["list_routes", "Find direct crossings and available service dates."],
  ["check_crossing", "See a Pacific service day’s schedule, including overnight sailings and current notices."],
  ["get_alerts", "Read current route and systemwide service bulletins."],
] as const;

export function Explorer() {
  const [tools, setTools] = useState<Tool[]>([]);
  const [selected, setSelected] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const tool = tools.find((t) => t.name === selected);

  async function load() {
    setBusy(true);
    setError("");
    try {
      setTools(await requestTools(AbortSignal.timeout(27000)));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  function toggle(name: string) {
    const next = selected === name ? undefined : name;
    setSelected(next);
    if (next && !tools.length && !busy && !error) void load();
  }

  return (
    <section>
      <h2>Try the tools</h2>
      <div className={styles.stack}>
        <p>Expand a tool to inspect its schema and run a live request.</p>
        <div className={styles.operations}>
          {reference.map(([name, summary]) => {
            const open = selected === name;
            return (
              <div className={styles.operation} key={name}>
                <button type="button" className={styles.toggle} aria-expanded={open}
                  aria-controls={name} onClick={() => toggle(name)}>
                  <span className={styles.badge}>POST</span>
                  <span><code>{name}</code><span className={styles.summary}>{summary}</span></span>
                  <svg width="18" height="18" viewBox="0 0 20 20" aria-hidden="true">
                    <path d="m4 7 6 6 6-6" fill="none" stroke="currentColor" strokeWidth="2" />
                  </svg>
                </button>
                <div id={name} hidden={!open} className={styles.panel}>
                  {open && (busy ? <p role="status">Loading live schema…</p> : tool ? (
                    <Lookup tool={tool} />
                  ) : (
                    <div className={styles.stack}>
                      <p role="alert">{error || "This tool is currently unavailable."}</p>
                      <button className={styles.action} onClick={load}>Retry</button>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
        <div className={styles.limits}>
          <strong>Shared rate limit</strong>
          <p>All clients and tools share 2 requests per second on <code>POST /mcp</code>, with bursts of up to 12 requests. Avoid polling. If you receive HTTP 429, wait and double the delay between retries.</p>
        </div>
        <small>WSF schedules can change. Check notice dates and directions with <a href="https://wsdot.wa.gov/travel/washington-state-ferries">WSF</a> before traveling. These tools don’t track live departures, book tickets, send notifications or cover Kitsap Fast Ferries.</small>
      </div>
    </section>
  );
}
