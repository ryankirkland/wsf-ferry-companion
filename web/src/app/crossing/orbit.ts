export type Rotation = { yaw: number; tilt: number; zoom?: number };
export function orbit(
  canvas: HTMLCanvasElement,
  signal: AbortSignal,
  onManual: () => void,
) {
  const active = new Map<number, { x: number; y: number }>();
  const current = { yaw: 0, tilt: 0, zoom: 1 };
  const target = { ...current };
  function reset() {
    Object.assign(target, { yaw: 0, tilt: 0, zoom: 1 });
    Object.assign(current, target);
  }
  function gesture(detail: string) {
    if (canvas.dataset.lesson) canvas.dispatchEvent(new CustomEvent("tour-gesture", { bubbles: true, detail }));
  }
  function zoom(factor: number) {
    const next = Math.max(1, Math.min(6, target.zoom * factor));
    if (next === target.zoom) return;
    onManual();
    gesture(next > target.zoom ? "in" : "out");
    target.zoom = next;
  }
  function turn(horizontal: number, vertical: number) {
    onManual();
    gesture("drag");
    target.yaw += horizontal;
    target.tilt = Math.max(-0.55, Math.min(0.86, target.tilt + vertical));
  }
  // Safari reports cumulative trackpad scale. Use ratios so a stationary
  // pinch never keeps zooming. Touchscreens already use the pointer pair.
  let previousScale: number | undefined;
  function pinch(event: Event) {
    if (active.size >= 2 || event.type === "gestureend") {
      previousScale = undefined;
      return;
    }
    const { scale } = event as Event & { scale: number };
    if (!Number.isFinite(scale) || scale <= 0) return;
    event.preventDefault();
    if (event.type === "gesturechange" && previousScale !== undefined) {
      zoom(scale / previousScale);
    }
    previousScale = scale;
  }
  for (const name of ["gesturestart", "gesturechange", "gestureend"]) {
    canvas.addEventListener(name, pinch, { signal, passive: false });
  }
  canvas.addEventListener(
    "wheel",
    (e) => {
      if (e.metaKey || !e.deltaY) return;
      // Chromium and Firefox encode trackpad pinches as Ctrl + wheel.
      if (e.ctrlKey) {
        e.preventDefault();
        if (previousScale === undefined) zoom(Math.exp(-e.deltaY * 0.01));
        return;
      }
      e.preventDefault();
      const units =
        e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? canvas.clientHeight : 1;
      zoom(Math.exp(-e.deltaY * units * 0.0017));
    },
    { signal, passive: false },
  );
  canvas.addEventListener(
    "pointerdown",
    (e) => {
      if (e.button !== 0 || active.size >= 2) return;
      canvas.setPointerCapture(e.pointerId);
      active.set(e.pointerId, { x: e.clientX, y: e.clientY });
    },
    { signal },
  );
  canvas.addEventListener(
    "pointermove",
    (e) => {
      const p = active.get(e.pointerId);
      if (!p) return;
      const dx = e.clientX - p.x,
        dy = e.clientY - p.y;
      if (!dx && !dy) return;
      canvas.dataset.dragging = "true";
      if (active.size === 2) {
        const [a, b] = active.values();
        const other = (p === a ? b : a)!;
        const before = Math.hypot(p.x - other.x, p.y - other.y);
        const after = Math.hypot(e.clientX - other.x, e.clientY - other.y);
        if (before > 3 && after > 3) zoom(after / before);
      } else {
        const sensitivity = 1 / Math.sqrt(target.zoom);
        turn(
          ((-dx * Math.PI) / canvas.clientWidth) * sensitivity,
          ((dy * 1.65) / canvas.clientHeight) * sensitivity,
        );
      }
      p.x = e.clientX;
      p.y = e.clientY;
    },
    { signal },
  );
  function release(e: PointerEvent) {
    active.delete(e.pointerId);
    if (!active.size) delete canvas.dataset.dragging;
  }
  for (const event of [
    "pointercancel",
    "pointerup",
    "lostpointercapture",
  ] as const)
    canvas.addEventListener(event, release, { signal });
  canvas.addEventListener(
    "keydown",
    (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      switch (e.key) {
        case "+":
        case "=":
          zoom(1.3);
          break;
        case "-":
          zoom(1 / 1.3);
          break;
        case "ArrowLeft":
          turn(-0.15, 0);
          break;
        case "ArrowRight":
          turn(0.15, 0);
          break;
        case "ArrowUp":
          turn(0, 0.08);
          break;
        case "ArrowDown":
          turn(0, -0.08);
          break;
        case "Home":
          reset();
          break;
        default:
          return;
      }
      e.preventDefault();
    },
    { signal },
  );
  return {
    current,
    reset,
    step(dt: number) {
      const ease = 1 - Math.exp(-14 * dt);
      for (const key of ["yaw", "tilt", "zoom"] as const) {
        const goal = target[key];
        current[key] +=
          Math.abs(goal - current[key]) < 0.0001
            ? goal - current[key]
            : (goal - current[key]) * ease;
      }
    },
  };
}
