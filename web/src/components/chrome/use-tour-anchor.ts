import { useLayoutEffect, useState, type RefObject } from "react";

// A step may open another control, or the feed may supply an empty state.
const alternatives: Record<string, string[]> = {
  schedule: ["times", "schedule"],
  passenger: ["fares", "dates"],
  vehicle: ["driveFares", "fares", "dates"],
  bulletin: ["subscribe", "notice", "bell", "mine"],
  finish: ["home", "homeDesktop"],
  explore: ["sailings", "closeBoat", "mapRetry"],
  map: ["sailings", "closeBoat", "mapRetry", "map", "routes"],
  routes: ["mapRetry", "only", "routes"],
  filtered: ["follow", "closeBoat", "mapRetry", "noBoat"],
  orbit: ["noScene"],
  scene: ["noScene", "scene"],
  service: ["service", "serviceDesktop"],
  alerts: ["alerts"],
};

export function useTourAnchor(step: string, panel: RefObject<HTMLElement | null>, ring: RefObject<HTMLElement | null>) {
  const [name, setName] = useState("");
  useLayoutEffect(() => {
    const box = panel.current!;
    const focus = ring.current!;
    const motion = window.matchMedia("(prefers-reduced-motion: no-preference)");
    const viewport = window.visualViewport;
    const names = alternatives[step] ?? [step];
    let target: HTMLElement | undefined;
    let lastGuide: string | undefined;
    let unavailableVessel = false;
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
    if (step === "schedule" || step === "dates") resize.observe(document.body);
    let scheduleTop: number | undefined;
    let scheduleVisible = false;
    let lastWidth = 0;

    function place() {
      frame = 0;
      const noFeed = step === "alerts" && document.querySelector('[data-guide="retry"], [data-guide="empty"]');
      let match = (noFeed ? ["mine"] : names).map(key => document.querySelector<HTMLElement>(`[data-guide="${key}"]`))
        .find((el) => el && el.getClientRects().length &&
          (el.matches("summary") || !el.closest("details:not([open])"))) ?? undefined;
      // Closing a sheet without Follow in 3D must not send the rider
      // straight back to the same ferry. Another boat can still be opened.
      if (step === "filtered" && match?.closest("[data-vessel-sheet]")) {
        unavailableVessel = match.dataset.guide === "closeBoat";
      }
      // A missing boat or unavailable 3D scene leaves Alerts as the
      // next action, not the Routes or Camera control reporting the gap.
      if ((!match && unavailableVessel) || match?.dataset.guide === "noBoat" || match?.dataset.guide === "noScene") {
        match = document.querySelector<HTMLElement>('[data-guide="service"]') ?? undefined;
      }
      // Live capacity can change the lesson on the same Fares button.
      const guide = match?.dataset.guide ?? "";
      const changed = match !== target || guide !== lastGuide;
      lastGuide = guide;
      if (changed) {
        if (target) resize.unobserve(target);
        motionObserver.disconnect();
        target = match;
        if (target?.dataset.guide === "map") {
          motionObserver.observe(target, { attributes: true, attributeFilter: ["style", "class"] });
        }
        if (target) resize.observe(target);
        setName(guide);
      }

      // Animate only deliberate handoffs. Scroll and resize tracking must
      // stay exact, including when the rider taps again mid-transition.
      const previous = changed && !focus.hidden && motion.matches ? focus.getBoundingClientRect() : null;
      const top = (viewport?.offsetTop ?? 0) + 10;
      const width = document.documentElement.clientWidth;
      const rotated = lastWidth !== width && (step === "schedule" || step === "dates" || step === "vehicle" || target?.dataset.guide === "sailings");
      lastWidth = width;
      const links = document.querySelector<HTMLElement>('nav[aria-label="Quick links"]');
      const dock = links?.offsetHeight ? links : links?.parentElement;
      // The vessel card covers the floating desktop links. Its controls
      // can legitimately sit below the top of that navigation.
      const reserveDock = guide !== "service" && step !== "finish" && !target?.closest("[data-vessel-sheet]");
      const bottom = Math.min((viewport?.offsetTop ?? 0) + (viewport?.height ?? innerHeight),
        reserveDock && dock?.offsetHeight ? dock.getBoundingClientRect().top : Infinity) - 10;
      const dateTip = target?.dataset.guide === "dates";
      const driveFares = target?.dataset.guide === "driveFares";
      const underHeader = ["times", "driveFares", "fares", "departure"].includes(target?.dataset.guide ?? "");
      const sticky = underHeader ? document.querySelector("[data-itinerary]")?.getBoundingClientRect() : null;
      const shortDate = dateTip && innerHeight <= 460;
      const { width: w, height: h } = box.getBoundingClientRect();
      const gap = innerHeight <= 460 && step !== "map" ? 10 : 14;
      const boat = target?.dataset.guide === "map" && target.querySelector(".boat");
      let rect = (boat || target)?.getBoundingClientRect();
      const besideFares = driveFares && rect && rect.right + gap + w <= width - 10;
      if (target && rect && sticky && driveFares && (changed || rotated)) {
        // Keep the count and button in place when a side tip fits.
        // On phones, leave one uninterrupted space for the tip below.
        const count = target.previousElementSibling?.getBoundingClientRect();
        const pinned = sticky.height + top;
        const overflow = rect.bottom + (besideFares ? 0 : h + gap) - bottom;
        if (count && (count.top < pinned || overflow > 0)) {
          const distance = besideFares && overflow > 0 ? Math.ceil(overflow) : count.top - pinned;
          window.scrollBy({ top: distance, behavior: "instant" });
          rect = target.getBoundingClientRect();
        }
      } else if (target && rect && sticky && changed && (rect.top < sticky.bottom + 8 || rect.bottom > bottom)) {
        window.scrollBy({ top: rect.top - sticky.bottom - 14, behavior: "instant" });
        rect = target.getBoundingClientRect();
      }
      if (target && rect && step === "bulletin" && changed && target.dataset.guide !== "mine") {
        target.scrollIntoView({ block: "center", behavior: "instant" });
        rect = target.getBoundingClientRect();
      }
      if (target && rect && target.dataset.guide === "sailings" && (changed || rotated)) {
        target.scrollIntoView({ block: "center", behavior: "instant" });
        rect = target.getBoundingClientRect();
      }
      if (boat && rect && rect.height < 44) {
        rect = new DOMRect(rect.left, rect.top + rect.height / 2 - 22, rect.width, 44);
      }
      // Compare document coordinates so a reader scrolling away never
      // triggers a scroll back to the switch.
      const offset = step === "schedule" && rect ? rect.top + window.scrollY : undefined;
      const moved = offset !== undefined && scheduleTop !== undefined && Math.abs(offset - scheduleTop) > 1 && scheduleVisible;
      scheduleTop = offset;
      if ((changed || moved || rotated) && !boat && target && rect && (rect.top < top || rect.bottom + (dateTip ? h + gap : 0) > bottom || rect.left < 0 || rect.right > width)) {
        if (dateTip && rect.top >= top && rect.height + h + gap <= bottom - top) {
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
      // Full-bleed tabs touch the viewport edges. Draw inside the tab
      // so the complete ring remains visible around its icon and label.
      const pad = (guide === "home" || guide === "service") && !links?.offsetHeight ? -3 : 4;
      let x = (width - w) / 2;
      let y = top;
      let side = "";
      if (rect && rect.top >= top - 10 && rect.bottom <= bottom + 10 && rect.left >= 0 && rect.right <= width) {
        const center = rect.left + rect.width / 2;
        x = Math.max(10, Math.min(center - w / 2, width - w - 10));
        const above = rect.top - top;
        const below = bottom - rect.bottom;
        const besideDate = shortDate && rect.right + gap + w < width - 10;
        const besideBoat = boat && innerHeight <= 460 && (rect.right + gap + w < width - 10 || rect.left > w + gap + 10);
        if (!besideDate && !besideBoat && !besideFares && (below >= h + gap || above >= h + gap)) {
          side = above >= h + gap && (boat || above > below || target?.dataset.guide === "only" || target?.dataset.guide === "closeBoat" || target?.dataset.guide === "subscribe") ? "above" : "below";
          y = side === "below" ? rect.bottom + gap : rect.top - gap - h;
          box.style.setProperty("--tip-x", Math.max(20, Math.min(w - 20, center - x)) + "px");
        } else if (besideFares || rect.right + gap + w < width - 10 || rect.left > w + gap + 10) {
          side = !besideFares && rect.left > w + gap + 10 ? "left" : "right";
          x = side === "left" ? rect.left - gap - w : rect.right + gap;
          y = Math.max(top, Math.min(bottom - h, rect.top + rect.height / 2 - h / 2));
          box.style.setProperty("--tip-y", Math.max(18, Math.min(h - 18, rect.top + rect.height / 2 - y)) + "px");
        } else {
          y = above > below ? top : bottom - h;
        }
        if (((dateTip && !besideDate) || (driveFares && !besideFares) || target?.dataset.guide === "follow") && below >= h + gap) {
          side = "below";
          y = rect.bottom + gap;
        }
        Object.assign(focus.style, { left: rect.left - pad + "px", top: rect.top - pad + "px",
          width: rect.width + 2 * pad + "px", height: rect.height + 2 * pad + "px" });
      } else if (step === "map" || step === "explore" || step === "orbit") {
        y = bottom - h - 10;
        if (width > innerHeight && innerHeight <= 460) {
          x = 10;
          y = (top + bottom - h) / 2;
        }
      } else if (step === "reading") {
        y = bottom - h;
      }
      if (changed) {
        focus.getAnimations().forEach(animation => animation.cancel());
        if (side && previous && rect) {
          const dx = previous.left - rect.left + pad;
          const dy = previous.top - rect.top + pad;
          const sx = previous.width / (rect.width + 2 * pad);
          const sy = previous.height / (rect.height + 2 * pad);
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
    document.addEventListener("transitionend", schedule);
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
      document.removeEventListener("transitionend", schedule);
      viewport?.removeEventListener("resize", schedule);
      viewport?.removeEventListener("scroll", schedule);
      cancelAnimationFrame(frame);
    };
  }, [step, panel, ring]);
  return name;
}
