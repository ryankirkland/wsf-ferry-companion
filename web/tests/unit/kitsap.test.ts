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

it("keeps repair uncertainty until a fresh bulletin clears the indefinite closure", () => {
  const date = "2026-12-29";
  const cutoff = Date.parse(date + "T10:00:00-08:00");
  const trip = { trip: "a", depart: cutoff + 2700000, arrive: cutoff + 5040000 };
  const schedule = {v: 1 as const, checked: cutoff, expires: date, fares: {}, days: {[date]: {404: [trip]}}};
  const items = [{routes:["404"], title:"All Kingston sailings cancelled until further notice",
    body:"", suspended:true, periods:[[0,cutoff] as [number,number]]}];
  const check = (asOf: number, cleared = false) => fastDay(ROUTES["seattle-kingston"]!, date, cutoff + 60000,
    schedule, { v:1, asOf, items: cleared ? [] : items }).items[0]?.sailing.fast?.warning;
  expect(check(cutoff - 60000)).toBe("Unconfirmed");
  expect(check(cutoff + 60000)).toBe("Unconfirmed");
  expect(check(cutoff + 60000, true)).toBeUndefined();
});

it("scopes trip cancellations to the service date and leaves undated ones uncertain", () => {
  const date = "2027-01-05";
  const now = Date.parse(date + "T00:01:00-08:00");
  const runs = ["a", "b"].map((trip, i) => ({
    trip, service: "20270104", depart: now + 600000 + i * 3600000, arrive: now + 2400000 + i * 3600000,
  }));
  const check = (service: string, asOf = now) => fastDay(ROUTES["kingston-seattle"]!, date, now, {
    v: 1, expires: date, checked: now, fares: {}, days: { [date]: { 401: runs } },
  }, { v: 1, asOf: now, items: [], updates: { asOf, cancellations: [{ route: "401", trip: "a", service }] } });
  expect(check("20270104").items.map(i => i.signal.state)).toEqual(["cancelled", "comfortable"]);
  expect(check("20270105").items[0]?.cancelledReason).toBeNull();
  expect(check("").items[0]?.sailing.fast?.warning).toBe("Unconfirmed");
  expect(check("20270104", now - 600000).updatesMissing).toBe(true);
  expect(check("20270104", now - 600000).items[0]?.cancelledReason).toBeNull();
});

it("keeps dated trip evidence during an alert outage and withholds other tickets", () => {
  const date = "2027-01-05";
  const now = Date.parse(date + "T05:00:00-08:00");
  const runs = ["a", "b"].map((trip, i) => ({
    trip, service: "20270105", depart: now + 600000 + i * 3600000, arrive: now + 2400000 + i * 3600000,
  }));
  const day = fastDay(ROUTES["kingston-seattle"]!, date, now, {
    v: 1, expires: date, checked: now, fares: {}, days: { [date]: { 401: runs } },
  }, { v: 1, asOf: 0, items: [], updates: { asOf: now,
    cancellations: [{ route: "401", trip: "a", service: "20270105" }] } });
  expect(day.fresh).toBe(false);
  expect(day.items[0]?.signal.state).toBe("cancelled");
  expect(day.items[1]?.sailing.fast?.warning).toBe("Unconfirmed");
});
