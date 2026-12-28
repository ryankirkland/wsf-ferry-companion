"use client";

import { useEffect, useState } from "react";
import { ALERTS_POLL_MS, DATA_BASE } from "@/config";
import { fastDay, type Timetable, type Notices } from "@/lib/trip/kitsap";
import type { Route } from "@/lib/trip/routes";

function useSnapshot<T>(enabled: boolean, name: string, interval: number) {
  const [data, setData] = useState<T | null>();
  useEffect(() => {
    if (!enabled) return;
    let active = true;
    let pending = false;
    async function load() {
      if (document.hidden || pending) return;
      pending = true;
      try {
        const res = await fetch(DATA_BASE + "/data/kitsap/" + name + ".json",
          { signal: AbortSignal.timeout(12000) });
        if (!res.ok) throw new Error("Unavailable");
        const doc = await res.json();
        if (active) setData(doc);
      } catch {
        if (active) setData(last => last ?? null);
      } finally {
        pending = false;
      }
    }
    void load();
    const timer = window.setInterval(load, interval);
    document.addEventListener("visibilitychange", load);
    return () => {
      active = false;
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", load);
    };
  }, [enabled, name, interval]);
  return data;
}

export function useFastFerry(route: Route, date: string, now: number, driving: boolean) {
  const enabled = !!route.fast && !driving;
  const schedule = useSnapshot<Timetable>(enabled, "schedule", 300000);
  const alerts = useSnapshot<Notices>(enabled, "alerts", ALERTS_POLL_MS);
  if (!enabled) return null;
  return { ...fastDay(route, date, now, schedule ?? undefined, alerts ?? undefined),
    loading: schedule === undefined || alerts === undefined };
}
