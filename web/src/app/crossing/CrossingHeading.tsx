import { soundTimeShort } from "@/lib/time/sound-time";
import type { CrossingRoute } from "./routes";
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
  const reverse = simulated ? route.westbound : confirmed && current.reverse;
  const from = reverse ? route.other : route.name;
  const to = reverse ? route.name : route.other;
  const departure = simulatedDeparture ?? Date.parse(current?.left ?? current?.sched ?? "");
  const arrival = simulated ? departure + route.seconds * 1000 : Date.parse(current?.eta ?? "");
  const status = paused ? "Tracking paused" : badge ?? (
    current?.awaitingDestination ? "Awaiting destination" : null
  );
  const verb = simulated ? "Simulated" : current?.left ? "Left" : "Scheduled";
  const hasEta = Number.isFinite(arrival) && (!Number.isFinite(departure) || arrival > departure);
  return (
    <>
      <h1>
        <span>{from}</span>{simulated || confirmed ? " → " : " ↔ "}<span>{to}</span>
      </h1>
      <p>
        {status ?? (
          <>
            <span>{Number.isFinite(departure) && `${verb} ${soundTimeShort(departure)}`}</span>
            <span>{hasEta ? `ETA ${soundTimeShort(arrival)}` : current?.docked ? "Docked" : null}</span>
          </>
        )}
      </p>
      {label === "Demo" && <small>Demo</small>}
    </>
  );
}
