import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { FleetPoller, type FleetUpdate } from "@/lib/data/fleet-poller";

const snapshot = { v: 1, generated_at: "2026-07-24T12:00:00Z", vessels: [] };
const ok = () => Response.json(snapshot);
const fetchFleet = vi.fn<typeof fetch>();
let poller: FleetPoller;
let update: FleetUpdate;

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date(snapshot.generated_at));
  vi.stubGlobal("window", Object.assign(new EventTarget(), { setTimeout, clearTimeout }));
  vi.stubGlobal("fetch", fetchFleet.mockReset().mockImplementation(async () => ok()));
  poller = new FleetPoller();
  poller.subscribe((value) => { update = value; });
});

afterEach(() => {
  poller.stop();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

function hangUntilAborted() {
  fetchFleet.mockImplementationOnce((_, init) => new Promise((_, reject) => {
    init!.signal!.addEventListener("abort", () => reject(init!.signal!.reason));
  }));
}

it("keeps one loop across repeated wake events and stop/start", async () => {
  hangUntilAborted();
  hangUntilAborted();
  hangUntilAborted();
  poller.start();
  window.dispatchEvent(new Event("online"));
  poller.pollNow();
  poller.stop();
  poller.start();
  await vi.advanceTimersByTimeAsync(14_000);
  expect(fetchFleet).toHaveBeenCalledTimes(5);
  expect(update.feedState).toBe("live");
  poller.stop();
  await vi.advanceTimersByTimeAsync(60_000);
  expect(fetchFleet).toHaveBeenCalledTimes(5);
});

it("backs off after timeouts, retains positions and recovers", async () => {
  poller.start();
  await vi.advanceTimersByTimeAsync(0);
  hangUntilAborted();
  hangUntilAborted();
  poller.pollNow();
  await vi.advanceTimersByTimeAsync(14_999);
  expect(fetchFleet).toHaveBeenCalledTimes(2);
  expect(update.feedState).toBe("live");
  await vi.advanceTimersByTimeAsync(10_001);
  expect(update.feedState).toBe("down");
  expect(update.snapshot).toEqual(snapshot);
  await vi.advanceTimersByTimeAsync(10_000);
  expect(update.feedState).toBe("live");
});
