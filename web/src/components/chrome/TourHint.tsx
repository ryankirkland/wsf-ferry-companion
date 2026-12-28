import { useEffect, useRef, useState, type RefObject } from "react";
import { useTourAnchor } from "./use-tour-anchor";
import styles from "./hint.module.css";

const prompts: Record<string, string> = {
  tomorrow: "Tap Tomorrow to see the next day’s boats, or choose another date.",
  only: "Tap Show only to keep your route. You can also tick individual routes.",
  retry: "Alerts didn’t load. Tap Try again or continue the tour.",
  empty: "There are no active notices right now. You can still set up email alerts.",
  crossing: "Check your crossing, choose a time window, then tap Subscribe.",
};

export function TourHint({ step, panel, progress, title, tip, next, pending, advance, back, end, skipScene }: {
  step: string; panel: RefObject<HTMLElement | null>; progress: string;
  title: string; tip: string; next: string; pending: boolean;
  advance: () => void; back: () => void; end: () => void; skipScene: () => void;
}) {
  const ring = useRef<HTMLDivElement>(null);
  const [compact, setCompact] = useState(false);
  const target = useTourAnchor(step, panel, ring, compact);
  // Leave the rest of the screen usable once the rider tries the control.
  useEffect(() => {
    function tried(event: Event) {
      if (!(event.target instanceof Element)) return;
      const action = event.target.closest<HTMLElement>("[data-guide]")?.dataset.guide;
      if (!action || action === "routes" || action === "dates") return;
      if (event.target instanceof HTMLSelectElement && event.type !== "change") return;
      setCompact(true);
    }
    document.addEventListener("click", tried, true);
    document.addEventListener("change", tried, true);
    return () => {
      document.removeEventListener("click", tried, true);
      document.removeEventListener("change", tried, true);
    };
  }, []);
  return (
    <>
      <div className={styles.ring} ref={ring} hidden aria-hidden="true" />
      <section className={styles.hint} ref={panel} data-tour={step} data-compact={compact} tabIndex={-1} aria-label="Guided tour">
        <div className={styles.top}>
          <span>{progress}</span>
          <strong>{title}</strong>
          <button aria-label="End tour" onClick={end}>×</button>
        </div>
        {!compact && (
          <p aria-live="polite">{prompts[target] ?? (!target && step === "map"
            ? "When boats are reporting, tap a name to see its status." : tip)}</p>
        )}
        <div className={styles.actions}>
          {compact && <button aria-label="End tour" onClick={end}>×</button>}
          {!compact && <button onClick={back} disabled={pending}>Back</button>}
          {step === "routes" && !compact ? <button onClick={skipScene} disabled={pending}>Skip 3D</button>
            : <button onClick={() => setCompact(!compact)}>{compact ? "Show tip" : "Hide tip"}</button>}
          <button className={styles.next} onClick={advance} disabled={pending}>
            {pending ? "Opening…" : next} →
          </button>
        </div>
      </section>
    </>
  );
}
