// Prefer a stable 30 fps at native scale. Only trade pixels for time
// after a second measurement at the lower cadence.
export function pacing() {
  let warmup = 5,
    frames = 0,
    total = 0,
    stable = 0,
    capped = false,
    scale = 1;
  let deadline = 0,
    probeAfter = 5;
  let longest = 0,
    slow = 0;
  function record() {
    performance.clearMarks("crossing:pacing");
    performance.mark("crossing:pacing", {
      detail: {
        frames,
        meanMs: total / frames,
        longestMs: longest,
        over50ms: slow,
        scale,
        capped,
      },
    });
    frames = total = slow = longest = 0;
  }
  return {
    get scale() {
      return scale;
    },
    get fps() {
      return capped ? 30 : 60;
    },
    // Carry the fractional remainder across refreshes, e.g. 144 Hz.
    due(now: number, reset: boolean) {
      const interval = 1000 / (capped ? 30 : 60);
      if (!reset && now < deadline - 1) return false;
      deadline =
        (reset || now - deadline >= interval ? now : deadline) + interval;
      return true;
    },
    sample(ms: number) {
      if (warmup > 0) {
        warmup--;
        return;
      }
      longest = Math.max(longest, ms);
      if (ms > 50) slow++;
      if (ms > 120 && frames >= 3 && total / frames > 35) {
        capped = true;
        scale = 0.65;
        total += ms;
        frames++;
        record();
        stable = 0;
        return;
      }
      total += ms;
      if (++frames < 90) return;
      const mean = total / frames;
      record();
      stable = mean < 35 ? stable + 1 : 0;
      if (!capped && mean > 20) {
        capped = true;
        stable = 0;
      } else if (capped && mean > 40) {
        scale = Math.max(0.65, scale - 0.12);
      } else if (capped && scale === 1 && stable >= probeAfter) {
        // Periodically try 60 again, backing off on sustained load.
        capped = false;
        stable = 0;
        probeAfter = Math.min(40, probeAfter * 2);
      } else if (stable >= 3 && scale < 1) {
        stable = 0;
        scale = Math.min(1, scale + 0.04);
      }
    },
  };
}
