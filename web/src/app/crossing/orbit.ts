export type Rotation = { yaw: number; tilt: number };
export function orbit(
  canvas: HTMLCanvasElement,
  signal: AbortSignal,
  onManual: () => void,
) {
  let pointer: number | undefined,
    x = 0,
    y = 0;
  const current: Rotation = { yaw: 0, tilt: 0 };
  let yaw = 0,
    tilt = 0;
  function reset() {
    yaw = tilt = current.yaw = current.tilt = 0;
  }
  function turn(horizontal: number, vertical: number) {
    onManual();
    yaw += horizontal;
    tilt = Math.max(-0.55, Math.min(0.86, tilt + vertical));
  }
  canvas.addEventListener(
    "pointerdown",
    (e) => {
      if (e.button !== 0 || !e.isPrimary) return;
      pointer = e.pointerId;
      canvas.setPointerCapture(pointer);
      x = e.clientX;
      y = e.clientY;
    },
    { signal },
  );
  canvas.addEventListener(
    "pointermove",
    (e) => {
      if (e.pointerId !== pointer) return;
      const dx = e.clientX - x,
        dy = e.clientY - y;
      if (!dx && !dy) return;
      canvas.dataset.dragging = "true";
      turn(
        (-dx * Math.PI) / canvas.clientWidth,
        (dy * 1.65) / canvas.clientHeight,
      );
      x = e.clientX;
      y = e.clientY;
    },
    { signal },
  );
  canvas.addEventListener(
    "lostpointercapture",
    () => {
      pointer = undefined;
      delete canvas.dataset.dragging;
    },
    { signal },
  );
  canvas.addEventListener(
    "keydown",
    (e) => {
      switch (e.key) {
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
      for (const key of ["yaw", "tilt"] as const) {
        const target = key === "yaw" ? yaw : tilt;
        current[key] +=
          Math.abs(target - current[key]) < 0.0001
            ? target - current[key]
            : (target - current[key]) * ease;
      }
    },
  };
}
