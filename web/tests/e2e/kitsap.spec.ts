import { beta } from "./session";
import { expect, test } from "@playwright/test";

const date = "2027-01-05";
const now = Date.parse(date + "T05:00:00-08:00");
const departure = now + 25 * 60000;
const run = { service: "20270105", trip: "a", depart: departure, arrive: departure + 30 * 60000 };
const schedule = {
  v: 1, checked: now, expires: date, fares: { 400: "2.00", 401: "2.00", 405: "13.00" },
  days: { [date]: { 400: [run], 401: [run], 405: [{ ...run, arrive: departure + 21 * 60000 }] } },
};

test.beforeEach(async ({ page }) => {
  await beta(page);
  await page.clock.setFixedTime(new Date(now));
  await page.addInitScript(() => localStorage.setItem("fs.tour-seen:v1", "1"));
  await page.route("**/data/**", r => r.fulfill({ status: 503 }));
  await page.route("**/v1/kitsap/schedule.json", r => r.fulfill({ json: schedule }));
  await page.route("**/v1/kitsap/alerts.json", r => r.fulfill({ json: {
    v: 1, asOf: now, items: [{ routes: ["401"], periods: [[now, null]],
      suspended: true, title: "Kingston dock closed", body: "Ramp repairs" }],
  } }));
});

test("walk-on departures stay separate from WSF even at the same minute", async ({ page }) => {
  await page.route("**/data/pairs/4-7/*.json", r => r.fulfill({ json: {
    v: 1, pair: { dep: 4, arr: 7 }, service_date: date, adjustments: [], crossing_min: 60,
    sailings: [{ depart_ms: departure, depart: new Date(departure).toISOString(),
      vessel_id: 5, vessel: "Chimacum", notes: [], loading_rule: 3 }],
  } }));
  await page.goto("/trip/bremerton-seattle/");
  await expect(page.getByTestId("answer-line")).toContainText("Chimacum");
  await page.getByRole("button", { name: "Walking on" }).click();
  await expect(page.getByTestId("board-row")).toContainText("Kitsap Fast Ferry");
  await expect(page.getByTestId("board-row")).toContainText("$2 full fare");
  await page.getByRole("button", { name: "Driving" }).click();
  await expect(page.getByTestId("board-row")).toHaveCount(0);
});

test("suspension blocks the ticket, with details still accessible", async ({ page }) => {
  await page.goto("/trip/kingston-seattle/");
  await expect(page.getByText("Service suspended.", { exact: true })).toBeVisible();
  await expect(page.getByText("Ramp repairs")).toBeVisible();
  await expect(page.getByText("Cancelled", { exact: true })).toBeVisible();
  await expect(page.getByTestId("answer-line")).toHaveCount(0);
});

test("Fast Ferry-only trip uses the published arrival and the Seattle dock", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 680 });
  await page.goto("/trip/seattle-southworth/");
  const ticket = page.getByTestId("answer-line");
  for (const text of ["Pier 50", "5:46", "$13 full fare"]) await expect(ticket).toContainText(text);
  await expect(page.getByRole("button", { name: "Driving" })).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});

test("missing alert coverage is visible and an expired timetable is never offered", async ({ page }) => {
  await page.route("**/v1/kitsap/alerts.json", r => r.fulfill({ status: 503 }));
  await page.route("**/v1/kitsap/schedule.json", r => r.fulfill({ json: {
    ...schedule, expires: "2027-01-04",
  } }));
  await page.goto("/trip/seattle-southworth/");
  await expect(page.getByText(/Fast Ferry alerts unavailable/)).toBeVisible();
  await expect(page.getByText(/Fast Ferry schedule unavailable/)).toBeVisible();
  await expect(page.getByTestId("answer-line")).toHaveCount(0);
});

