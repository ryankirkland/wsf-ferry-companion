import { origin } from "@/lib/site-metadata";
import { shiftDate, soundDate, soundTimeShort } from "@/lib/time/sound-time";
import { buildDayView, loadingNote } from "./day";
import type { PairEntry } from "./pairs";
import { isPairDay } from "./types";

type Direction = Pick<PairEntry, "dep" | "arr">;

export function publishedDay(doc: unknown, route: Direction, date: string, passengerOnly = false) {
  if (!isPairDay(doc) || doc.service_date !== date ||
      doc.pair?.dep !== route.dep || doc.pair?.arr !== route.arr) {
    throw new Error(`Invalid schedule for ${route.dep}-${route.arr} on ${date}`);
  }
  const { sailings, cancelledMs, rowNotes } = buildDayView(doc);
  const tomorrow = shiftDate(date, 1);
  const departures = sailings.filter(s => !cancelledMs.has(s.depart_ms)).map(s => {
    const day = soundDate(new Date(s.depart_ms));
    if (Date.parse(s.depart) !== s.depart_ms || (day !== date && day !== tomorrow)) {
      throw new Error(`Invalid departure on ${date}`);
    }
    return {
      iso: s.depart,
      overnight: day === tomorrow,
      time: soundTimeShort(s.depart_ms) + (day === tomorrow ? " next day" : ""),
      note: [
        loadingNote(s, passengerOnly), s.added && "Added sailing",
        rowNotes.get(s.depart_ms), ...s.notes,
      ].filter(Boolean).join(" · "),
    };
  });
  return { date, departures };
}

// Only production exports opt into network access. Use the same published
// pair documents as the live board, without API keys or a second WSF poller.
export async function loadPublishedDay(route: Direction, date: string, passengerOnly = false) {
  const url = `${origin}/data/pairs/${route.dep}-${route.arr}/${date}.json`;
  for (let attempt = 1; ; attempt++) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(10000) });
      if (!res.ok) throw new Error(`${url} returned ${res.status}`);
      return publishedDay(await res.json(), route, date, passengerOnly);
    } catch (error) {
      if (attempt >= 3) throw error;
      await new Promise(resolve => setTimeout(resolve, attempt * 500));
    }
  }
}
