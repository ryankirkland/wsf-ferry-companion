import { soundTimeShort } from "@/lib/time/sound-time";
import { direction, type CrossingRoute } from "./routes";
import type { Sailing } from "./live";

export function CrossingHeading({ route, simulatedDeparture, current, paused, badge, label }: {
  route: CrossingRoute;
  simulatedDeparture?: number;
  current?: Sailing;
  paused?: boolean;
  badge?: string | null;
  label?: string;
}) {
  const simulated = simulatedDeparture !== undefined;
  const confirmed = current && !current.gpsOnly && !current.awaitingDestination && !paused;
  const title = simulated ? direction(route, route.westbound)
    : confirmed ? direction(route, current.reverse) : route.name + " ↔ " + route.other;
  const departure = simulatedDeparture ?? Date.parse(current?.left ?? current?.sched ?? "");
  const arrival = simulated ? departure + route.seconds * 1000 : Date.parse(current?.eta ?? "");
  const times = [];
  if (Number.isFinite(departure)) {
    const verb = simulated ? "Departs" : current?.left ? "Left" : "Scheduled";
    times.push(verb + " " + soundTimeShort(departure));
  }
  if (Number.isFinite(arrival) && (!Number.isFinite(departure) || arrival > departure))
    times.push("ETA " + soundTimeShort(arrival));

  const detail = simulated ? "Simulation"
    : paused ? "Live tracking paused"
    : badge ?? (current?.awaitingDestination ? "Awaiting destination"
      : current?.docked ? "Docked" : label);
  return (
    <>
      <h1>{title}</h1>
      <p>{[detail, ...(simulated || (confirmed && !badge) ? times : [])].join(" · ")}</p>
    </>
  );
}
