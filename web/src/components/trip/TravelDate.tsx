import { useRef } from "react";
import Link from "next/link";
import { NavIcon } from "../nav/NavIcon";
import { SOUND_TZ } from "@/config";
import { DateStrip } from "./DateStrip";
import board from "./board.module.css";

export function TravelDate({ today, selected, onSelect, reverse, reverseLabel }: {
  today: string;
  selected: string;
  onSelect: (date: string) => void;
  reverse?: string;
  reverseLabel: string;
}) {
  const picker = useRef<HTMLDetailsElement>(null);
  const label = new Date(selected + "T12:00:00Z").toLocaleDateString("en-US", {
    timeZone: SOUND_TZ, weekday: today === selected ? undefined : "short", month: "short", day: "numeric",
  });
  return (
    <div className={board.date}>
      <details ref={picker}>
        <summary data-testid="travel-date">
          <NavIcon name="schedule" />
          {today === selected && "Today, "}{label} · PT
        </summary>
        <DateStrip today={today} selected={selected} onSelect={(day) => {
          if (picker.current) {
            picker.current.open = false;
            picker.current.querySelector("summary")?.focus({ preventScroll: true });
          }
          onSelect(day);
        }} />
      </details>
      {reverse && <Link aria-label={reverseLabel} href={reverse}>⇄ Swap</Link>}
    </div>
  );
}
