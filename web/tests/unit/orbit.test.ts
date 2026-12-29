import { expect, test } from "vitest";
import { orbit } from "@/app/crossing/orbit";

function camera() {
  const controller = new AbortController();
  const canvas: EventTarget = Object.assign(new EventTarget(), { dataset: { lesson: "true" } });
  const view = orbit(canvas as HTMLCanvasElement, controller.signal, () => {});
  const steps: string[] = [];
  canvas.addEventListener("tour-gesture", e => steps.push((e as CustomEvent).detail));
  function send(type: string, fields: Record<string, number | boolean>) {
    const event = Object.assign(new Event(type, { cancelable: true }), fields);
    canvas.dispatchEvent(event);
    view.step(5);
    return event.defaultPrevented;
  }
  return { view, steps, controller, send };
}

test("trackpad wheel pinches change the camera and report both tour directions", () => {
  const { view, steps, send, controller } = camera();
  expect(send("wheel", { ctrlKey: true, deltaY: -30 })).toBe(true);
  expect(view.current.zoom).toBeGreaterThan(1);
  expect(send("wheel", { ctrlKey: true, deltaY: 30 })).toBe(true);
  expect(view.current.zoom).toBeCloseTo(1);
  expect(steps).toEqual(["in", "out"]);
  expect(send("wheel", { metaKey: true, deltaY: -30 })).toBe(false);
  controller.abort();
  expect(send("wheel", { ctrlKey: true, deltaY: -30 })).toBe(false);
});

test("WebKit scale is cumulative and each pinch starts with a fresh baseline", () => {
  const { view, send, steps } = camera();
  for (let i = 0; i < 2; i++) {
    expect(send("gesturestart", { scale: 1 })).toBe(true);
    send("gesturechange", { scale: 1.25 });
    send("gesturechange", { scale: 1.5 });
    send("gesturechange", { scale: 1.5 });
    expect(view.current.zoom).toBeCloseTo(1.5);
    send("gesturechange", { scale: 1 });
    send("gestureend", { scale: 1 });
    expect(view.current.zoom).toBeCloseTo(1);
  }
  expect(steps).toEqual(["in", "in", "out", "in", "in", "out"]);
});
