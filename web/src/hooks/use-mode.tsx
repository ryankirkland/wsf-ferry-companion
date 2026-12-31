"use client";

import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { autoMode, msToNextModeBoundary, type Mode } from "@/lib/time/sound-time";

export type ModePreference = "auto" | Mode;

/** Mode preference with a live auto boundary timer (the prototype only
 * evaluated auto on click/load - a wall display never re-tinted at sunset).
 * Re-evaluates at each Sound-time boundary and on visibility regain.
 *
 * An explicit preference IS the mode - derived during render, not stored,
 * so a switcher click commits in one render with no wrong-mode frame
 * (rerender-derived-state-no-effect). Only "auto" needs state: the clock
 * tick that moves the day/dusk/night boundary. */
function useAppearance() {
  const path = usePathname();
  const [appPref, setAppPref] = useState<ModePreference>("auto");
  // Lighting a shared 3D scene must not pin the rest of the app to that hour.
  const [scenePref, setScenePref] = useState<ModePreference>("auto");
  const crossing = path.startsWith("/crossing");
  if (!crossing && scenePref !== "auto") setScenePref("auto");
  const pref = crossing ? scenePref : path.startsWith("/ambient") ? "auto" : appPref;
  const setPref = crossing ? setScenePref : setAppPref;
  const [autoTick, setAutoTick] = useState<Mode>(() => autoMode());
  const mode = pref === "auto" ? autoTick : pref;

  useEffect(() => {
    // Keep the clock current even while pinned so returning to Auto is immediate.
    const refresh = () => setAutoTick(autoMode());
    refresh();

    let timer: number;
    const arm = () => {
      timer = window.setTimeout(() => {
        refresh();
        arm();
      }, msToNextModeBoundary() + 500);
    };
    arm();

    const onVisible = () => {
      if (!document.hidden) refresh();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);

  useEffect(() => {
    document.documentElement.dataset.mode = mode;
  }, [mode]);

  return useMemo(() => ({ mode, pref, setPref }), [mode, pref, setPref]);
}

const Appearance = createContext<ReturnType<typeof useAppearance> | null>(null);

export function ModeProvider({ children }: { children: ReactNode }) {
  const appearance = useAppearance();
  return <Appearance.Provider value={appearance}>{children}</Appearance.Provider>;
}

export function useMode() {
  const appearance = useContext(Appearance);
  if (!appearance) throw new Error("useMode requires ModeProvider");
  return appearance;
}
