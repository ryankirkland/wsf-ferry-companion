import { orbit } from "./orbit";
import { geography } from "./geography";
import { illustrate } from "./Sound";
import type { engine } from "./engine";
import { pacing } from "./pacing";
import { duration, clamp } from "./course";
import { shot, views } from "./camera";

export type Mode = "loading" | "ready" | "lost" | "unavailable" | "failed";
export function playback(
  canvas: HTMLCanvasElement,
  progress: HTMLInputElement,
  illustration: SVGSVGElement,
  report: (mode: Mode) => void,
  choose: (view: number) => void,
) {
  const params = new URLSearchParams(location.search);
  let seconds = clamp((Number(params.get("t")) || 0) / duration) * duration;
  let view = Number(params.get("v") ?? -1);
  if (!Number.isInteger(view) || view < 0 || view >= views.length) view = -1;
  const abort = new AbortController();
  const rotation = orbit(canvas, abort.signal, () => {
    if (view === -1) {
      view = shot(seconds, -1).view;
      choose(view);
    }
  });
  let seeking = false;
  const control = {
    get view() {
      return view;
    },
    set view(value: number) {
      view = value;
      rotation.reset();
    },
    reset: rotation.reset,
    retry: start,
    speed: params.get("pause") === "1" ? 0 : 1,
    seek(value: number) {
      seeking = true;
      dirty = true;
      seconds = value;
      progress.value = String(seconds);
    },
  };
  let id = 0,
    last = 0,
    time = 12,
    first = true,
    wasPlaying = false;
  let previous = -1,
    previousView = -1,
    previousYaw = 0,
    previousTilt = 0,
    previousZoom = 1;
  let scene: ReturnType<typeof engine> | undefined;
  let attempt: AbortController | undefined;
  let pace = pacing(),
    started = performance.now();
  let running = false;
  let dirty = true;
  let loading = true;
  function status(next: Mode) {
    loading = next === "loading";
    report(next);
    performance.clearMarks("crossing:" + next);
    performance.mark("crossing:" + next);
  }
  function release() {
    attempt?.abort();
    scene?.dispose();
    scene = undefined;
  }
  function stop() {
    abort.abort();
    cancelAnimationFrame(id);
    release();
  }
  function fallback(reason: Mode) {
    release();
    running = true;
    status(reason);
    illustrate(illustration, seconds, time);
    progress.value = String(seconds);
    last = 0;
  }
  canvas.addEventListener(
    "webglcontextlost",
    (event) => {
      event.preventDefault();
      fallback("lost");
    },
    { signal: abort.signal },
  );
  canvas.addEventListener("webglcontextrestored", start, {
    signal: abort.signal,
  });
  document.addEventListener(
    "visibilitychange",
    () => {
      last = 0;
    },
    { signal: abort.signal },
  );
  async function start() {
    release();
    const request = new AbortController();
    attempt = request;
    const { signal } = request;
    started = performance.now();
    status("loading");
    const timer = window.setTimeout(() => {
      if (!signal.aborted) fallback("failed");
    }, 30000);
    try {
      const gl = canvas.getContext("webgl2", { alpha: false, antialias: true });
      if (
        !gl ||
        gl.getParameter(gl.MAX_TEXTURE_SIZE) < 4096 ||
        typeof DecompressionStream === "undefined"
      ) {
        fallback("unavailable");
        return;
      }
      const [{ engine }, data] = await Promise.all([
        import("./engine"),
        geography(signal),
      ]);
      if (signal.aborted) return;
      scene = engine(canvas, data, gl, seconds - time + 12);
      first = true;
      last = 0;
      pace = pacing();
    } catch (error) {
      if (!signal.aborted) {
        console.warn("Crossing 3D startup", error);
        fallback("failed");
      }
    } finally {
      clearTimeout(timer);
    }
  }
  function frame(now: number) {
    id = requestAnimationFrame(frame);
    if (document.hidden) {
      last = 0;
      return;
    }
    const elapsed = last ? now - last : 0;
    if (scene ? !pace.due(now, !last) : last && elapsed < 48) return;
    last = now;
    const dt = elapsed / 1000;
    if (control.speed && running) {
      seconds = (seconds + dt * control.speed) % duration;
      time += dt;
    }
    if (!scene) {
      if (running && (control.speed || dirty)) {
        if (!loading) illustrate(illustration, seconds, time);
        progress.value = String(seconds);
        dirty = false;
      }
      return;
    }
    try {
      rotation.step(dt);
      const { yaw, tilt, zoom } = rotation.current;
      const density = Math.max(
        1,
        Math.min(
          window.devicePixelRatio,
          2.5,
          Math.sqrt(2073600 / (canvas.clientWidth * canvas.clientHeight)),
        ),
      );
      const resolution = (control.speed ? pace.scale : 1) * density;

      // A pause during a cut must reveal the last frame even if it is cached.
      if (!control.speed && canvas.style.opacity !== "1")
        canvas.style.opacity = "1";
      if (
        control.speed === 0 &&
        !first &&
        !seeking &&
        !wasPlaying &&
        previous === seconds &&
        previousView === control.view &&
        previousYaw === yaw &&
        previousTilt === tilt &&
        previousZoom === zoom &&
        canvas.width === Math.round(canvas.clientWidth * density) &&
        canvas.height === Math.round(canvas.clientHeight * density)
      )
        return;
      wasPlaying = !!control.speed;
      previousYaw = yaw;
      previousTilt = tilt;
      previousZoom = zoom;
      previous = seconds;
      previousView = control.view;
      const { view, fade } = shot(seconds, control.view);
      canvas.style.opacity = String(control.speed ? fade : 1);
      progress.value = String(seconds);
      scene.draw(
        seconds,
        time,
        resolution,
        view,
        rotation.current,
        density,
        seeking,
      );
      seeking = false;

      if (first) {
        const gl = canvas.getContext("webgl2")!;
        if (gl.isContextLost() || gl.getError() !== gl.NO_ERROR)
          throw Error("Incomplete first frame");
        first = false;
        running = true;
        performance.clearMeasures("crossing:first-frame");
        performance.measure("crossing:first-frame", { start: started });
        status("ready");
      }
      if (control.speed && elapsed) pace.sample(elapsed);
    } catch (error) {
      console.warn("Crossing 3D frame", error);
      fallback("failed");
    }
  }
  id = requestAnimationFrame(frame);
  void start();
  return { control, stop };
}
