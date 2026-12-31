"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { API_ORIGIN } from "@/config";
import account from "@/components/account/account.module.css";
import trip from "@/components/trip/trip.module.css";
import styles from "./support.module.css";

type Reply = { ticket: string; token: string };

export function MessageForm({ reply }: { reply?: Reply }) {
  const from = useSearchParams().get("from") ?? "";
  const page = /^\/(?:[a-z0-9-]+\/)*$/.test(from) && from.length <= 150 ? from : "/feedback/";
  const [state, setState] = useState<"ready" | "busy" | "sent">("ready");
  const [error, setError] = useState("");
  if (state === "sent") {
    return <div className={account.card} role="status">
      <strong>{reply ? "Reply sent from hello@soundferries.com." : "Thanks for helping improve Sound Ferries."}</strong>
      {!reply && <p>Your message was sent. If you left an email address, we can follow up there.</p>}
    </div>;
  }
  return (
    <form className={account.card + " " + styles.form} onSubmit={async (event) => {
      event.preventDefault();
      if (state === "busy") return;
      const data = Object.fromEntries(new FormData(event.currentTarget));
      setState("busy");
      setError("");
      try {
        const response = await fetch(API_ORIGIN + (reply ? "/v1/support/reply" : "/v1/feedback"), {
          method: "POST",
          headers: { "content-type": "application/json", ...(reply ? { authorization: reply.token } : {}) },
          body: JSON.stringify({ ...data, ...(reply ? { ticket: reply.ticket } : { page }) }),
          signal: AbortSignal.timeout(15000),
        });
        if (response.status !== (reply ? 200 : 202)) {
          const result = await response.json().catch(() => null);
          setError(result?.error || "Could not send. Please try again.");
          setState("ready");
          return;
        }
        setState("sent");
      } catch {
        setError("Could not confirm delivery. Check your connection and try again.");
        setState("ready");
      }
    }}>
      {reply ? <>
        <strong>Reply as hello@soundferries.com</strong>
        <label>Contact address from notification<input name="recipient" type="email" required autoComplete="off" /></label>
      </> : <>
        <label>What’s this about?
          <select name="topic" required defaultValue="">
            <option value="" disabled>Choose a topic</option>
            {["Schedule or fare","Bug","Suggestion","Account or alerts","Other"].map(t => <option key={t}>{t}</option>)}
          </select>
        </label>
        <label className={styles.trap} aria-hidden="true">Website<input name="website" tabIndex={-1} autoComplete="off" /></label>
      </>}
      <label>Message
        <textarea name="message" required rows={reply ? 4 : 3} maxLength={3000}
          placeholder={reply ? "Write your response" : "For a sailing, include the route, date and time."} />
      </label>
      {!reply && <>
        <label>Email for a reply (optional)<input type="email" name="email" autoComplete="email" maxLength={254} /></label>
        <small>We’ll include the page {page} with your message. Please leave out passwords, codes and payment details.</small>
      </>}
      {error && <p role="alert" className={account.error}>{error}</p>}
      <button className={trip.go} disabled={state === "busy"}>{state === "busy" ? "Sending…" : reply ? "Send reply" : "Send message"}</button>
    </form>
  );
}
