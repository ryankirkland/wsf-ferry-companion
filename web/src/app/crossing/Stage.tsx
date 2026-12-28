"use client";
import { models, modelFor, type Model } from "@/lib/data/ferry-models";
import { useMode, type ModePreference } from "@/hooks/use-mode";
import { LiveSailing } from "./LiveSailing";
import type { Point } from "./course";
import type { Sailing } from "./live";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { BoatFab } from "@/components/nav/BoatFab";
import { useRouteTour } from "@/components/chrome/RouteTour";
import { brand } from "@/components/chrome/Brand";
import { LoadingFerry } from "@/components/chrome/LoadingFerry";
import { Sound } from "./Sound";
import { playback, type Mode } from "./playback";
import { views } from "./camera";
import { bremerton, bainbridge } from "./routes";
import styles from "./stage.module.css";

export function Stage({
  points,
  island = false,
}: {
  points: Point[];
  island?: boolean;
}) {
  const tour = useRouteTour();
  const route = island ? bainbridge : bremerton;
  const { mode: light, pref, setPref } = useMode();
  const simulationPaused = useRef(false);
  const [live, setLive] = useState(false);
  const [simulation, setSimulation] = useState<Model>(route.simulation);
  const [tracking, setTracking] = useState<Model>();
  const model = live && tracking ? tracking : simulation;
  const follow = (fix: Sailing | null) => {
    if (fix) setTracking(modelFor(fix.id));
    controls.current?.follow(fix);
  };
  const canvas = useRef<HTMLCanvasElement>(null),
    progress = useRef<HTMLInputElement>(null);
  const controls = useRef<ReturnType<typeof playback>["control"] | null>(null);
  const illustration = useRef<SVGSVGElement>(null);
  const [mode, report] = useState<Mode>("loading");
  const ready = mode === "ready";
  const [paused, pause] = useState(false);
  const [choice, choose] = useState(-1);
  const [rate, speed] = useState(1);
  const [hidden, hide] = useState(false);
  useEffect(() => {
    let timeout = 0;
    function reveal() {
      hide(false);
      window.clearTimeout(timeout);
      timeout = window.setTimeout(() => hide(true), 4000);
    }
    const scene = playback(
      canvas.current!,
      progress.current!,
      illustration.current!,
      (next) => {
        report(next);
        reveal();
      },
      choose,
      points,
      route,
    );
    controls.current = scene.control;
    const query = new URLSearchParams(location.search);
    const requested = query.get("light");
    if (requested === "day" || requested === "dusk" || requested === "night")
      setPref(requested);
    const startLive = query.has("live") ? query.get("live") === "1" : island;
    if (startLive) {
      scene.control.follow(null);
      scene.control.setSpeed(1);
    }
    const requestedBoat = modelFor(Number(query.get("vessel")));
    const sync = () => {
      if (requestedBoat) {
        const startLive = query.has("live")
          ? query.get("live") === "1"
          : island;
        if (startLive) setTracking(requestedBoat);
        else setSimulation(requestedBoat);
        scene.control.setModel(requestedBoat);
      }
      setLive(startLive);
      choose(scene.control.view);
      pause(!scene.control.speed);
    };
    sync();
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
  }, [points, setPref, island, route]);
  useEffect(() => {
    controls.current!.setLight(light);
  }, [light]);
  useEffect(() => {
    if (paused) return;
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
  }, [paused]);
  return (
    <main
      data-crossing=""
      className={styles.stage}
      data-idle={tour?.step !== "scene" && hidden && !paused && mode !== "loading"}
    >
      <canvas
        ref={canvas}
        hidden={!ready}
        aria-hidden={!ready}
        tabIndex={ready ? 0 : -1}
        aria-describedby="orbit-help"
        aria-label={
          live
            ? "Route estimate using the MV " + model.name + " model"
            : "Simulated crossing aboard MV " +
              model.name +
              (island
                ? " from Seattle to Bainbridge"
                : " from Bremerton to Seattle")
        }
      />
      {mode === "loading" && (
        <div className={styles.launch}>
          <LoadingFerry />
        </div>
      )}
      <div hidden={ready || mode === "loading"}>
        <Sound scene={illustration} model={model} />
      </div>
      <Link href="/" className={styles.logo}>
        {brand}
      </Link>
      <section aria-label="Crossing controls" className={styles.bar}>
        <header>
          {live ? (
            <LiveSailing
              initial={tracking}
              points={points}
              route={route}
              follow={follow}
              paused={paused}
            />
          ) : (
            <>
              <strong>
                {island ? "Seattle → Bainbridge" : "Bremerton → Seattle"}
              </strong>
              <label className={styles.model}>
                <span>Simulation · MV {simulation.name}</span>
                <select
                  aria-label="Ferry model"
                  value={simulation.id}
                  onChange={(e) => {
                    const next = modelFor(Number(e.target.value))!;
                    setSimulation(next);
                    controls.current!.setModel(next);
                  }}
                >
                  {models.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name}
                    </option>
                  ))}
                </select>
              </label>
            </>
          )}
          <Link
            prefetch={false}
            href={island ? "/crossing/" : "/crossing/bainbridge/"}
          >
            {island ? "Bremerton crossing" : "Bainbridge crossing"}
          </Link>
        </header>
        {!ready && (
          <p role="status">
            {mode === "loading"
              ? "Preparing 3D…"
              : mode === "lost"
                ? "Illustrated view · Restoring 3D…"
                : mode === "unavailable"
                  ? "Illustrated view · 3D unavailable"
                  : "Illustrated view · 3D could not load"}{" "}
            {mode !== "loading" && (
              <button onClick={() => controls.current?.retry()}>
                Retry 3D
              </button>
            )}
          </p>
        )}
        <input
          type="range"
          disabled={live}
          min="0"
          max={route.seconds}
          step="0.1"
          defaultValue="0"
          aria-label="Crossing time in seconds"
          ref={progress}
          onInput={(e) => controls.current?.seek(e.currentTarget.valueAsNumber)}
        />
        <div>
          <button data-guide={paused ? "scene" : "pause"}
            onClick={() => {
              controls.current!.setSpeed(paused ? (live ? 1 : rate) : 0);
              pause(!paused);
              if (!paused && tour?.step === "scene") tour.go("alerts");
            }}
          >
            {paused ? "Play" : "Pause"}
          </button>
          {ready && (
            <select
              aria-label="Camera"
              value={choice}
              onChange={(e) => {
                const v = Number(e.target.value);
                choose(v);
                controls.current!.setView(v);
              }}
            >
              <option value={-1}>Director</option>
              {views.map((v, i) => (
                <option key={v} value={i}>
                  {v}
                </option>
              ))}
            </select>
          )}
          {!live && (
            <select
              aria-label="Playback speed"
              value={rate}
              onChange={(e) => {
                const n = Number(e.target.value);
                speed(n);
                if (!paused) controls.current!.setSpeed(n);
              }}
            >
              <option value={1}>Real time · {route.seconds / 60} min</option>
              <option value={6}>
                Cinematic · {island ? "5m 50s" : "10 min"}
              </option>
            </select>
          )}
          <select
            aria-label="Lighting"
            value={pref}
            onChange={(e) => setPref(e.target.value as ModePreference)}
          >
            <option value="auto">Map time</option>
            <option value="day">Day</option>
            <option value="dusk">Sunset</option>
            <option value="night">Night</option>
          </select>
          <button
            aria-pressed={live}
            onClick={() => {
              controls.current!.follow(live ? undefined : null);
              if (!live) simulationPaused.current = paused;
              else {
                setTracking(undefined);
                controls.current!.setModel(simulation);
              }
              controls.current!.setSpeed(
                live ? (simulationPaused.current ? 0 : rate) : 1,
              );
              pause(live && simulationPaused.current);
              setLive(!live);
            }}
          >
            {live ? "Simulation" : "Follow live"}
          </button>
          <button
            onClick={() => {
              if (document.fullscreenElement) void document.exitFullscreen();
              else void document.documentElement.requestFullscreen?.();
            }}
          >
            Full screen
          </button>
        </div>
        {ready && (
          <footer>
            <span id="orbit-help">
              Drag or use arrows to rotate. Pinch, scroll or press + / - to
              zoom.
            </span>
            <button onClick={() => controls.current?.reset()}>
              Reset view
            </button>
          </footer>
        )}
        <small>
          Geography ©{" "}
          <a href="https://www.openstreetmap.org/copyright">
            OpenStreetMap contributors
          </a>{" "}
          · ODbL
        </small>
      </section>
      <BoatFab />
    </main>
  );
}
