import { useRef } from "react";
import { NavIcon } from "../nav/NavIcon";
import { TRIP_HORIZON_DAYS } from "@/config";
import { shiftDate } from "@/lib/time/sound-time";
import styles from "./calendar.module.css";

const format = (day: string, options: Intl.DateTimeFormatOptions) =>
  new Date(day + "T12:00:00Z").toLocaleDateString("en-US", { ...options, timeZone: "UTC" });

export function TravelDate({ today, selected, onSelect, guided = false, vessel = false }: {
  today: string;
  selected: string;
  onSelect: (date: string) => void;
  vessel?: boolean;
  guided?: boolean;
}) {
  const picker = useRef<HTMLDialogElement>(null);
  const dates = Array.from({ length: TRIP_HORIZON_DAYS }, (_, i) => shiftDate(today, i));
  const suggested = guided ? dates.find(day => day !== selected && day !== today) : undefined;
  const months = [...new Set(dates.map(day => day.slice(0, 7)))];
  const label = format(selected, { weekday: today === selected ? undefined : "short", month: "short", day: "numeric" });
  return (
    <div className={styles.date}>
      <button type="button" aria-haspopup="dialog" data-guide={vessel ? undefined : "dates"} data-testid="travel-date"
        onClick={event => {
          event.currentTarget.focus({ preventScroll: true });
          const panel = picker.current!;
          panel.showModal();
          (panel.querySelector<HTMLButtonElement>("[data-prompt]") ?? panel.querySelector<HTMLButtonElement>('[aria-pressed="true"]'))?.focus();
        }}>
        <NavIcon name="schedule" />
        {today === selected && "Today, "}{label} · PT
      </button>
      <dialog ref={picker} aria-label="Travel date" className={styles.calendar}
        onKeyDown={event => event.stopPropagation()}
        onClick={event => { if (event.target === event.currentTarget) picker.current?.close(); }}>
        <div>
          <header>
            <strong>Choose a day</strong>
            <button type="button" aria-label="Close calendar" onClick={() => picker.current?.close()}>×</button>
          </header>
          <p>{suggested ? `Try ${format(suggested, { month: "short", day: "numeric" })} or choose another day. Times are Pacific.` : "14 days of sailings · Pacific time"}</p>
          {months.map(month => (
            <section key={month}>
              <h3>{format(month + "-01", { month: "long", year: "numeric" })}</h3>
              <div className={styles.week}>
                {["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"].map(d => <span aria-hidden key={d}>{d}</span>)}
                {dates.filter(d => d.startsWith(month)).map(day => (
                  <button type="button" key={day} style={{ gridColumn: new Date(day + "T12:00:00Z").getUTCDay() + 1 }}
                    data-prompt={day === suggested || undefined}
                    aria-current={day === today ? "date" : undefined} aria-pressed={selected === day}
                    aria-label={(day === today ? "Today, " : day === dates[1] ? "Tomorrow, " : "") + format(day, { dateStyle: "full" })}
                    onClick={() => { picker.current?.close(); onSelect(day); }}>
                    {Number(day.slice(-2))}
                  </button>
                ))}
              </div>
            </section>
          ))}
        </div>
      </dialog>
    </div>
  );
}
