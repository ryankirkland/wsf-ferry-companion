"use client";
import { KitsapOnly } from "@/hooks/use-kitsap";

import { models } from "@/lib/data/ferry-models";
import { fastFerries } from "@/lib/data/fast-ferries";
import {
  modelFor,
  passengerRoutes,
  type Port,
  type Model,
} from "./passengerRoutes";
import { useMode, type ModePreference } from "@/hooks/use-mode";
import { CrossingHeading } from "./CrossingHeading";
import { LiveSailing } from "./LiveSailing";
import type { Point } from "./course";
import type { Sailing } from "./live";
import { useEffect, useRef, useState, useMemo } from "react";
import Link from "next/link";
import { useRouteTour } from "@/components/chrome/RouteTour";
import { brand } from "@/components/chrome/Brand";
import { LoadingFerry } from "@/components/chrome/LoadingFerry";
import { Sound } from "./Sound";
import { playback, type Mode } from "./playback";
import { views } from "./camera";
import { regionalLegs } from "@/lib/data/scenic";
import {
  bremerton,
  bainbridge,
  direction,
  regionalRoute,
  type Region,
} from "./routes";
import { ControlDrawer } from "./ControlDrawer";
import drawer from "./controls.module.css";
import styles from "./stage.module.css";

export function Stage({
  points,
  island = false,
  region,
  fast,
}: {
  points: Point[];
  island?: boolean;
  region?: Region;
  fast?: Port;
}) {
  const tour = useRouteTour();
  const route = useMemo(
    () =>
      fast
        ? passengerRoutes.find((r) => r.fast === fast)!
        : region
          ? regionalRoute(region)
          : island
            ? bainbridge
            : bremerton,
    [region, island, fast],
  );
  const cinematic = route.seconds / 6;
  const { mode: light, pref, setPref } = useMode();
  const [heading, setHeading] = useState<HTMLDivElement | null>(null);
  const [departure, setDeparture] = useState<number>();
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
  useEffect(() => {
    const scene = playback(
      canvas.current!,
      progress.current!,
      illustration.current!,
      report,
      choose,
      points,
      route,
    );
    controls.current = scene.control;
    const query = new URLSearchParams(location.search);
    const requested = query.get("light");
    const startLive = query.has("live")
      ? query.get("live") === "1"
      : route !== bremerton;
    if (requested === "day" || requested === "dusk" || requested === "night") {
      setPref(requested);
    } else if (startLive) {
      setPref("auto");
    }
    if (startLive) {
      scene.control.follow(null);
      scene.control.setSpeed(1);
    }
    const requestedBoat = modelFor(Number(query.get("vessel")));
    const sync = () => {
      if (requestedBoat && "design" in requestedBoat === !!route.fast) {
        if (startLive) setTracking(requestedBoat);
        else setSimulation(requestedBoat);
        scene.control.setModel(requestedBoat);
      }
      if (!startLive) setDeparture(scene.simulatedDeparture);
      setLive(startLive);
      choose(scene.control.view);
      pause(!scene.control.speed);
    };
    sync();
    return () => scene.stop();
  }, [points, setPref, route]);
  useEffect(() => {
    controls.current!.setLight(light);
  }, [light, points, route]);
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
    <main data-crossing="" className={styles.stage}>
      <canvas
        data-lesson={tour?.step === "scene" || undefined}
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
              " from " +
              direction(route, route.westbound).replace(" → ", " to ")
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
      <div className={styles.topBar}>
        <Link href="/" className={styles.logo}>
          {brand}
        </Link>
        <div className={styles.heading}>
          <div ref={setHeading}>
            {!live && departure !== undefined && <CrossingHeading route={route} simulatedDeparture={departure} />}
          </div>
          {!ready && mode !== "loading" && (
            <small>{mode === "lost" ? "Restoring 3D…" : "Illustrated view"}</small>
          )}
        </div>
      </div>
      <ControlDrawer unavailable={!ready && mode !== "loading"}>
        <div className={drawer.route}>
          <span>{live ? "Live tracking" : "Simulation"}{fast && " (beta)"}</span>
          {live ? (
            <LiveSailing
              heading={heading}
              initial={tracking}
              points={points}
              route={route}
              follow={follow}
              paused={paused}
            />
          ) : (
            <>
              <strong>{direction(route, route.westbound)}</strong>
              <label>
                Ferry model
                <select
                  value={simulation.id}
                  onChange={(e) => {
                    const next = modelFor(Number(e.target.value))!;
                    setSimulation(next);
                    controls.current!.setModel(next);
                  }}
                >
                  {(fast ? fastFerries : models).map((m) => (
                    <option key={m.id} value={m.id}>
                      MV {m.name}
                    </option>
                  ))}
                </select>
              </label>
            </>
          )}
        </div>
        <label>
          Choose crossing
          <select
            value={route.path}
            onChange={(e) => {
              if (!e.target.value) return;
              const query = new URLSearchParams({ live: live ? "1" : "0" });
              if (pref !== "auto") query.set("light", pref);
              location.assign(e.target.value + "?" + query);
            }}
          >
            <KitsapOnly><optgroup label="Kitsap Fast Ferries (beta)">
              {passengerRoutes.map((r) => (
                <option
                  key={r.path}
                  value={r.path}
                  disabled={route.path === r.path}
                >
                  {r.name} ↔ Pier 50 (beta)
                </option>
              ))}
            </optgroup></KitsapOnly>
            <optgroup label="Washington State Ferries">
              <option value={bremerton.path} disabled={route === bremerton}>
                Bremerton ↔ Seattle
              </option>
              <option value={bainbridge.path} disabled={route === bainbridge}>
                Seattle ↔ Bainbridge
              </option>
              {regionalLegs.map((l) => (
                <option
                  key={l.path}
                  value={l.path}
                  disabled={route.path === l.path}
                >
                  {l.depName} ↔ {l.arrName}
                </option>
              ))}
            </optgroup>
          </select>
        </label>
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
        <label>
          Crossing time
          <input
            type="range"
            disabled={live}
            min="0"
            max={route.seconds}
            step="0.1"
            defaultValue="0"
            aria-label="Crossing time in seconds"
            ref={progress}
            onInput={(e) =>
              controls.current?.seek(e.currentTarget.valueAsNumber)
            }
          />
        </label>
        <div className={drawer.actions}>
          <button
            className={drawer.primary}
            onClick={() => {
              controls.current!.setSpeed(paused ? (live ? 1 : rate) : 0);
              pause(!paused);
            }}
          >
            {paused ? "Play" : "Pause"}
          </button>
          {!live && <button onClick={() => {
            controls.current!.follow(null);
            controls.current!.setSpeed(1);
            pause(false);
            setPref("auto");
            setLive(true);
          }}>Follow live</button>}
        </div>
        {ready && (
          <label>
            Camera
            {tour?.step === "scene" && !tour.result && <small>Choose Forward deck for the view from the ferry.</small>}
            <select
              aria-label="Camera"
              data-guide={tour?.step === "scene" && !tour.result ? "deck" : undefined}
              value={choice}
              onChange={(e) => {
                const v = Number(e.target.value);
                choose(v);
                controls.current!.setView(v);
                if (v === 1 && tour?.step === "scene") {
                  document.getElementById("crossing-controls")?.hidePopover();
                  tour.showResult("deck");
                }
              }}
            >
              <option value={-1}>Director</option>
              {views.map((v, i) => (
                <option key={v} value={i}>
                  {v}
                </option>
              ))}
            </select>
          </label>
        )}
        {!live && (
          <label>
            Playback speed
            <select
              value={rate}
              onChange={(e) => {
                const n = Number(e.target.value);
                speed(n);
                if (!paused) controls.current!.setSpeed(n);
              }}
            >
              <option value={1}>Real time · {route.seconds / 60} min</option>
              <option value={6}>
                Cinematic ·{" "}
                {cinematic % 60
                  ? Math.floor(cinematic / 60) + "m " + (cinematic % 60) + "s"
                  : cinematic / 60 + " min"}
              </option>
            </select>
          </label>
        )}
        <label>
          Lighting
          <select
            value={pref}
            onChange={(e) => setPref(e.target.value as ModePreference)}
          >
            <option value="auto">Pacific time</option>
            <option value="day">Day</option>
            <option value="dusk">Sunset</option>
            <option value="night">Night</option>
          </select>
        </label>
        <div className={drawer.actions}>
          {ready && (
            <button onClick={() => controls.current?.reset()}>
              Reset view
            </button>
          )}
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
              Drag or use arrow keys to rotate. Pinch, scroll or use the plus
              and minus keys to zoom.
            </span>
          </footer>
        )}
        <small>
          Geography ©{" "}
          <a href="https://www.openstreetmap.org/copyright">
            OpenStreetMap contributors
          </a>{" "}
          · ODbL
        </small>
      </ControlDrawer>
    </main>
  );
}
