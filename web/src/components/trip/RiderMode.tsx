import { googleEvent } from "@/lib/analytics/google";
import { useState } from "react";
import { readStorage, RIDER_MODE_KEY, writeStorage } from "@/lib/storage";
import board from "./board.module.css";

export type RiderMode = "drive" | "walk";

// TripView is client-rendered under the pair page's Suspense boundary.
// Storage is optional. The controls still work when writes are blocked.
export function useRiderMode(initialWalk = false) {
  const [mode, setMode] = useState<RiderMode>(() =>
    initialWalk || readStorage(RIDER_MODE_KEY) === "walk" ? "walk" : "drive",
  );
  function choose(next: RiderMode) {
    if (next !== mode) googleEvent("select_rider_mode", { rider_mode: next });
    setMode(next);
    writeStorage(RIDER_MODE_KEY, next);
  }
  return { mode, choose };
}

const choices = [
  ["drive", "Driving", "M3 17v-5l3-6h12l3 6v5zM3 12h18M6 17v2m12-2v2M6 14.5h1m10 0h1"],
  ["walk", "Walking on", "M13 4a1.5 1.5 0 1 1 3 0 1.5 1.5 0 1 1-3 0M6 13l2-4 5-2 3 5 3 1M13 7l-2 7 4 3 1 5m-5-8-4 7"],
] as const;

export function RiderSwitch({ mode, choose }: ReturnType<typeof useRiderMode>) {
  return (
    <div data-guide="schedule" className={board.modes} role="group" aria-label="How are you traveling?">
      {choices.map(([value, label, path]) => (
        <button data-guide={value} key={value} aria-pressed={mode === value} onClick={() => choose(value)}>
          <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor"
            strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d={path} />
          </svg>
          {label}
        </button>
      ))}
    </div>
  );
}
