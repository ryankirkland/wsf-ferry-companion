"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRef, type Ref } from "react";
import styles from "./guide.module.css";

export function ConstructionNotice({ replay, onReplay }: { replay: Ref<HTMLButtonElement>; onReplay: () => void }) {
  const path = usePathname();
  const feedback = "/feedback/?from=" + encodeURIComponent(path.replace(/\/?$/, "/"));
  const dialog = useRef<HTMLDialogElement>(null);
  return (
    <>
      <div className={styles.footer} data-testid="construction-notice">
        <button aria-label="About Sound Ferries, WSDOT data and sources" onClick={() => dialog.current?.showModal()}>
          <span className={styles.fullSource}>Beta · WSDOT data &amp; sources</span>
          <span className={styles.briefSource}>About</span>
        </button>
        <Link href={feedback} prefetch={false}>Feedback</Link>
        <button ref={replay} onClick={onReplay}>Quick tour</button>
      </div>
      <dialog ref={dialog} className={styles.guide} aria-labelledby="guide-title">
          <div data-testid="data-notice">
            <h2 id="guide-title">About Sound Ferries</h2>
            <p>This independent, rider-built site is in beta. It is not affiliated with WSDOT.</p>
            <p>
              Washington State Ferries (WSDOT) provides positions, schedules and alerts. Weather comes
              from the National Weather Service and air quality from AirNow (EPA).
            </p>
            <p>
              <Link href={feedback} onClick={() => dialog.current?.close()}>Send feedback</Link> or email <a href="mailto:hello@soundferries.com">hello@soundferries.com</a>.
            </p>
            <p onClick={() => dialog.current?.close()}>
              <Link href="/about/">About</Link> · <Link href="/privacy/">Privacy</Link> · <Link href="/terms/">Terms</Link>
            </p>
            <button className={styles.primary} onClick={() => dialog.current?.close()}>
              Close
            </button>
          </div>
      </dialog>
    </>
  );
}
