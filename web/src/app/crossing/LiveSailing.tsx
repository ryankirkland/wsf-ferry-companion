import type { CrossingRoute } from "./routes";
import type { Model } from "@/lib/data/ferry-models";
import { useState, useEffect, useMemo } from "react";
import { DATA_MODE } from "@/config";
import { useFleet } from "@/hooks/use-fleet";
import { useNow } from "@/hooks/use-now";
import { sailings, type Sailing } from "./live";
import { course, type Point } from "./course";

export function LiveSailing({
  initial,
  points,
  route,
  follow,
  paused,
}: {
  initial?: Model;
  points: Point[];
  route: CrossingRoute;
  follow: (fix: Sailing | null) => void;
  paused: boolean;
}) {
  const update = useFleet();
  const now = useNow(1000);
  const track = useMemo(
    () => course(points, route.seconds, route.westbound),
    [points, route],
  );
  const boats = sailings(track, update, now, route.terminal);
  const [selected, select] = useState<{ id: number; name: string } | undefined>(
    initial,
  );
  const current = selected ? boats.find((b) => b.id === selected.id) : boats[0];
  if (!selected && current) select(current);
  useEffect(() => {
    follow(current ?? null);
  }, [current, follow]);
  const age = current
    ? Math.max(0, Math.round((now - current.reported) / 1000))
    : 0;
  const label =
    process.env.NODE_ENV === "development" && DATA_MODE === "fixture"
      ? "Demo"
      : "Live";
  return (
    <>
      <strong>
        {current
          ? current.reverse
            ? "Seattle → " + route.name
            : route.name + " → Seattle"
          : "Seattle ↔ " + route.name}
      </strong>
      <label>
        Follow ferry
        <select
          value={selected?.id ?? ""}
          disabled={paused || !boats.length}
          onChange={(e) =>
            select(boats.find((b) => b.id === Number(e.target.value)))
          }
        >
          {!current && (
            <option value={selected?.id ?? ""}>
              {selected?.name ?? "No current ferry"}
            </option>
          )}
          {boats.map((b) => (
            <option value={b.id} key={b.id}>
              {b.name}
            </option>
          ))}
        </select>
      </label>
      <span data-waiting={!current || age >= 30}>
        {paused
          ? "Paused"
          : !current
            ? "Waiting for a current report"
            : (age >= 30 ? "Last report" : label) +
              " · " +
              (current.docked ? "Docked · " : "") +
              age +
              "s ago"}{" "}
        {current && !current.docked ? " · Route estimate" : ""}
      </span>
    </>
  );
}
