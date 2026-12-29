import { useEffect, useState, type RefObject } from "react";
import type { Tour } from "./RouteTour";
import { useTourAnchor } from "./use-tour-anchor";
import { showLastSailing, useSailingTour } from "./use-sailing-tour";
import styles from "./hint.module.css";

const titles = {
  schedule: "Your next sailing", dates: "See times on other dates",
  map: "See live boat positions", routes: "Choose map routes",
  scene: "Follow your ferry in 3D", alerts: "Service alerts",
};

const prompts: Record<string, string> = {
  schedule: "Tap Driving if you’re bringing a car. Tap Walking on if you’re on foot.",
  dates: "Tap the date.",
  tomorrow: "Choose a day to see its sailings.",
  departure: "Here’s the first sailing shown. Scroll down to see the rest.",
  map: "Tap the highlighted ferry to see its trip.",
  sailings: "Tap Next sailings to see upcoming trips on this crossing.",
  closeBoat: "Tap × to close the boat details and choose routes.",
  routes: "Tap Routes to choose which boats appear.",
  only: "Tap Show only to see your route on the map.",
  follow: "Tap Follow in 3D to track this ferry from the air.",
  scene: "Open the controls and choose Forward deck under Camera.",
  service: "Tap Alerts to check service on your crossing.",
  serviceDesktop: "Open Ferry Alerts to check your crossing.",
  alerts: "Tap All routes and choose the highlighted crossing.",
  mine: "Review your notices, then tap Your alerts to sign in or create an account for email updates.",
};

export function TourHint({ tour, ring, panel, progress, pending, back, end }: {
  tour: Tour; ring: RefObject<HTMLDivElement | null>; panel: RefObject<HTMLElement | null>;
  progress: string; pending: boolean; back: () => void; end: () => void;
}) {
  const { step, result } = tour;
  const day = step === "dates" ? result : undefined;
  const phase = useSailingTour(day);
  const fits = phase === "fits" || phase === "fitsPartial";
  const complete = fits || phase === "done" || phase === "partial" || phase === "missing";
  const filtered = step === "routes" && !!result;
  const explored = useExploration(step);
  const anchor = phase ? phase === "first" || fits ? "departure" : "reading"
    : step === "alerts" && result ? "mine"
    : filtered ? "filtered" : step === "scene" && result ? "service"
    : step === "map" && !explored ? "explore" : step === "scene" && !explored ? "orbit" : step;
  const target = useTourAnchor(anchor, panel, ring);
  const date = day && new Date(day + "T12:00:00Z").toLocaleDateString("en-US", {
    weekday: "long", month: "long", day: "numeric", timeZone: "UTC",
  });
  const fallback = target === "mapRetry" || target === "noScene" ||
    (filtered && (target === "closeBoat" || target === "noBoat"));

  function instruction() {
    if (complete) {
      const summary = phase === "done" || phase === "fits" ? `Great, you’ve seen the full schedule for ${date}.`
        : phase === "partial" || phase === "fitsPartial" ? `Some sailings for ${date} may be missing.`
        : `No upcoming sailings to show for ${date}.`;
      return summary + " Let’s see where the boats are on the live map.";
    }
    if (phase === "first") return prompts.departure;
    if (phase === "loading") return "Checking sailings…";
    if (phase === "scroll") return "Scroll to the last sailing.";
    if (target === "mapRetry") return "The map couldn’t load. Try again or continue to Alerts.";
    if (target === "noScene") return "3D isn’t available right now. You can still check alerts.";
    if (target === "noBoat") return "No live boats are visible for this crossing.";
    if (target === "mine" && !result) return "Tap Your alerts to set up email updates.";
    if (filtered && !target) return `${result}. Tap a highlighted ferry to follow it in 3D.`;
    if (filtered && target === "closeBoat") return "Live 3D isn’t available for this ferry. Close it to try another boat.";
    if (step === "map" && target === "routes") return "No live boat to highlight. Tap Routes to choose a crossing.";
    if (prompts[target]) return prompts[target];
    if (step === "map") return "Washington State Ferries and Kitsap Transit report GPS positions. Drag to move the map. Pinch or scroll to zoom.";
    if (step === "scene") return "Drag to rotate the view. Pinch or scroll to zoom in and out.";
    return "Loading…";
  }
  return (
    <section className={styles.hint} ref={panel} data-tour={step} data-target={target}
      data-reading={phase === "scroll" || undefined} tabIndex={-1} aria-label="Guided tour">
      <div className={styles.top}><span>{progress}</span><strong>{titles[step]}</strong></div>
      <p aria-live="polite"><span key={target}>{instruction()}</span></p>
      <div className={styles.actions}>
        <button onClick={back} disabled={pending}>Back</button>
        <button onClick={end}>End tour</button>
        {(phase === "first" || phase === "scroll") &&
          <button className={styles.next} aria-label="Scroll to last sailing" onClick={showLastSailing}>↓</button>}
        {complete && <button className={styles.next} disabled={pending} onClick={() => tour.go("map")}>Live map →</button>}
        {fallback && <button className={styles.next} disabled={pending} onClick={() => tour.go("alerts")}>Alerts →</button>}
      </div>
    </section>
  );
}

// Use actual map or canvas input. Programmatic camera moves never count.
function useExploration(step: Tour["step"]) {
  const [explored, setExplored] = useState(false);
  useEffect(() => {
    if (explored || (step !== "scene" && step !== "map")) return;
    const selector = step === "map" ? '[data-testid="map-container"]' : '[data-crossing] canvas';
    let start: PointerEvent | undefined;
    function gesture(event: Event) {
      if (!(event.target instanceof Element) || !event.target.closest(selector)) return;
      if (event instanceof KeyboardEvent && !/^(Arrow.*|[+=-])$/.test(event.key)) return;
      if (event instanceof PointerEvent) {
        if (event.type === "pointerdown") { start = event; return; }
        if (!start || (event.type === "pointermove" && !event.buttons) || Math.hypot(event.clientX - start.clientX, event.clientY - start.clientY) < 6) return;
        start = undefined;
      }
      setExplored(true);
    }
    const events = ["pointerdown", "pointermove", "pointerup", "wheel", "keydown"];
    for (const name of events) document.addEventListener(name, gesture, { capture: true, passive: true });
    return () => { for (const name of events) document.removeEventListener(name, gesture, true); };
  }, [step, explored]);
  return explored;
}
