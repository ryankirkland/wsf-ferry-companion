import { CrossingHeading } from "./CrossingHeading";
import { createPortal } from "react-dom";
import { regionalLeg } from "@/lib/data/scenic";
import { STALE_S } from "@/config";
import { FEED_STALE_MS } from "@/lib/data/fleet-poller";
import { direction, type CrossingRoute } from "./routes";
import type { Model } from "./passengerRoutes";
import { passengerSailings } from "./passengerLive";
import { useFastFleet } from "@/hooks/use-fast-fleet";
import { useState, useEffect, useMemo } from "react";
import { DATA_MODE } from "@/config";
import { useFleet } from "@/hooks/use-fleet";
import { useNow } from "@/hooks/use-now";
import { sailings, type Sailing } from "./live";
import { course, type Point } from "./course";

export function LiveSailing({
  heading,
  initial,
  points,
  route,
  follow,
  paused,
}: {
  heading: HTMLDivElement | null;
  initial?: Model;
  points: Point[];
  route: CrossingRoute;
  follow: (fix: Sailing | null) => void;
  paused: boolean;
}) {
  const update = useFleet(!route.fast);
  const fast = useFastFleet(!!route.fast);
  const now = useNow(1000);
  const track = useMemo(
    () => (route.fast ? null : course(points, route.seconds, route.westbound)),
    [points, route],
  );
  const boats = track
    ? sailings(track, update, now, route)
    : passengerSailings(fast, now, route.terminal);
  const [selected, select] = useState<{ id: number; name: string } | undefined>(
    initial,
  );
  const current = selected ? boats.find((b) => b.id === selected.id) : boats[0];
  if (!selected && current) select(current);
  useEffect(() => {
    follow(current ?? null);
  }, [current, follow]);
  // A pinned ferry can continue onto another island leg. Only switch
  // scenery when a fresh report explicitly names the next terminal.
  useEffect(() => {
    if (
      current ||
      !selected ||
      paused ||
      !route.region ||
      update.feedState !== "live" ||
      !update.snapshot
    )
      return;
    const fix = update.snapshot.vessels.find(
      (v) => v.id === selected.id && v.name === selected.name,
    );
    if (!fix?.arr) return;
    const age = now - Date.parse(update.snapshot.generated_at);
    if (!(
      Math.abs(age) <= FEED_STALE_MS &&
      fix.age_s >= 0 &&
      age + fix.age_s * 1000 < STALE_S * 1000
    ))
      return;
    const next = regionalLeg(fix);
    if (
      next &&
      next.region === route.region.region &&
      next.path !== route.path
    ) {
      const query = new URLSearchParams(location.search);
      query.set("vessel", String(selected.id));
      query.set("live", "1");
      location.replace(next.path + "?" + query);
    }
  }, [current, selected, paused, route, update, now]);
  const age = current
    ? Math.max(0, Math.floor((now - current.reported) / 1000))
    : 0;
  const label =
    process.env.NODE_ENV === "development" && DATA_MODE === "fixture"
      ? "Demo"
      : "Live";
  const waiting = !current || age >= 30;
  const message = !current
    ? "Waiting for live GPS…"
    : age >= 30
      ? `Last updated ${age}s ago`
      : `${label} · ${current.docked ? "Docked · " : ""}${age}s ago`;
  const badge = current?.gpsOnly
    ? waiting
      ? "Inferred from GPS · " + message
      : "Inferred from GPS · Sailing unconfirmed"
    : waiting
      ? message
      : null;
  return (
    <>
      {heading && createPortal(
        <CrossingHeading route={route} current={current} paused={paused} badge={badge} label={label} />, heading,
      )}
      <strong>
        {current?.gpsOnly
          ? current.name + " · Route unconfirmed"
          : current
            ? current.awaitingDestination
              ? "At " + (current.reverse ? route.other : route.name)
              : direction(route, current.reverse)
            : route.other + " ↔ " + route.name}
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
      <span data-waiting={waiting}>
        {paused ? "Paused" : message}
        {!paused &&
          current &&
          !current.docked &&
          (current.gpsOnly ? " · Inferred from GPS" : route.fast ? " · Confirmed route · Route estimate" : " · Route estimate")}
      </span>
    </>
  );
}
