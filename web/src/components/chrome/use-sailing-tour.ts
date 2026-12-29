import { useLayoutEffect, useState } from "react";

type Phase = "loading" | "first" | "scroll" | "done" | "fits" | "fitsPartial" | "missing" | "partial";

// Wait for the chosen day to settle. A service warning or a cancellation
// can precede the first actual departure, and the list may be empty.
export function useSailingTour(day?: string) {
  const [state, setState] = useState<{ day: string; phase: Phase }>();
  useLayoutEffect(() => {
    if (!day) return;
    const selected = day;
    let frame = 0;
    let first: Element | null = null;
    let start = 0;
    let phase: Phase = "loading";
    function update(next: Phase) {
      if (phase === next) return;
      phase = next;
      setState({ day: selected, phase });
    }
    function check() {
      frame = 0;
      const settled = document.querySelector(`[data-tour-day="${day}"]`);
      if (!settled) return;
      const time = document.querySelector('[data-guide="departure"]');
      const list = time?.closest("ul");
      if (!time || !list) {
        update("missing");
        return;
      }
      if (time !== first) {
        first = time;
        time.scrollIntoView({ block: "center", behavior: "instant" });
        start = scrollY;
        update("first");
      }
      const dock = document.querySelector<HTMLElement>('nav[aria-label="Quick links"]')?.parentElement;
      const edge = dock?.offsetHeight ? dock.getBoundingClientRect().top : innerHeight;
      if (list.getBoundingClientRect().bottom <= edge + 1) {
        const partial = settled.hasAttribute("data-incomplete");
        const fits = phase === "first" || phase === "fits" || phase === "fitsPartial";
        if (fits && scrollY <= start + 20) update(partial ? "fitsPartial" : "fits");
        else update(partial ? "partial" : "done");
      } else update(scrollY > start + 20 ? "scroll" : "first");
    }
    function schedule() { if (!frame) frame = requestAnimationFrame(check); }
    const observer = new MutationObserver(schedule);
    observer.observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ["data-tour-day"] });
    window.addEventListener("scroll", schedule);
    window.addEventListener("resize", schedule);
    schedule();
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, [day]);
  return day ? state?.day === day ? state.phase : "loading" : undefined;
}

export function showLastSailing() {
  document.querySelector('[data-guide="departure"]')?.closest("ul")?.lastElementChild?.scrollIntoView({
    block: "center", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
  });
}
