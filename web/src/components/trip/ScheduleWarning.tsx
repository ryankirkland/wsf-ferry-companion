import type { PairDayData } from "@/hooks/use-pair-day";
import { SOUND_TZ } from "@/config";
import styles from "./trip.module.css";

export function ScheduleWarning({ trip, mixed }: { trip: PairDayData; mixed?: boolean }) {
  if (!trip.failed && !trip.overnightFailed) return null;
  const stamp = Date.parse((trip.failed ? trip.day : trip.prevDay)?.generated_at ?? "");
  return (
    <div className={styles.rangeNote} role="status" data-testid="schedule-warning">
      <p>
        {mixed && "WSF · "}
        {trip.failed &&
          (trip.day
            ? "Schedule refresh failed. Showing saved departures."
            : "We couldn’t load this schedule.")}
        {trip.overnightFailed &&
          (trip.prevDay
            ? " Overnight refresh failed. Showing saved late-night departures."
            : " Overnight service could not be verified. Earlier trips may be missing.")}
        {Number.isFinite(stamp) &&
          " Updated " +
            new Date(stamp).toLocaleString("en-US", {
              timeZone: SOUND_TZ,
              dateStyle: "medium",
              timeStyle: "short",
            }) +
            " PT."}
        {!trip.day && trip.prevDay && " Only late-night trips from the previous day may appear."}
      </p>
      <button className={styles.swap} onClick={trip.reloadDay}>
        Retry
      </button>{" "}
      <a href="https://wsdot.com/ferries/schedule/">Check WSF schedules</a>
    </div>
  );
}
