"use client";

import Link from "next/link";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { API_ORIGIN, COGNITO_CLIENT_ID } from "@/config";
import { readStorage } from "@/lib/storage";

const prefix = "CognitoIdentityServiceProvider." + COGNITO_CLIENT_ID + ".";
const Access = createContext<string | null>(null);
export const useKitsap = () => useContext(Access);

export function kitsapRequest(token: string, name: string, signal: AbortSignal) {
  return fetch(API_ORIGIN + "/v1/kitsap/" + name, {
    signal, cache: "no-store", headers: { authorization: token },
  });
}

// The browser never decides who is on the allowlist. Avoid loading Cognito
// for anonymous visitors and discard late responses after session changes.
export function KitsapProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(null);
  useEffect(() => {
    let generation = 0;
    async function check() {
      const id = ++generation;
      try {
        if (!readStorage(prefix + "LastAuthUser")) return setToken(null);
        const { currentSession } = await import("@/lib/auth/cognito");
        const session = await currentSession();
        if (generation !== id) return;
        if (!session) return setToken(null);
        const response = await kitsapRequest(session.idToken, "access", AbortSignal.timeout(8000));
        const allowed = response.ok && (await response.json()).enabled === true;
        if (generation === id) setToken(allowed ? session.idToken : null);
      } catch {
        if (generation === id) setToken(null);
      }
    }
    function changed(event: Event) {
      if (event instanceof StorageEvent && event.key && !event.key.startsWith(prefix)) return;
      setToken(null);
      void check();
    }
    void check();
    const timer = window.setInterval(check, 60000);
    window.addEventListener("storage", changed);
    window.addEventListener("session-change", changed);
    window.addEventListener("pageshow", check);
    document.addEventListener("visibilitychange", check);
    return () => {
      generation++;
      window.clearInterval(timer);
      window.removeEventListener("storage", changed);
      window.removeEventListener("session-change", changed);
      window.removeEventListener("pageshow", check);
      document.removeEventListener("visibilitychange", check);
    };
  }, []);
  return <Access.Provider value={token}>{children}</Access.Provider>;
}

export function KitsapOnly({children, page = false}: {children: ReactNode; page?: boolean}) {
  const token = useKitsap();
  if (token) return <>{children}</>;
  return page ? <main><p>This page is unavailable. <Link href="/trip/">Browse schedules</Link></p></main> : null;
}