test("a confirmed empty Fast Ferry timetable leaves WSF departures unobstructed", async ({ page }) => {
  await page.route("**/v1/kitsap/schedule.json", r => r.fulfill({ json: {
    ...schedule, days: { [date]: { 400: [], 405: [] } },
  } }));
  await page.route("**/data/pairs/4-7/*.json", r => r.fulfill({ json: {
    v: 1, pair: { dep: 4, arr: 7 }, service_date: date, adjustments: [], crossing_min: 60,
    sailings: [{ depart_ms: departure, depart: new Date(departure).toISOString(),
      vessel_id: 5, vessel: "Chimacum", notes: [], loading_rule: 3 }],
  } }));
  await page.goto("/trip/bremerton-seattle/?mode=walk");
  await expect(page.getByTestId("answer-line")).toContainText("WSF · Chimacum");
  await expect(page.getByText(/Checking Fast Ferry/)).toHaveCount(0);
  await expect(page.getByText(/No Fast Ferry sailings|Fast Ferry schedule unavailable/)).toHaveCount(0);
  await page.goto("/trip/seattle-southworth/");
  await expect(page.getByText("No sailings scheduled this day.")).toBeVisible();
});

test("an advisory expiry is not a confirmed restart", async ({ page }) => {
  const tomorrow = "2027-01-06";
  const later = { ...run, depart: departure + 86400000, arrive: run.arrive + 86400000 };
  await page.route("**/v1/kitsap/schedule.json", r => r.fulfill({ json: {
    ...schedule, expires: tomorrow, days: { ...schedule.days, [tomorrow]: { 401: [later] } },
  } }));
  await page.route("**/v1/kitsap/alerts.json", r => r.fulfill({ json: {
    v: 1, asOf: now, items: [{ routes: ["401"], periods: [[now, now + 60000]],
      suspended: true, title: "All Kingston sailings are canceled until the ramp is repaired", body: "" }],
  } }));
  await page.goto("/trip/kingston-seattle/?date=" + tomorrow);
  await expect(page.getByText(/has not confirmed a restart/)).toBeVisible();
  await expect(page.getByTestId("board-row")).toContainText("Unconfirmed");
  await expect(page.getByTestId("answer-line")).toHaveCount(0);
  await expect(page.getByText("Cancelled", { exact: true })).toHaveCount(0);
});

test("without alerts, show scheduled times without recommending a departure", async ({page}) => {
  await page.route("**/v1/kitsap/alerts.json", r => r.fulfill({status:503}));
  await page.goto("/trip/kingston-seattle/");
  await expect(page.getByTestId("board-row")).toContainText("Unconfirmed");
  await expect(page.getByTestId("answer-line")).toHaveCount(0);
});

test("a Fast Ferry inside the boarding cutoff stays visible without a next boat ticket", async ({page}) => {
  await page.route("**/v1/kitsap/schedule.json", r => r.fulfill({ json: {
    ...schedule, days: { [date]: {405: [{ ...run, depart: now + 60000 }]} },
  }}));
  await page.goto("/trip/seattle-southworth/");
  await expect(page.getByTestId("board-row")).toContainText("Boarding cutoff passed");
  await expect(page.getByTestId("answer-line")).toHaveCount(0);
});

test("a dated trip cancellation blocks only its departure and shows Southworth guidance", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 680 });
  await page.route("**/v1/kitsap/alerts.json", r => r.fulfill({ json: {
    v: 1, asOf: now, items: [], updates: { asOf: now, cancellations: [
      { route: "405", trip: "a", service: "20270105" },
    ] },
  } }));
  await page.goto("/trip/seattle-southworth/");
  await expect(page.getByText("Cancelled", { exact: true })).toBeVisible({ timeout: 4000 });
  await expect(page.getByTestId("answer-line")).toHaveCount(0);
  await expect(page.getByRole("link", { name: /alternate timetable/i })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});

test("a missing renewal keeps the last Southworth notice and withholds the ticket", async ({page}) => {
  await page.setViewportSize({ width: 320, height: 680 });
  await page.route("**/v1/kitsap/alerts.json", r => r.fulfill({json: {
    v: 1, asOf: now, items: [], updates: { asOf: now, cancellations: [] },
    suspensions: { "405": {
      title: "All Southworth sailings are canceled", body: "Terminal closed for inspection.",
      alertExpiresAt: now - 60000, estimatedRestoration: null, lastReported: now - 120000,
    } },
  }}));
  await page.goto("/trip/seattle-southworth/");
  await expect(page.getByText(/Service resumption unconfirmed/)).toBeVisible();
  await expect(page.getByText(/Terminal closed for inspection/)).toBeVisible();
  await expect(page.getByTestId("board-row")).toContainText("Unconfirmed");
  await expect(page.getByTestId("answer-line")).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});
