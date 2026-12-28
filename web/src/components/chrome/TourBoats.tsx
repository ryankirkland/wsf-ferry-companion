import type { FleetUpdate } from "@/lib/data/fleet-poller";
import { routeForPair } from "@/lib/map/routes";
import { PAIRS } from "@/lib/trip/pairs";
import styles from "./tour.module.css";

// The same snapshot as the map. Route groups can include more than one terminal pair.
export function TourBoats({ slug, fleet, select }: {
  slug: string;
  fleet: FleetUpdate;
  select: (id: number) => void;
}) {
  const route = routeForPair(PAIRS[slug]!);
  if (!route || !fleet.snapshot || fleet.feedState !== "live") return null;
  const boats = fleet.snapshot.vessels.filter((v) => v.insvc && v.routes.includes(route.abbrev));
  return (
    <div className={styles.boats} role="group" aria-label={route.label}>
      {boats.length === 0 && <span>No boats reporting on {route.label}.</span>}
      {boats.map((boat) => (
        <button data-guide="map" key={boat.id} onClick={() => select(boat.id)}>
          {boat.name}<span>{boat.state === "underway" ? "Underway" : boat.state === "docked" ? "At dock" : "Check status"}</span>
        </button>
      ))}
    </div>
  );
}
