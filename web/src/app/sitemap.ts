import type { MetadataRoute } from "next";

import { regionalLegs } from "@/lib/data/scenic";
import { PAIRS } from "@/lib/trip/pairs";
import { origin } from "@/lib/site-metadata";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  return ["/", "/mcp/", "/about/", "/feedback/", "/privacy/", "/terms/", "/trip/", "/alerts/", "/stats/", "/crossing/", "/crossing/bainbridge/", ...regionalLegs.map(l=>l.path), ...Object.keys(PAIRS).map((slug) => `/trip/${slug}/`)]
    .map((path) => ({
      url: origin + path,
      // Only directional pages roll their dated timetable every Pacific day.
      lastModified: path.startsWith("/trip/") && path !== "/trip/"
        ? process.env.TIMETABLE_DATE : undefined,
    }));
}
