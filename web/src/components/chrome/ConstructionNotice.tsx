"use client";

import { useRef, type Ref } from "react";
import styles from "./guide.module.css";

export function ConstructionNotice({ replay, onReplay }: { replay: Ref<HTMLButtonElement>; onReplay: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  return (
    <>
      <div className={styles.footer} data-testid="construction-notice">
        <button aria-label="About Sound Ferries, WSDOT data and sources" onClick={() => dialog.current?.showModal()}>
          <span className={styles.fullSource}>Beta · WSDOT data &amp; sources</span>
          <span className={styles.briefSource}>About</span>
        </button>
        <button ref={replay} onClick={onReplay}>Quick tour</button>
      </div>
      <dialog ref={dialog} className={styles.guide} aria-labelledby="guide-title">
          <div data-testid="data-notice">
            <h2 id="guide-title">About Sound Ferries</h2>
            <p>This independent, rider-built site is in beta. It is not affiliated with WSDOT or Kitsap Transit.</p>
            <p>
              Washington State Ferries (WSDOT) provides positions, schedules and alerts. Kitsap Transit provides Fast Ferry schedules, fares and notices. Weather comes
              from the National Weather Service and air quality from AirNow (EPA).
            </p>
            <p>
              Spot a mistake? <a href="mailto:ryankirkland.py@gmail.com">ryankirkland.py@gmail.com</a>
            </p>
            <button className={styles.primary} onClick={() => dialog.current?.close()}>
              Close
            </button>
          </div>
      </dialog>
    </>
  );
}
