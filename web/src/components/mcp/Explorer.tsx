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
      <p>{tool.description}</p>
      <Json title="View tool schema" value={tool} />
      {fields.origin && fields.destination && (
        <label>Crossing
          <select name="route" defaultValue="bremerton-seattle" disabled={busy}>
            {Object.entries(PAIRS).map(([key, pair]) => (
              <option key={key} value={key}>{pair.depName} to {pair.arrName}</option>
            ))}
          </select>
        </label>
      )}
      {fields.service_date && (
        <label>Service date (optional)
          <input name="service_date" disabled={busy} placeholder="YYYY-MM-DD or MM/DD/YYYY" />
          <small>Leave blank for today in Pacific time.</small>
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

export function Explorer() {
  const [tools, setTools] = useState<Tool[]>([]);
  const [selected, setSelected] = useState("check_crossing");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const tool = tools.find((t) => t.name === selected) ?? tools[0];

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
  return (
    <section>
      <h2>Try the tools</h2>
      <div className={styles.stack}>
        {tool ? (
          <>
            <div className={styles.choices} role="group" aria-label="Available tools">
              {tools.map((t) => (
                <button key={t.name} aria-pressed={t === tool} onClick={() => setSelected(t.name)}>{t.name}</button>
              ))}
            </div>
            <Lookup key={tool.name} tool={tool} />
          </>
        ) : (
          <>
            <p>See what an assistant can access. Load the live tool list, inspect the inputs and run a lookup without connecting an app.</p>
            <button className={styles.action} onClick={load} disabled={busy}>{busy ? "Loading…" : "Load tools"}</button>
            {error && <p role="alert">{error}</p>}
          </>
        )}
      </div>
    </section>
  );
}
