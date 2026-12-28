import { shiftDate } from "@/lib/time/sound-time";
import type { PairEntry } from "@/lib/trip/pairs";
import { loadPublishedDay } from "@/lib/trip/published";
import styles from "./published.module.css";

const calendar = new Intl.DateTimeFormat("en-US", {
  weekday: "short", month: "short", day: "numeric", year: "numeric", timeZone: "UTC",
});

export async function PublishedSchedule({ route, mixed }: { route: PairEntry; mixed?: boolean }) {
  const start = process.env.TIMETABLE_DATE;
  const end = process.env.TIMETABLE_END;
  if (!start || !end) return null;
  const dates = [start, shiftDate(start, 1), shiftDate(start, 2)].filter(d => d <= end);
  const passengerRoutes: string[] = JSON.parse(process.env.TIMETABLE_PASSENGER_ROUTES ?? "[]");
  const passengerOnly = passengerRoutes.includes(`${route.dep}-${route.arr}`);
  const days = await Promise.all(dates.map(date => loadPublishedDay(route, date, passengerOnly)));
  return (
    <details className={styles.schedule} data-timetable={start}>
      <summary>{mixed && "WSF · "}Published departure times</summary>
      <h2>{route.depName} to {route.arrName}</h2>
      <p>Pacific time by service date. These scheduled times can change.
        Check <a href="https://wsdot.com/ferries/schedule/">Washington State Ferries</a> for updates.</p>
      {days.map(({ date, departures }) => (
        <section key={date}>
          <h3><time dateTime={date}>{calendar.format(new Date(date))}</time></h3>
          {departures.length ? (
            <ul>
              {departures.map(({ iso, time, note, overnight }, index) => (
                <li key={index} className={note || overnight ? styles.wide : undefined}>
                  <time dateTime={iso}>{time}</time>
                  {note && <span> ({note})</span>}
                </li>
              ))}
            </ul>
          ) : <p>No departures listed for this service date.</p>}
        </section>
      ))}
    </details>
  );
}
