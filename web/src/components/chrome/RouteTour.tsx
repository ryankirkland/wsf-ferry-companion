"use client";

import { createContext, useContext, useEffect, useRef, useState, useTransition, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { regionalLegs } from "@/lib/data/scenic";
import { PAIRS } from "@/lib/trip/pairs";
import { readStorage, TOUR_SEEN_KEY, writeStorage } from "@/lib/storage";
import { useTripMemory } from "../nav/TripMemory";
import { TourWelcome } from "./TourWelcome";
import styles from "./hint.module.css";
import { TourHint } from "./TourHint";
import { ConstructionNotice } from "./ConstructionNotice";


const stops = [
  ["schedule", "Your next sailing", "Tap Driving if you’re bringing a car. Otherwise, tap Walking on.", "More sailings"],
  ["dates", "Plan another crossing", "Tap the date to compare sailings.", "Live map"],
  ["map", "Where are the boats?", "Tap a ferry on the map to see its trip. Pinch or scroll to zoom.", "Show routes"],
  ["routes", "Choose map routes", "Tap the two boats to choose which routes appear.", "Try 3D"],
  ["scene", "Explore in 3D", "Open crossing controls, then tap Play to sail from Bremerton to Seattle.", "All alerts"],
  ["alerts", "Service alerts", "Tap the route filter to see alerts for your crossing.", "Email alerts"],
  ["email", "Optional email alerts", "", "My schedule"],
] as const;

type Step = typeof stops[number][0];
type Visit = { index: number; slug: string; fromTab: boolean; result?: string };
type Tour = { result?: string; step: Step; slug: string; showResult: (result?: string) => void; go: (step: Step, fromTab?: boolean) => void };
const CurrentTour = createContext<Tour | null>(null);
export const useRouteTour = () => useContext(CurrentTour);

// A second way into Your alerts must keep the same crossing as the
// tour button. Leave ordinary links and modified clicks to Next.
export function useTourAlertsNavigation() {
  const tour = useRouteTour();
  if (tour?.step !== "scene" && tour?.step !== "alerts" && tour?.step !== "email") return undefined;
  return (event: { preventDefault: () => void }) => {
    event.preventDefault();
    tour.go(tour.step === "scene" ? "alerts" : "email");
  };
}

function scenicLeg(slug:string) {
  return regionalLegs.find(l=>l.slug===slug || l.mate===slug);
}

function isBainbridge(slug: string) {
  return slug === "seattle-bainbridge-island" || slug === "bainbridge-island-seattle";
}

function destination(step: Step, slug: string) {
  const pair = PAIRS[slug]!;
  switch (step) {
    case "schedule":
    case "dates": return `/trip/${slug}/`;
    case "map":
    case "routes": return "/";
    case "scene": {
      const leg = scenicLeg(slug);
      if (leg) return leg.path + "?live=0&v=3&t=75&pause=1";
      return isBainbridge(slug)
      ? "/crossing/bainbridge/?live=0&v=3&t=830&pause=1"
      : "/crossing/?v=3&t=830&pause=1";
    }
    case "alerts":
    case "email": return `/alerts/?dep=${pair.dep}&arr=${pair.arr}${step === "alerts" ? "&view=active" : ""}`;
  }
}

export function RouteTour({ children }: { children: ReactNode }) {
  const path = usePathname();
  const router = useRouter();
  const [lastTrip] = useTripMemory();
  const [skippedScene, setSkippedScene] = useState(false);
  const [visit, setVisit] = useState<Visit | null>(null);
  const [welcome, setWelcome] = useState(false);
  const [pending, transition] = useTransition();
  const replay = useRef<HTMLButtonElement>(null);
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
  if (visit && stop && path.replace(/\/$/, "") !== destination(stop[0], visit.slug).split("?")[0]!.replace(/\/$/, "")) {
    setVisit(null);
  }

  useEffect(() => {
    if (!visit || welcome) return;
    if (visit.fromTab) {
      document.querySelector<HTMLElement>('[role="tab"][aria-selected="true"]')?.focus({ preventScroll: true });
    } else {
      coach.current?.focus({ preventScroll: true });
    }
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
    replay.current?.focus({ preventScroll: true });
  }

  function move(index: number, slug: string, fromTab = false) {
    if (stops[index]?.[0] === "routes") setSkippedScene(false);
    if (index < 0) {
      setWelcome(true);
      return;
    }
    const target = stops[index];
    const base = destination(target?.[0] ?? "schedule", slug);
    const href = lastTrip.startsWith(base + "?date=") ? lastTrip : base;
    transition(() => {
      setVisit(target ? { index, slug, fromTab } : null);
      // Keep a single tour entry, so leaving the tour doesn't make Back
      // reload a 3D scene or reopen an unfinished signup.
      if (location.pathname + location.search === href) return;
      if (visit) router.replace(href);
      else router.push(href);
    });
  }

  const tour = visit && stop ? {
    step: stop[0], slug: visit.slug, result: visit.result,
    showResult: (result?: string) => setVisit({ ...visit, result }),
    go: (step: Step, fromTab = false) => move(stops.findIndex(([name]) => name === step), visit.slug, fromTab),
  } : null;
  const pair = visit && PAIRS[visit.slug];
  const preview = visit && stop?.[0] === "scene" && scenicLeg(visit.slug);
  const tip = preview ? `Open crossing controls, then tap Play to watch a simulation between ${preview.depName} and ${preview.arrName}.`
    : visit && stop?.[0] === "scene" && isBainbridge(visit.slug)
    ? "Open crossing controls, then tap Play to watch a simulated trip from Seattle to Bainbridge."
    : stop?.[2];
  const backBy = skippedScene && stop?.[0] === "alerts" ? 2 : 1;

  return (
    <CurrentTour.Provider value={tour}>
      {visit && stop && pair && !welcome && (
        <>
          <div className={styles.progress} aria-hidden="true" style={{ transform: `scaleX(${(visit.index + 1) / stops.length})` }} />
          <div className={styles.ring} ref={ring} data-guide-ring="" hidden aria-hidden="true" />
          <TourHint key={stop[0]} ring={ring} panel={coach} result={visit.result} step={stop[0]} title={stop[1]}
            tip={tip || `Enter your email for ${pair.depName} → ${pair.arrName}.`}
            progress={`${visit.index + 1} / ${stops.length}`} next={stop[3]} pending={pending}
            back={() => move(visit.index - backBy, visit.slug)}
            end={() => setVisit(null)}
            skipScene={() => { setSkippedScene(true); tour?.go("alerts"); }}
            advance={() => move(visit.index + 1, visit.slug)} />
        </>
      )}
      {children}
      {!visit && <ConstructionNotice replay={replay} onReplay={() => setWelcome(true)} />}
      {welcome && (
        <TourWelcome initialSlug={visit?.slug} skip={skipWelcome}
          start={(slug) => { closeWelcome(); move(0, slug); }} />
      )}
    </CurrentTour.Provider>
  );
}
