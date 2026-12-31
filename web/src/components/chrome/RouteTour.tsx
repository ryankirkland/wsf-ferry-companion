"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState, useTransition, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { PAIRS } from "@/lib/trip/pairs";
import { readStorage, TOUR_SEEN_KEY, writeStorage } from "@/lib/storage";
import { useTripMemory } from "../nav/TripMemory";
import { TourWelcome } from "./TourWelcome";
import styles from "./hint.module.css";
import { TourHint } from "./TourHint";
import { ConstructionNotice } from "./ConstructionNotice";


const stops = ["schedule", "dates", "map", "routes", "scene", "alerts"] as const;
type Step = typeof stops[number];
type Visit = { index: number; slug: string; scene?: string; result?: string };
export type Tour = {
  result?: string;
  step: Step;
  slug: string;
  pickDay: (day: string) => void;
  showResult: (result?: string) => void;
  go: (step: Step | "email") => void;
  follow: (href: string) => void;
};
const Replay = createContext<((button: HTMLButtonElement) => void) | null>(null);
export const useReplayTour = () => useContext(Replay);
const CurrentTour = createContext<Tour | null>(null);
export const useRouteTour = () => useContext(CurrentTour);

// Keep the chosen crossing when navigating via the real Alerts link.
export function useTourAlertsNavigation() {
  const tour = useRouteTour();
  if (!tour || !["map", "routes", "scene", "alerts"].includes(tour.step)) return undefined;
  return (event: { preventDefault: () => void }) => {
    event.preventDefault();
    tour.go(tour.step === "alerts" ? "email" : "alerts");
  };
}

function destination(step: Step | "email", slug: string, scene?: string) {
  const pair = PAIRS[slug]!;
  switch (step) {
    case "schedule":
    case "dates": return `/trip/${slug}/`;
    case "map":
    case "routes": return "/";
    case "scene": return scene ?? "/";
    case "alerts":
    case "email": return `/alerts/?dep=${pair.dep}&arr=${pair.arr}${step === "alerts" ? "&view=active" : ""}`;
  }
}

export function RouteTour({ children }: { children: ReactNode }) {
  const path = usePathname();
  const router = useRouter();
  const [lastTrip] = useTripMemory();
  const [visit, setVisit] = useState<Visit | null>(null);
  const [welcome, setWelcome] = useState(false);
  const [pending, transition] = useTransition();
  const replay = useRef<HTMLButtonElement>(null);
  const opener = useRef<HTMLButtonElement | null>(null);
  const startReplay = useCallback((button: HTMLButtonElement) => {
    opener.current = button;
    setWelcome(true);
  }, []);
  const ring = useRef<HTMLDivElement>(null);
  const coach = useRef<HTMLElement>(null);

  // Only a fresh landing on the map. Shared vessel and schedule links go straight through.
  useEffect(() => {
    if (location.pathname !== "/" || new URLSearchParams(location.search).has("vessel") ||
        readStorage(TOUR_SEEN_KEY) === "1") return;
    const timer = window.setTimeout(() => setWelcome(true), 0);
    return () => window.clearTimeout(timer);
  }, []);


  const stop = visit && stops[visit.index];
  // Following a normal link leaves the walkthrough. Never pull riders back.
  if (visit && stop && path.replace(/\/$/, "") !== destination(stop, visit.slug, visit.scene).split("?")[0]!.replace(/\/$/, "")) {
    setVisit(null);
  }

  useEffect(() => {
    if (!visit || welcome) return;
    coach.current?.focus({ preventScroll: true });
    function escape(event: KeyboardEvent) {
      if (event.key === "Escape" && !event.defaultPrevented &&
          !document.querySelector('dialog[open], [data-testid="vessel-card"], :popover-open')) setVisit(null);
    }
    window.addEventListener("keydown", escape);
    return () => window.removeEventListener("keydown", escape);
  }, [visit, welcome]);

  function closeWelcome() {
    writeStorage(TOUR_SEEN_KEY, "1");
    setWelcome(false);
  }

  function skipWelcome() {
    closeWelcome();
    setVisit(null);
    const target = opener.current?.isConnected ? opener.current : replay.current ?? document.querySelector<HTMLButtonElement>('[data-guide="more"]');
    target?.focus({ preventScroll: true });
    opener.current = null;
  }

  function move(index: number, slug: string, scene = visit?.scene) {
    if (index < 0) {
      setWelcome(true);
      return;
    }
    const target = stops[index];
    const base = destination(target ?? "email", slug, scene);
    const href = lastTrip.startsWith(base + "?date=") ? lastTrip : base;
    transition(() => {
      setVisit(target ? { index, slug, scene } : { index: stops.indexOf("alerts"), slug, scene, result: "finished" });
      // Keep a single tour entry, so leaving the tour doesn't make Back
      // reload a 3D scene or reopen an unfinished signup.
      if (location.pathname + location.search === href) return;
      if (visit) router.replace(href);
      else router.push(href);
    });
  }

  const tour: Tour | null = visit && stop ? {
    step: stop, slug: visit.slug, result: visit.result,
    pickDay: day => setVisit({ ...visit, index: stops.indexOf("dates"), result: day }),
    showResult: result => setVisit({ ...visit, result }),
    go: step => move(step === "email" ? stops.length : stops.indexOf(step), visit.slug),
    follow: href => move(stops.indexOf("scene"), visit.slug, href),
  } : null;

  return (
    <CurrentTour.Provider value={tour}>
      {visit && stop && tour && !welcome && (
        <>
          <div className={styles.progress} aria-hidden="true" style={{ transform: `scaleX(${(visit.index + 1) / stops.length})` }} />
          <div className={styles.ring} ref={ring} data-guide-ring="" hidden aria-hidden="true" />
          <TourHint key={stop === "dates" || stop === "scene" ? stop + (visit.result ?? "") : stop} ring={ring} panel={coach} tour={tour}
            progress={`${visit.index + 1} / ${stops.length}`} pending={pending}
            back={() => {
              if (stop === "alerts" && visit.result === "finished") tour.go("alerts");
              else if (stop === "schedule" && visit.result) {
                const prior: Record<string, string> = { passenger: "walk", drive: "passenger", vehicle: "drive" };
                tour.showResult(prior[visit.result]);
              }
              else if (visit.result) tour.showResult();
              else move(visit.index - (stop === "alerts" && !visit.scene ? 2 : 1), visit.slug);
            }}
            end={() => setVisit(null)} />
        </>
      )}
      <Replay.Provider value={visit ? null : startReplay}>{children}</Replay.Provider>
      {!visit && path !== "/" && <ConstructionNotice replay={replay} onReplay={() => setWelcome(true)} />}
      {welcome && (
        <TourWelcome initialSlug={visit?.slug} skip={skipWelcome}
          start={(slug) => { closeWelcome(); move(0, slug); }} />
      )}
    </CurrentTour.Provider>
  );
}
