"use client";

// Delegated link and first-party click tracking. A pageview fires on every path
// change; clicks are caught by a single delegated listener that walks up
// to the nearest [data-analytics-label] - instrumenting a new element is
// adding that attribute, not wiring another onClick handler here.

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { subscribeChoice } from "@/lib/analytics/choice";
import { googleEvent, googlePageview } from "@/lib/analytics/google";
import { trackClick, trackPageview } from "@/lib/analytics/beacon";

export function PageviewTracker() {
  const pathname = usePathname();

  useEffect(() => {
    trackPageview(pathname, pathname.startsWith("/ambient"));
  }, [pathname]);

  useEffect(() => {
    const sync = () => googlePageview(pathname);
    sync();
    return subscribeChoice(sync);
  }, [pathname]);

  useEffect(() => {
    const handler = (event: MouseEvent) => {
      const target = event.target;
      if (!(target instanceof Element)) return;
      const link = target.closest("a");
      if (link && /^https?:$/.test(link.protocol)) {
        if (link.origin !== location.origin) {
          googleEvent("click", { link_domain: link.hostname, outbound: "true" });
        } else {
          const section = link.pathname.split("/")[1] || "map";
          if (["map", "trip", "stats", "alerts", "ambient", "crossing", "account"].includes(section)) {
            googleEvent("select_content", { content_type: "navigation", content_id: section });
          }
        }
      }
      const el = target.closest("[data-analytics-label]");
      const label = el?.getAttribute("data-analytics-label");
      if (label) trackClick(label, window.location.pathname.startsWith("/ambient"));
    };
    document.addEventListener("click", handler);
    return () => document.removeEventListener("click", handler);
  }, []);

  useEffect(() => {
    const onScroll = () => {
      const root = document.documentElement;
      if (root.scrollHeight <= innerHeight || scrollY + innerHeight < root.scrollHeight * 0.9) return;
      googleEvent("scroll", { percent_scrolled: 90 });
      window.removeEventListener("scroll", onScroll);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [pathname]);

  return null;
}
