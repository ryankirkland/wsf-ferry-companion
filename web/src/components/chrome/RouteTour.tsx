"use client";

import { createContext, useContext, useEffect, useRef, useState, useTransition, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { PAIRS } from "@/lib/trip/pairs";
import { readStorage, TOUR_SEEN_KEY, writeStorage } from "@/lib/storage";
import { useTripMemory } from "../nav/TripMemory";
import { CrossingPicker } from "../trip/PairPicker";
import { ConstructionNotice } from "./ConstructionNotice";
import { brand } from "./Brand";
import styles from "./tour.module.css";

const stops = [
  ["schedule", "Your next sailing", "Choose Driving or Walking on for your trip.", "More sailings"],
  ["dates", "Plan another crossing", "Pick another day or scroll down to compare boats.", "Live map"],
  ["map", "Where are the boats?", "Tap a ferry to check its status and next sailings.", "Show routes"],
  ["routes", "Choose what stays on the map", "Check the routes you want to see on this device.", "Try 3D"],
  ["scene", "Explore in 3D", "Press Play to simulate Bremerton to Seattle. Find it again under Scenic crossing.", "All alerts"],
  ["alerts", "Service alerts", "Filter by route or open a headline for details.", "Email alerts"],
  ["email", "Optional email alerts", "", "My schedule"],
] as const;

type Step = typeof stops[number][0];
type Visit = { index: number; slug: string; fromTab: boolean };
type Tour = { step: Step; slug: string; go: (step: Step, fromTab?: boolean) => void };
const CurrentTour = createContext<Tour | null>(null);
export const useRouteTour = () => useContext(CurrentTour);

// A second way into Your alerts must keep the same crossing as the
// tour button. Leave ordinary links and modified clicks to Next.
export function useTourAlertsNavigation() {
  const tour = useRouteTour();
  if (tour?.step !== "alerts" && tour?.step !== "email") return undefined;
  return (event: { preventDefault: () => void }) => {
    event.preventDefault();
    tour.go("email");
  };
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
    case "scene": return isBainbridge(slug)
      ? "/crossing/bainbridge/?live=0&v=3&t=830&pause=1"
      : "/crossing/?v=3&t=830&pause=1";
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
  const dialog = useRef<HTMLDialogElement>(null);
  const coach = useRef<HTMLElement>(null);

  // Only a fresh landing on the map. Shared vessel and schedule links go straight through.
  useEffect(() => {
    if (location.pathname !== "/" || new URLSearchParams(location.search).has("vessel") ||
        readStorage(TOUR_SEEN_KEY) === "1") return;
    const timer = window.setTimeout(() => setWelcome(true), 0);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (welcome) dialog.current?.showModal();
  }, [welcome]);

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
      window.scrollTo(0, 0);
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
    dialog.current?.close();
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
    step: stop[0], slug: visit.slug,
    go: (step: Step, fromTab = false) => move(stops.findIndex(([name]) => name === step), visit.slug, fromTab),
  } : null;
  const pair = visit && PAIRS[visit.slug];
  const tip = visit && stop?.[0] === "scene" && isBainbridge(visit.slug)
    ? "Press Play to simulate Seattle to Bainbridge. Find it again under Bainbridge crossing."
    : stop?.[2];
  const backBy = skippedScene && stop?.[0] === "alerts" ? 2 : 1;

  return (
    <CurrentTour.Provider value={tour}>
      {visit && stop && pair && (
        <section className={styles.coach} data-tour={stop[0]} ref={coach} tabIndex={-1} aria-label="Guided tour">
          <div className={styles.inner}>
            <div className={styles.copy} aria-live="polite" aria-atomic="true">
              <strong><span>{visit.index + 1} / {stops.length}</span> {stop[1]}</strong>
              <p>{tip || `${pair.depName} → ${pair.arrName}`}</p>
            </div>
            <div className={styles.actions}>
              <button disabled={pending} onClick={() => move(visit.index - backBy, visit.slug)}>Back</button>
              <button disabled={pending} onClick={() => setVisit(null)}>End tour</button>
              {stop[0] === "routes" && (
                <button disabled={pending} onClick={() => { setSkippedScene(true); tour?.go("alerts"); }}>Skip 3D</button>
              )}
              <button disabled={pending} className={styles.next} onClick={() => move(visit.index + 1, visit.slug)}>
                {pending ? "Opening…" : stop[3]} →
              </button>
            </div>
          </div>
        </section>
      )}
      {children}
      {!visit && <ConstructionNotice replay={replay} onReplay={() => setWelcome(true)} />}
      {welcome && (
        <dialog ref={dialog} className={styles.welcome} aria-labelledby="welcome-title"
          onCancel={(event) => { event.preventDefault(); skipWelcome(); }}>
          {brand}
          <h2 id="welcome-title">Welcome to Sound Ferries</h2>
          <p>Which crossing are you interested in? We’ll use it to show you around.</p>
          <CrossingPicker initialSlug={visit?.slug} onChoose={(slug) => { closeWelcome(); move(0, slug); }} />
          <button className={styles.skip} onClick={skipWelcome}>
            Skip tour
          </button>
        </dialog>
      )}
    </CurrentTour.Provider>
  );
}
