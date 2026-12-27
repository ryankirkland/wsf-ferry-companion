import { orbit } from "./orbit";
import { engine, geography } from "./engine";
import { duration, clamp } from "./course";
import { shot, views } from "./camera";

export function playback(
  canvas: HTMLCanvasElement,
  progress: HTMLInputElement,
  error: () => void,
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
    speed: params.get("pause") === "1" ? 0 : 1,
    seek(value: number) {
      seeking = true;
      seconds = value;
      progress.value = String(seconds);
    },
  };
  let id = 0,
    dispose = () => {};
  function stop() {
    abort.abort();
    cancelAnimationFrame(id);
    dispose();
  }
  canvas.addEventListener(
    "webglcontextlost",
    () => {
      stop();
      error();
    },
    { signal: abort.signal },
  );
  geography(abort.signal)
    .then((data) => {
      if (abort.signal.aborted) return;
      const scene = engine(canvas, data, seconds);
      dispose = scene.dispose;
      let last = 0,
        time = 12,
        scale = 1,
        warmup = 5,
        stableWindows = 0,
        frames = 0,
        total = 0,
        fallback = false;
      document.addEventListener(
        "visibilitychange",
        () => {
          last = 0;
        },
        { signal: abort.signal },
      );
      let previous = -1,
        previousView = -1,
        previousYaw = 0,
        previousTilt = 0,
        previousZoom = 1;
      function frame(now: number) {
        id = requestAnimationFrame(frame);
        if (document.hidden) {
          last = 0;
          return;
        }
        const elapsed = last ? now - last : 0;
        if (fallback && last && elapsed < 30) return;
        last = now;
        const dt = elapsed / 1000;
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
        const resolution = scale * density;
        if (control.speed) {
          seconds = (seconds + dt * control.speed) % duration;
          time += dt;
        }
        // A pause during a cut must reveal the last frame even if it is cached.
        if (!control.speed && canvas.style.opacity !== "1")
          canvas.style.opacity = "1";
        if (
          control.speed === 0 &&
          !seeking &&
          previous === seconds &&
          previousView === control.view &&
          previousYaw === yaw &&
          previousTilt === tilt &&
          previousZoom === zoom &&
          canvas.width === Math.round(canvas.clientWidth * density) &&
          canvas.height === Math.round(canvas.clientHeight * density)
        )
          return;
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
        if (!control.speed) return;
        // Shader compilation and first uploads can stall the initial frames.
        // Don't permanently select the low tier based on startup latency.
        if (warmup > 0) {
          warmup--;
          return;
        }
        if (elapsed > 120 && frames >= 3 && total / frames > 35) {
          scale = 0.65;
          fallback = true;
        }
        total += Math.min(elapsed, 100);
        if (++frames === 90) {
          const mean = total / frames;
          // Recover only after sustained headroom. A single light
          // window after a downshift often causes a resize loop.
          stableWindows = mean < 17.4 ? stableWindows + 1 : 0;
          if (mean > 20 && !fallback) {
            if (scale > 0.66) scale = Math.max(0.65, scale - 0.12);
            else fallback = true;
          } else if (stableWindows >= 3 && scale < 1) {
            stableWindows = 0;
            scale = Math.min(1, scale + 0.04);
          }
          total = frames = 0;
        }
      }
      id = requestAnimationFrame(frame);
    })
    .catch((e) => {
      if (!abort.signal.aborted) {
        console.error(e);
        error();
      }
    });
  return { control, stop };
}
