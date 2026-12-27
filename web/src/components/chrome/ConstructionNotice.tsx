"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { TOUR_SEEN_KEY, readStorage, writeStorage } from "@/lib/storage";
import styles from "./guide.module.css";

const steps = [
  {
    title: "Find your next ferry",
    text: "Open Schedule and choose your departure and destination. The first card shows the next boat. Pick a date above the list to plan ahead. Swap directions for the return trip.",
    link: "Choose a crossing",
    href: "/trip",
  },
  {
    title: "Follow a boat",
    text: "Tap a ferry on the live map for its route, position and next sailings. Boats close together? Open More or the boat menu and choose Find a ferry by name.",
    link: "Explore the map",
    href: "/",
  },
  {
    title: "Check before you leave",
    text: "Read All active alerts without signing in. For emails, choose Get alerts on a schedule and set your travel window.",
    link: "Open alerts",
    href: "/alerts?view=active",
  },
];

export function ConstructionNotice() {
  const path = usePathname();
  const dialog = useRef<HTMLDialogElement>(null);
  const replay = useRef<HTMLButtonElement>(null);
  const restoreFocus = useRef(false);
  const [step, setStep] = useState<number | null | undefined>(undefined);
  const [invite, setInvite] = useState(false);
  useEffect(() => {
    const id = window.setTimeout(() => setInvite(readStorage(TOUR_SEEN_KEY) !== "1"), 0);
    return () => window.clearTimeout(id);
  }, []);

  const offer = invite && path === "/";
  useEffect(() => {
    if (step === undefined && restoreFocus.current && !offer) {
      restoreFocus.current = false;
      replay.current?.focus({ preventScroll: true });
    }
  }, [offer, step]);

  function dismiss() {
    restoreFocus.current = offer;
    writeStorage(TOUR_SEEN_KEY, "1");
    setInvite(false);
  }

  // Commit the correct panel before the browser selects its focus target.
  useEffect(() => {
    const panel = dialog.current;
    if (step === undefined || !panel || panel.open) return;
    panel.showModal();
    panel.querySelector("button")?.focus();
  }, [step]);

  const current = typeof step === "number" ? steps[step] : null;
  const close = () => {
    if (step !== null) dismiss();
    dialog.current?.close();
  };
  return (
    <>
      {offer && (
        <div className={styles.invite}>
          <button aria-label="New here? Take a tour" onClick={() => setStep(0)}><span className={styles.greeting}>New here? </span>Take a tour</button>
          <button aria-label="Skip tour" onClick={dismiss}>
            ×
          </button>
        </div>
      )}
      <div className={styles.footer} data-testid="construction-notice">
        <button aria-label="About Sound Ferries, WSDOT data and sources" onClick={() => setStep(null)}><span className={styles.fullSource}>Beta · WSDOT data &amp; sources</span><span className={styles.briefSource}>About</span></button>
        {!offer && (
          <button ref={replay} onClick={() => setStep(0)}>
            Quick tour
          </button>
        )}
      </div>
      <dialog
        ref={dialog}
        className={styles.guide}
        aria-labelledby="guide-title"
        onClose={() => setStep(undefined)}
        onCancel={() => {
          if (step !== null) dismiss();
        }}
      >
        {current && typeof step === "number" ? (
          <>
            <div className={styles.row}>
              <strong>
                Quick tour · {step + 1} of {steps.length}
              </strong>
              <button onClick={close}>Skip tour</button>
            </div>
            <div aria-live="polite" aria-atomic="true">
              <h2 id="guide-title">{current.title}</h2>
              <p>{current.text}</p>
              <Link href={current.href} onClick={close}>
                {current.link} →
              </Link>
            </div>
            <div className={styles.row}>
              <button disabled={step === 0} onClick={() => setStep(step - 1)}>
                Back
              </button>
              <button
                className={styles.primary}
                onClick={() => (step === steps.length - 1 ? close() : setStep(step + 1))}
              >
                {step === steps.length - 1 ? "Done" : "Next"}
              </button>
            </div>
          </>
        ) : (
          <div data-testid="data-notice">
            <h2 id="guide-title">About Sound Ferries</h2>
            <p>This independent, rider-built site is in beta. It is not affiliated with WSDOT.</p>
            <p>
              Washington State Ferries (WSDOT) provides positions, schedules and alerts. Weather comes
              from the National Weather Service and air quality from AirNow (EPA).
            </p>
            <p>
              Spot a mistake? <a href="mailto:ryankirkland.py@gmail.com">ryankirkland.py@gmail.com</a>
            </p>
            <button className={styles.primary} onClick={close}>
              Close
            </button>
          </div>
        )}
      </dialog>
    </>
  );
}
