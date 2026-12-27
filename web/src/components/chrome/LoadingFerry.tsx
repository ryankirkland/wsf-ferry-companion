"use client";

import { useLayoutEffect, useRef } from "react";
import styles from "./LoadingFerry.module.css";

// Eight equal waves, two extra wavelengths beyond the right edge.
const waves = "M0 5 " + "q5 -4 10 0t10 0 ".repeat(10);

export function LoadingFerry() {
  const loader = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    // The chunk placeholder and the map veil mount in succession. Share
    // the document clock so the second boat picks up the first one's motion.
    loader.current?.style.setProperty("--phase", `-${performance.now()}ms`);
  }, []);

  return (
    <div ref={loader} className={styles.loader} role="img"
      aria-label="Talking to the Sound... Chimacum" data-testid="loading-ferry">
      <div className={styles.vessel} />
      <svg className={styles.wake} viewBox="0 0 160 16" aria-hidden="true">
        <path d={waves} />
        <path d={waves} />
      </svg>
      Chimacum
    </div>
  );
}
