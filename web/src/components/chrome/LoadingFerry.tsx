"use client";

import { createContext, useContext, useLayoutEffect, useRef, useState, type RefObject } from "react";
import Image from "next/image";
import { chimacumSketch } from "./ChimacumSketch";
import styles from "./LoadingFerry.module.css";

// Scoped to one visit to the map, across the dynamic import handoff.
export const LoadingStart = createContext<RefObject<number | null> | null>(null);

// Eight equal waves, two extra wavelengths beyond the right edge.
const waves = "M0 5 " + "q5 -4 10 0t10 0 ".repeat(10);

export function LoadingFerry() {
  const [ready, setReady] = useState(false);
  const startRef = useContext(LoadingStart);
  const loader = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const now = performance.now();
    if (startRef && startRef.current === null) startRef.current = now;
    loader.current?.style.setProperty("--phase", `${(startRef?.current ?? now) - now}ms`);
  }, [startRef]);

  function revealProfile() {
    // Account for time spent fetching and decoding the color profile.
    const now = performance.now();
    loader.current?.style.setProperty("--paint-phase", `${(startRef?.current ?? now) - now}ms`);
    setReady(true);
  }

  return (
    <div ref={loader} className={styles.loader} role="img"
      aria-label="Talking to the Sound... Chimacum" data-testid="loading-ferry">
      <div className={styles.vessel} data-ready={ready}>
        {chimacumSketch}
        <Image className={styles.profile} alt="" width={548} height={130}
          src="/assets/vessels/olympic-t.png" unoptimized loading="eager" onLoad={revealProfile} />
      </div>
      <svg className={styles.wake} viewBox="0 0 160 16" aria-hidden="true">
        <path d={waves} />
        <path d={waves} />
      </svg>
      Chimacum
    </div>
  );
}
