"use client";
import { useKitsap, kitsapRequest } from "@/hooks/use-kitsap";


import { useEffect, useState } from "react";
import { DATA_MODE } from "@/config";
import { fastPositions } from "@/lib/data/fast-positions";
import type { VesselFix } from "@/lib/data/types";

// Independent of the WSF poller. A fresh HTTP response can still contain
// an old fix. Age the retained document on every attempt, even on failure.
export function useFastFleet(enabled=true) {
  const token = useKitsap();
  const [boats, setBoats] = useState<VesselFix[]>([]);
  useEffect(() => {
    if (!enabled || !token) return;
    const auth = token;
    if (process.env.NODE_ENV === "development" && DATA_MODE === "fixture") return;
    let last: unknown;
    let request: AbortController | undefined;
    let timer: number;
    let stopped = false;
    async function poll() {
      window.clearTimeout(timer);
      request?.abort();
      const controller = new AbortController();
      request = controller;
      const timeout = window.setTimeout(() => controller.abort(), 9000);
      try {
        const response = await kitsapRequest(auth, "fleet.json", controller.signal);
        if (!response.ok) return;
        const doc: unknown = await response.json();
        if (request === controller && fastPositions(doc, Date.now())) last = doc;
      } catch {
        // Retain the last good document only until its own GPS times expire.
      } finally {
        window.clearTimeout(timeout);
        if (!stopped && request === controller) {
          setBoats(fastPositions(last, Date.now()) ?? []);
          timer = window.setTimeout(poll, 30000);
        }
      }
    }
    const resume = () => { if (!document.hidden) void poll(); };
    void poll();
    document.addEventListener("visibilitychange", resume);
    return () => {
      stopped = true;
      request?.abort();
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", resume);
    };
  }, [enabled, token]);
  return enabled && token ? boats : [];
}
