// Only loaded at build time. Send the active course to the client.
import charts from "./charts.json";
import type { RegionalLeg } from "@/lib/data/scenic";
import type { Point } from "./course";
export function readChart(leg: RegionalLeg) {
  const { lon, lat, mx, routes } = charts[leg.region];
  const track = routes.find(
    (r) =>
      (r.start === leg.dep && r.end === leg.arr) ||
      (r.start === leg.arr && r.end === leg.dep),
  );
  if (!track) throw Error("Missing course for " + leg.slug);
  const reverse = track.start !== leg.dep;
  const region = {
    ...leg,
    lon,
    lat,
    mx,
    from: reverse ? track.to : track.from,
    to: reverse ? track.from : track.to,
  };
  return {
    region,
    points: (reverse ? [...track.points].reverse() : track.points) as Point[],
  };
}
