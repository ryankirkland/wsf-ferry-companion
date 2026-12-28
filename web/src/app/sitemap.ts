import type { MetadataRoute } from "next";
import { passengerRoutes } from "./crossing/passengerRoutes";
import { regionalLegs } from "@/lib/data/scenic";
import { ROUTES as PAIRS } from "@/lib/trip/routes";
import { origin } from "@/lib/site-metadata";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  return ["/", "/trip/", "/alerts/", "/stats/", "/crossing/", "/crossing/bainbridge/", ...passengerRoutes.map(l=>l.path), ...regionalLegs.map(l=>l.path), ...Object.keys(PAIRS).map((slug) => `/trip/${slug}/`)]
    .map((path) => ({
      url: origin + path,
      // Only directional pages roll their dated timetable every Pacific day.
      lastModified: path.startsWith("/trip/") && path !== "/trip/" && !PAIRS[path.split("/")[2]!]?.fastOnly
        ? process.env.TIMETABLE_DATE : undefined,
    }));
}
