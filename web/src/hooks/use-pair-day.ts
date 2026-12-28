"use client";

// The day file for one pair + date: fetch on date change, re-poll every
// PAIR_REFRESH_MS, resync on visibility regain. Split out of useTripData
// (rerender-split-combined-hooks): the vessel card's inline schedule needs
// exactly this and nothing else - consuming the combined hook there fired
// index/fares fetches nobody rendered and started a permanent 60 s alerts
// poll from a map-page disclosure toggle.

import { useCallback, useEffect, useRef, useState } from "react";
import { PAIR_REFRESH_MS } from "@/config";
import { makeTripFetchers, type TripFetchers } from "@/lib/data/trip-data";
import { soundDate, soundHour, shiftDate } from "@/lib/time/sound-time";
import type { PairEntry } from "@/lib/trip/pairs";
import type { PairDay } from "@/lib/trip/types";

export interface PairDayData {
  day: PairDay | null;
  /** Yesterday's file when viewing today before 3 AM (post-midnight tail). */
  prevDay: PairDay | null;
  dayLoading: boolean;
  failed: boolean;
  overnightFailed: boolean;
  /** True once the day fetch settled (distinguishes "loading" from "no file"). */
  daySettled: boolean;
  /** Imperative resync for composing hooks' visibility handlers. */
  reloadDay: () => void;
}

export function usePairDay(pair: PairEntry, date: string, sharedFetchers?: TripFetchers, enabled = true): PairDayData {
  const fetchers = useRef(sharedFetchers ?? makeTripFetchers()).current;
  const key = [pair.dep, pair.arr, date].join("/");
  const [result, setResult] = useState<{
    key: string;
    day: PairDay | null;
    prevDay: PairDay | null;
    failed: boolean;
    overnightFailed: boolean;
  } | null>(null);
  const current = result?.key === key ? result : null;
  const generation = useRef(0);

  const loadDay = useCallback(async () => {
    const gen = ++generation.current;
    const wantPrev = date === soundDate() && soundHour() < 3;
    const [d, p] = await Promise.all([
      fetchers.day(pair.dep, pair.arr, date),
      wantPrev ? fetchers.day(pair.dep, pair.arr, shiftDate(date, -1)) : Promise.resolve(null),
    ]);
    if (gen !== generation.current) return; // a newer request superseded us
    setResult((last) => ({
      key,
      day: d ?? (last?.key === key ? last.day : null),
      prevDay: p ?? (wantPrev && last?.key === key ? last.prevDay : null),
      overnightFailed: wantPrev && !p,
      failed: !d,
    }));
  }, [fetchers, pair.dep, pair.arr, date, key]);

  // On date change, then every PAIR_REFRESH_MS. The first load fires from a
  // 0 ms timer so no setState runs synchronously inside the effect body
  // (react-hooks/set-state-in-effect).
  useEffect(() => {
    if (!enabled) return;
    const kickoff = window.setTimeout(() => void loadDay(), 0);
    const timer = window.setInterval(() => void loadDay(), PAIR_REFRESH_MS);
    return () => {
      window.clearTimeout(kickoff);
      window.clearInterval(timer);
    };
  }, [enabled, loadDay]);

  // Visibility regain: resync (browsers throttle hidden tabs).
  useEffect(() => {
    if (!enabled) return;
    const onVisible = () => {
      if (!document.hidden) void loadDay();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [enabled, loadDay]);

  return {
    day: current?.day ?? null,
    prevDay: current?.prevDay ?? null,
    failed: current?.failed ?? false,
    overnightFailed: current?.overnightFailed ?? false,
    dayLoading: !current,
    daySettled: !!current,
    reloadDay: loadDay,
  };
}
