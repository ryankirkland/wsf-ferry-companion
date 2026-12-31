import { GestureGuide } from "./GestureGuide";
import { useTourGestures } from "./use-tour-gestures";
import { type RefObject } from "react";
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
  dates: "Tap the date and choose another day on the calendar.",
  times: "Departure is on the left, arrival on the right. Check below for live timing.",
  walk: "Tap Walking on to check passenger fares.",
  drive: "Now tap Driving to see vehicle fares and available space.",
  driveFares: "Drive-up spaces are for cars without reservations. Availability can change. Tap Fares to see vehicle prices.",
  notice: "Tap this alert to read the full notice.",
  bell: "Tap the bell to set up email alerts for your crossing.",
  subscribe: "Tap the bell to set up email alerts for your crossing.",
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
  const finished = step === "alerts" && result === "finished";
  const gesture = useTourGestures(step === "map" || step === "scene");
  const explored = gesture === "done";
  const anchor = phase ? phase === "first" || fits ? "departure" : "reading"
    : step === "schedule" && result ? result
    : finished ? "finish" : step === "alerts" && result ? "bulletin"
    : filtered ? "filtered" : step === "scene" && result && explored ? "service"
    : step === "map" && !explored ? "explore" : step === "scene" && !explored ? "orbit" : step;
  const target = useTourAnchor(anchor, panel, ring);
  const date = day && new Date(day + "T12:00:00Z").toLocaleDateString("en-US", {
    weekday: "long", month: "long", day: "numeric", timeZone: "UTC",
  });
  const fallback = target === "mapRetry" || (filtered && target === "closeBoat");

  const teaching = !target && !explored && (step === "map" || step === "scene");
  const title = finished ? "Thank you for taking the tour!"
    : target === "sailings" || target === "closeBoat" ? "See this route’s schedule"
    : target === "driveFares" ? "Space and driving fares"
    : target === "fares" ? result === "passenger" ? "Passenger fares" : "Driving fares"
    : step === "scene" && result ? "Forward deck" : titles[step];
  function instruction() {
    if (finished) return target === "homeDesktop"
      ? "Set up alerts here, or click Back to map to return to the boats."
      : "Set up alerts here, or tap Map to return to the boats.";
    if (target === "fares") return result === "passenger" ? "Tap Fares to compare one-way and round-trip passenger prices." : "Tap Fares to check the price for your car and driver.";
    if (teaching) {
      if (gesture === "in") return "Spread two fingers apart or scroll up to zoom in.";
      if (gesture === "out") return "Pinch two fingers together or scroll down to zoom out.";
      return step === "map" ? "Washington State Ferries and Kitsap Transit share GPS positions. Drag to move the map."
        : result ? "Drag to look around from the forward deck." : "Drag to rotate the camera around your ferry.";
    }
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
    if (target === "service" && filtered) return "No live boats are visible for this crossing. Tap Alerts to check service.";
    if (target === "service" && step === "scene" && anchor !== "service") return "3D isn’t available right now. Tap Alerts to check service.";
    if (target === "mine" && !result) return "Tap Your alerts to set up email updates.";
    if (filtered && !target) return `${result}. Tap a highlighted ferry to follow it in 3D.`;
    if (filtered && target === "closeBoat") return "Live 3D isn’t available for this ferry. Close it to try another boat.";
    if (step === "map" && target === "routes") return "No live boat to highlight. Tap Routes to choose a crossing.";
    if (prompts[target]) return prompts[target];
    if (step === "map") return "Move the map to find your ferry.";

    return "Loading…";
  }
  return (
    <>
      {teaching && <GestureGuide key={gesture} action={gesture} />}
      <section className={styles.hint} ref={panel} data-tour={step} data-target={target}
        data-reading={phase === "scroll" || undefined} tabIndex={-1} aria-label="Guided tour">
        <div className={styles.top}><span>{progress}</span><strong>{title}</strong></div>
        <p aria-live="polite">
          {(finished || target === "sailings" || target === "closeBoat") && <strong className={styles.compactTitle}>{title} </strong>}
          <span key={target}>{instruction()}</span>
        </p>
        <div className={styles.actions}>
          <button onClick={back} disabled={pending}>Back</button>
          <button onClick={end}>{finished ? "Done" : "End tour"}</button>
          {target === "times" && <button className={styles.next} onClick={() => tour.showResult("walk")}>Rider options →</button>}
          {(phase === "first" || phase === "scroll") &&
            <button className={styles.next} aria-label="Scroll to last sailing" onClick={showLastSailing}>↓</button>}
          {complete && <button className={styles.next} disabled={pending} onClick={() => tour.go("map")}>Live map →</button>}
          {fallback && <button className={styles.next} disabled={pending} onClick={() => tour.go("alerts")}>Alerts →</button>}
        </div>
      </section>
    </>
  );
}
