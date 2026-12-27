"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { playback } from "./playback";
import { views } from "./camera";
import styles from "./stage.module.css";

export function Stage() {
  const canvas = useRef<HTMLCanvasElement>(null),
    progress = useRef<HTMLInputElement>(null);
  const controls = useRef<ReturnType<typeof playback>["control"] | null>(null);
  const [failed, fail] = useState(false);
  const [paused, pause] = useState(false);
  const [choice, choose] = useState(-1);
  const [rate, speed] = useState(1);
  const [hidden, hide] = useState(false);
  useEffect(() => {
    const scene = playback(
      canvas.current!,
      progress.current!,
      () => fail(true),
      choose,
    );
    controls.current = scene.control;
    const sync = () => {
      choose(scene.control.view);
      pause(!scene.control.speed);
    };
    sync();
    let timeout = 0;
    function reveal() {
      hide(false);
      window.clearTimeout(timeout);
      timeout = window.setTimeout(() => hide(true), 4000);
    }
    reveal();
    window.addEventListener("pointermove", reveal);
    window.addEventListener("pointerdown", reveal);
    window.addEventListener("keydown", reveal);
    return () => {
      window.clearTimeout(timeout);
      scene.stop();
      window.removeEventListener("pointermove", reveal);
      window.removeEventListener("pointerdown", reveal);
      window.removeEventListener("keydown", reveal);
    };
  }, []);
  useEffect(() => {
    if (paused || failed) return;
    let stopped = false;
    let lock: WakeLockSentinel | undefined;
    async function acquire() {
      if (document.hidden) return;
      try {
        const next = await navigator.wakeLock?.request("screen");
        if (stopped) await next?.release();
        else lock = next;
      } catch {
        // Battery saver or an unsupported browser can decline a wake lock.
      }
    }
    void acquire();
    document.addEventListener("visibilitychange", acquire);
    return () => {
      stopped = true;
      document.removeEventListener("visibilitychange", acquire);
      void lock?.release().catch(() => {});
    };
  }, [paused, failed]);
  return (
    <main
      data-crossing=""
      className={styles.stage}
      data-idle={hidden && !failed && !paused}
    >
      <canvas
        ref={canvas}
        tabIndex={0}
        aria-describedby="orbit-help"
        aria-label="Simulated crossing aboard MV Kitsap from Bremerton to Seattle"
      />
      <section aria-label="Crossing controls" className={styles.bar}>
        <header>
          <strong>Bremerton → Seattle</strong>
          <span>Simulation · MV Kitsap</span>
          <Link href="/">Live map</Link>
        </header>
        {failed && (
          <p>
            Could not start the crossing. Check WebGL 2 and your connection,
            then <button onClick={() => location.reload()}>reload</button>.
          </p>
        )}
        <input
          type="range"
          min="0"
          max="3600"
          step="0.1"
          defaultValue="0"
          aria-label="Crossing time in seconds"
          ref={progress}
          onInput={(e) => controls.current?.seek(e.currentTarget.valueAsNumber)}
        />
        <div>
          <button
            onClick={() => {
              controls.current!.speed = paused ? rate : 0;
              pause(!paused);
            }}
          >
            {paused ? "Play" : "Pause"}
          </button>
          <select
            aria-label="Camera"
            value={choice}
            onChange={(e) => {
              const v = Number(e.target.value);
              choose(v);
              controls.current!.view = v;
            }}
          >
            <option value={-1}>Director</option>
            {views.map((v, i) => (
              <option key={v} value={i}>
                {v}
              </option>
            ))}
          </select>
          <select
            aria-label="Playback speed"
            value={rate}
            onChange={(e) => {
              const n = Number(e.target.value);
              speed(n);
              if (!paused) controls.current!.speed = n;
            }}
          >
            <option value={1}>Real time · 60 min</option>
            <option value={6}>Cinematic · 10 min</option>
          </select>
          <button
            onClick={() => {
              if (document.fullscreenElement) void document.exitFullscreen();
              else void document.documentElement.requestFullscreen?.();
            }}
          >
            Full screen
          </button>
        </div>
        <footer>
          <span id="orbit-help">
            Drag or use arrows to rotate. Pinch, scroll or press + / - to zoom.
          </span>
          <button onClick={() => controls.current?.reset()}>Reset view</button>
        </footer>
        <small>
          Geography ©{" "}
          <a href="https://www.openstreetmap.org/copyright">
            OpenStreetMap contributors
          </a>{" "}
          · ODbL
        </small>
      </section>
    </main>
  );
}
