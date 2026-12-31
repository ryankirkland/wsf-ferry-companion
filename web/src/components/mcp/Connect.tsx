"use client";

import { useState } from "react";
import { endpoint } from "./client";
import styles from "./mcp.module.css";

const prompt = `Connect my assistant to the read-only Sound Ferries MCP server at ${endpoint} using Streamable HTTP. No API key is needed. List its tools, then check today’s Bremerton to Seattle schedule and service alerts.`;
const options = {
  "Agent prompt": [ "Paste this into an agent that can configure MCP. Review the connection before approving it.", prompt ],
  Codex: ["Run in your terminal, then open a new session and type /mcp to verify.", `codex mcp add sound-ferries --url ${endpoint}`],
  "Claude Code": ["Run in your terminal, then use /mcp to verify the connection.", `claude mcp add --transport http sound-ferries ${endpoint}`],
  "ChatGPT": ["If your workspace allows custom MCP apps, create one in settings with this server URL and no authentication.", endpoint],
  "Other apps": ["Add a remote MCP server with Streamable HTTP and no authentication. Use this URL.", endpoint],
} as const;

export function Connect() {
  const [choice, setChoice] = useState<keyof typeof options>("Agent prompt");
  const [hint, setHint] = useState("");
  const [instructions, text] = options[choice];
  const label = choice === "Agent prompt" ? "prompt" : text === endpoint ? "URL" : "command";

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setHint("Copied");
    } catch {
      setHint("Select the text above and copy it manually.");
    }
  }

  return (
    <section>
      <h2>Connect your assistant</h2>
      <div className={styles.stack}>
        <div className={styles.choices} role="group" aria-label="Connection method">
          {(Object.keys(options) as (keyof typeof options)[]).map((key) => (
            <button key={key} aria-pressed={choice === key} onClick={() => { setChoice(key); setHint(""); }}>{key}</button>
          ))}
        </div>
        <p>{instructions}</p>
        <div className={styles.snippet} data-code={choice !== "Agent prompt"}>{text}</div>
        <div className={styles.actions}>
          <button className={styles.action} onClick={copy}>Copy {label}</button>
          <span role="status">{hint}</span>
        </div>
      </div>
    </section>
  );
}
