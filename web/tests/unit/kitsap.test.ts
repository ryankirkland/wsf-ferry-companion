import { expect, it } from "vitest";
import { fastDay } from "@/lib/trip/kitsap";
import { ROUTES } from "@/lib/trip/routes";

it("ends the suspension at an exclusive cutoff while retaining earlier cancellations", () => {
  const date = "2027-01-05";
  const now = Date.parse(date + "T08:00:00-08:00");
  const trips = [now - 3600000, now].map(depart => ({ depart, trip: "a", arrive: depart + 1800000 }));
  const day = fastDay(ROUTES["kingston-seattle"]!, date, now, {
    v: 1, expires: date, checked: now, fares: {}, days: { [date]: { 401: trips } },
  }, { v: 1, asOf: now, items: [{
    title: "Service suspended", body: "", routes: ["401"], periods: [[0, now]], suspended: true,
  }] });
  expect(day.notices).toEqual([]);
  expect(day.items.map(i => i.cancelledReason)).toEqual(["Fast Ferry service suspended", null]);
});
