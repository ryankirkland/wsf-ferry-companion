"use client";

import { useState } from "react";
import { signIn } from "@/lib/auth/cognito";
import { API_ORIGIN } from "@/config";
import styles from "./account.module.css";
import support from "@/components/support/support.module.css";

export function DeleteAccount({ email, onDeleted }: { email: string; onDeleted: () => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  return (
    <details className={styles.card}>
      <summary className={support.danger}>Delete account</summary>
      <form className={support.removal} onSubmit={async event => {
        event.preventDefault();
        if (busy) return;
        const form = event.currentTarget;
        const password = String(new FormData(form).get("password"));
        setBusy(true);
        setError("");
        try {
          const session = await signIn(email, password);
          const result = await fetch(API_ORIGIN + "/v1/account", {
            method: "DELETE", headers: { authorization: session.idToken }, signal: AbortSignal.timeout(15000),
          });
          if (!result.ok || !(await result.json()).deleted) throw new Error();
          onDeleted();
        } catch {
          setError("Could not confirm deletion. Check your password and try again. If the problem continues, contact support.");
          form.reset();
        } finally {
          setBusy(false);
        }
      }}>
        <p>This permanently removes your sign-in and all saved ferry alerts. Emails already in transit may still arrive.</p>
        <label>Confirm your password<input type="password" name="password" autoComplete="current-password" required /></label>
        <label className={support.confirm}><input type="checkbox" required /> I understand this cannot be undone.</label>
        {error && <p role="alert" className={styles.error}>{error}</p>}
        <button type="submit" disabled={busy} className={support.danger}>{busy ? "Deleting…" : "Permanently delete my account"}</button>
      </form>
    </details>
  );
}
