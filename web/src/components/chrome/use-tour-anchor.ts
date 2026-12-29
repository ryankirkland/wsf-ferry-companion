import { useLayoutEffect, useState, type RefObject } from "react";

// A step may open another control, or the feed may supply an empty state.
const alternatives: Record<string, string[]> = {
  dates: ["tomorrow", "dates"],
  map: ["closeBoat", "mapRetry", "map"],
  routes: ["mapRetry", "only", "routes"],
  alerts: ["alerts", "retry", "empty"],
  email: ["crossing", "email"],
};

export function useTourAnchor(step: string, panel: RefObject<HTMLElement | null>, ring: RefObject<HTMLElement | null>, compact: boolean) {
  const [name, setName] = useState("");
  useLayoutEffect(() => {
    const box = panel.current!;
    const focus = ring.current!;
    const motion = window.matchMedia("(prefers-reduced-motion: no-preference)");
    const viewport = window.visualViewport;
    if (compact) {
      focus.setAttribute("hidden", "");
      box.setAttribute("data-side", "");
      box.style.removeProperty("left");
      box.style.removeProperty("top");
      return;
    }
    const names = alternatives[step] ?? [step];
    let target: HTMLElement | undefined;
    let frame = 0;
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(place);
    };
    const resize = new ResizeObserver(schedule);
    resize.observe(box);
    // MapLibre positions markers with transforms, which do not trigger resize.
    const motionObserver = new MutationObserver(schedule);
    // Notices and the crossing illustration can move the rider switch
    // without changing the dimensions of the switch itself.
    if (step === "schedule") resize.observe(document.body);
    let scheduleTop: number | undefined;
    let scheduleVisible = false;
    let lastWidth = 0;

    function place() {
      frame = 0;
      const match = names.map((key) => document.querySelector<HTMLElement>(`[data-guide="${key}"]`))
        .find((el) => el && el.getClientRects().length &&
          (el.matches("summary") || !el.closest("details:not([open])"))) ?? undefined;
      const changed = match !== target;
      if (changed) {
        if (target) resize.unobserve(target);
        motionObserver.disconnect();
        target = match;
        if (target?.dataset.guide === "map") {
          motionObserver.observe(target, { attributes: true, attributeFilter: ["style", "class"] });
        }
        if (target) resize.observe(target);
        setName(target?.dataset.guide ?? "");
      }

      // Animate only deliberate handoffs. Scroll and resize tracking must
      // stay exact, including when the rider taps again mid-transition.
      const previous = changed && !focus.hidden && motion.matches ? focus.getBoundingClientRect() : null;
      const top = (viewport?.offsetTop ?? 0) + 10;
      const width = document.documentElement.clientWidth;
      const rotated = lastWidth !== width && (step === "schedule" || step === "dates");
      lastWidth = width;
      const links = document.querySelector<HTMLElement>('nav[aria-label="Quick links"]');
      const dock = links?.offsetHeight ? links : links?.parentElement;
      const bottom = Math.min((viewport?.offsetTop ?? 0) + (viewport?.height ?? innerHeight),
        step !== "service" && dock?.offsetHeight ? dock.getBoundingClientRect().top : Infinity) - 10;
      // Measure the shorter docked tip first so the full tip doesn't end
      // up covering the rider's selection on a small screen.
      const dateTip = target?.dataset.guide === "dates";
      const shortDate = dateTip && innerHeight <= 460;
      if (changed && dateTip) box.dataset.side = "dock";
      const { width: w, height: h } = box.getBoundingClientRect();
      const gap = innerHeight <= 460 && step !== "map" ? 10 : 16;
      const boat = target?.dataset.guide === "map" && target.querySelector(".boat");
      let rect = (boat || target)?.getBoundingClientRect();
      if (boat && rect && rect.height < 44) {
        rect = new DOMRect(rect.left, rect.top + rect.height / 2 - 22, rect.width, 44);
      }
      // Compare document coordinates so a reader scrolling away never
      // triggers a scroll back to the switch.
      const offset = step === "schedule" && rect ? rect.top + window.scrollY : undefined;
      const moved = offset !== undefined && scheduleTop !== undefined && Math.abs(offset - scheduleTop) > 1 && scheduleVisible;
      scheduleTop = offset;
      if ((changed || moved || rotated) && !boat && target && rect && (rect.top < top || rect.bottom + (dateTip ? h + gap : 0) > bottom || rect.left < 0 || rect.right > width)) {
        if (shortDate && rect.top >= top && rect.height + h + gap <= bottom - top) {
          // Scroll only as far as the docked prompt needs, keeping the rider mode in view.
          window.scrollBy({ top: Math.ceil(rect.bottom + h + gap - bottom), behavior: "instant" });
        } else {
          target.scrollIntoView({ block: "center", inline: "nearest", behavior: "instant" });
        }
        rect = target.getBoundingClientRect();
      }

      // Centering can leave two unusably small gaps. Make one continuous
      // space above the switch, without fighting deliberate manual scrolling.
      if (step === "schedule" && (changed || moved || rotated) && target && rect &&
          rect.top - top < h + gap && bottom - rect.bottom < h + gap &&
          rect.height + h + gap <= bottom - top) {
        const above = Math.floor(rect.top - top - h - gap);
        const below = Math.ceil(rect.bottom + h + gap - bottom);
        window.scrollBy({ top: window.scrollY + above >= 0 ? above : below, behavior: "instant" });
        rect = target.getBoundingClientRect();
      }

      // A visible switch may temporarily have no room for a ring as the
      // forecast and alerts arrive. Only stop following it if it scrolls away.
      scheduleVisible = !!rect && rect.bottom >= top && rect.top <= bottom;

      // Stay clear of the target. On very short screens or after scrolling
      // away, keep navigation available without pointing at unrelated UI.
      let x = (width - w) / 2;
      let y = top;
      let side = "";
      if (rect && rect.top >= top - 10 && rect.bottom <= bottom + 10 && rect.left >= 0 && rect.right <= width) {
        const center = rect.left + rect.width / 2;
        x = Math.max(10, Math.min(center - w / 2, width - w - 10));
        const above = rect.top - top;
        const below = bottom - rect.bottom;
        const besideDate = shortDate && rect.right + gap + w < width - 10;
        if (!besideDate && (below >= h + gap || above >= h + gap)) {
          side = above >= h + gap && (boat || above > below || target?.dataset.guide === "only" || target?.dataset.guide === "closeBoat") ? "above" : "below";
          y = side === "below" ? rect.bottom + gap : rect.top - gap - h;
          box.style.setProperty("--tip-x", Math.max(20, Math.min(w - 20, center - x)) + "px");
        } else if (rect.right + gap + w < width - 10 || rect.left > w + gap + 10) {
          side = rect.left > w + gap + 10 ? "left" : "right";
          x = side === "left" ? rect.left - gap - w : rect.right + gap;
          y = Math.max(top, Math.min(bottom - h, rect.top + rect.height / 2 - h / 2));
          box.style.setProperty("--tip-y", Math.max(18, Math.min(h - 18, rect.top + rect.height / 2 - y)) + "px");
        } else {
          y = above > below ? top : bottom - h;
        }
        // Leave the rider switch and alert filters visible while pointing
        // to the next control. Keep the ring without covering the result.
        if (!besideDate && (dateTip || step === "mine") && below >= h + gap) {
          side = "dock";
          y = bottom - h;
        }
        Object.assign(focus.style, { left: rect.left - 4 + "px", top: rect.top - 4 + "px",
          width: rect.width + 8 + "px", height: rect.height + 8 + "px" });
      } else if (step === "map") {
        y = bottom - h - 60;
      }
      if (changed) {
        focus.getAnimations().forEach(animation => animation.cancel());
        if (side && previous && rect) {
          const dx = previous.left - rect.left + 4;
          const dy = previous.top - rect.top + 4;
          const sx = previous.width / (rect.width + 8);
          const sy = previous.height / (rect.height + 8);
          focus.animate([
            { transform: `translate(${dx}px, ${dy}px) scale(${sx}, ${sy})`, opacity: .55 },
            { transform: "none", opacity: 1 },
          ], { duration: 360, easing: "cubic-bezier(.2,.75,.2,1)" });
        } else if (side && motion.matches) {
          focus.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 280 });
        }
      }
      if (focus.hidden !== !side) focus.hidden = !side;
      box.dataset.side = side;
      box.style.left = x + "px";
      box.style.top = Math.max(top, y) + "px";
    }

    // Next mounts page content and live controls after the tour changes.
    const changes = new MutationObserver(schedule);
    changes.observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ["open", "data-guide"] });
    window.addEventListener("scroll", schedule, true);
    window.addEventListener("resize", schedule);
    document.addEventListener("animationend", schedule);
    viewport?.addEventListener("resize", schedule);
    viewport?.addEventListener("scroll", schedule);
    place();
    return () => {
      changes.disconnect();
      motionObserver.disconnect();
      resize.disconnect();
      window.removeEventListener("scroll", schedule, true);
      window.removeEventListener("resize", schedule);
      document.removeEventListener("animationend", schedule);
      viewport?.removeEventListener("resize", schedule);
      viewport?.removeEventListener("scroll", schedule);
      cancelAnimationFrame(frame);
    };
  }, [step, panel, ring, compact]);
  return name;
}
