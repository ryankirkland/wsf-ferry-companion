import { expect, test, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";
import path from "node:path";

// Sailing schedule E2E against the static export, all four /data documents
// route-intercepted. The pair-day template re-times around "now" so a
// single page load shows departed, boarding, tight, comfortable, and a
// struck tidal cancellation at once - every promise of F2 in one screen.

const SLUG = "seattle-bainbridge-island";
const DEP = 7;
const ARR = 3;
const MIN = 60_000;

const fixture = (name: string) =>
  readFileSync(path.resolve(process.cwd(), "public/dev-fixtures", name), "utf8");

const HHMM = new Intl.DateTimeFormat("en-GB", {
  timeZone: "America/Los_Angeles",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

const soundToday = (baseMs = Date.now()) =>
  new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Los_Angeles",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(baseMs));

const shiftYmd = (ymd: string, days: number) => {
  const d = new Date(`${ymd}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
};

function resolveTemplate(raw: string, baseMs: number): string {
  return raw
    .replace(/"%%MS(-?\d+)%%"/g, (_, n) => String(baseMs + Number(n) * MIN))
    .replace(/%%ISO(-?\d+)%%/g, (_, n) => new Date(baseMs + Number(n) * MIN).toISOString())
    .replace(/%%TODAY%%/g, soundToday(baseMs))
    .replace(/%%NOW%%/g, new Date(baseMs).toISOString());
}

interface Row {
  depart: string;
  depart_ms: number;
  vessel_id: number;
  vessel: string;
}

function buildDay(baseMs: number) {
  const day = JSON.parse(resolveTemplate(fixture("pair-day.template.json"), baseMs)) as {
    sailings: Row[];
    adjustments: unknown[];
  };
  // Strike the +55 min sailing as a matched tidal cancel.
  const struck = day.sailings.find((s) => s.depart_ms === baseMs + 55 * MIN)!;
  day.adjustments = [
    {
      type: "cancel",
      time_local: HHMM.format(new Date(struck.depart_ms)),
      terminal_id: DEP,
      tidal: true,
      matched: true,
    },
  ];
  return day;
}

function buildFleet(day: { sailings: Row[] }, baseMs: number) {
  const departed = day.sailings.find((s) => s.depart_ms === baseMs - 8 * MIN)!;
  const boarding = day.sailings.find((s) => s.depart_ms === baseMs + 6 * MIN)!;
  const vessel = (over: Record<string, unknown>) => ({
    id: 0,
    name: "",
    lat: 47.6,
    lon: -122.4,
    speed: 0,
    heading: 90,
    state: "docked",
    insvc: true,
    age_s: 8,
    dep: DEP,
    arr: ARR,
    left: null,
    eta: null,
    eta_basis: null,
    sched: null,
    routes: ["sea-bi"],
    pos: 1,
    ...over,
  });
  return {
    v: 1,
    generated_at: new Date(baseMs).toISOString(),
    vessels: [
      vessel({
        id: departed.vessel_id,
        name: departed.vessel,
        state: "underway",
        speed: 16,
        sched: departed.depart,
        left: new Date(departed.depart_ms + 2 * MIN).toISOString(),
        eta: new Date(departed.depart_ms + 30 * MIN).toISOString(),
        eta_basis: "history",
      }),
      vessel({ id: boarding.vessel_id, name: boarding.vessel, sched: boarding.depart }),
    ],
  };
}

async function interceptTripData(page: Page, baseMs: number) {
  const index = JSON.parse(fixture("pairs-index.json")) as {
    pairs: { dep: number; arr: number; route_id: number | null }[];
  };
  const routeId = index.pairs.find((p) => p.dep === DEP && p.arr === ARR)?.route_id ?? null;
  const day = buildDay(baseMs);
  const today = soundToday(baseMs);
  const json = (body: unknown) => ({
    body: JSON.stringify(body),
    contentType: "application/json",
    headers: { "access-control-allow-origin": "*" },
  });

  await page.route("**/data/pairs/index.json", (r) => r.fulfill(json(index)));
  await page.route(`**/data/pairs/${DEP}-${ARR}/*.json`, (r) => {
    const wanted = r.request().url().endsWith(`/${today}.json`);
    return wanted ? r.fulfill(json(day)) : r.fulfill({ status: 404, body: "" });
  });
  await page.route(`**/data/fares/${DEP}-${ARR}.json`, (r) =>
    r.fulfill({ body: fixture("fares-14-5.json"), contentType: "application/json" }),
  );
  await page.route("**/data/alerts.json", (r) =>
    r.fulfill(
      json({
        v: 1,
        generated_at: new Date(baseMs).toISOString(),
        watermark: "999:0",
        alerts: [
          {
            id: 999,
            title: "Seattle / Bainbridge - sample service notice",
            text: "Fixture alert body for E2E.",
            published: new Date(baseMs).toISOString(),
            route_ids: routeId === null ? [] : [routeId],
            all_routes: routeId === null,
          },
          {
            // WSF's most common shape: RouteAlertText is the title typed
            // again, drifting only in spacing. It must render once.
            id: 998,
            title: "Sea/BI - ADA Alert - Tillikum #2 elevator out of service",
            text: "Sea/BI- ADA Alert - Tillikum #2 elevator out of service.",
            published: new Date(baseMs - 90 * MIN).toISOString(),
            route_ids: routeId === null ? [] : [routeId],
            all_routes: routeId === null,
          },
        ],
      }),
    ),
  );
  await page.route("**/data/fleet.json", (r) => r.fulfill(json(buildFleet(day, baseMs))));
  await page.route("**/data/vessels.json", (r) => r.fulfill(json({ v: 1, vessels: [] })));
  return { day };
}

test("trip page answers run-or-relax with live signals", async ({ page }) => {
  // Keep the synthetic cancellation inside this service day, away from the 03:00 cutoff.
  const baseMs = Date.parse("2026-12-10T20:00:00Z");
  await page.clock.setFixedTime(baseMs);
  await interceptTripData(page, baseMs);
  await page.goto(`/trip/${SLUG}/`);

  // The answer line: next boat is the dock-confirmed +6 min sailing.
  const answer = page.getByTestId("answer-line");
  await expect(answer).toBeVisible({ timeout: 15_000 });
  await expect(answer).toContainText(/at the dock - leaves in \d+ min/i);

  // Alert banner is route-matched, expandable, and stamped: the fixture
  // alert is published "now", so the stamp is a Sound-time clock reading.
  const banner = page.getByTestId("alert-banner");
  await expect(banner).toContainText("sample service notice");
  await expect(banner.locator("summary time")).toHaveText(/\d{1,2}:\d{2} (AM|PM)/);
  await banner.locator("summary").click();
  await expect(banner).toContainText("Fixture alert body for E2E.");

  // A bulletin whose text merely repeats its title prints the sentence
  // once - no grey echo under the heading (owner's call, 2026-08-30).
  const echoed = "Sea/BI - ADA Alert - Tillikum #2 elevator out of service";
  await expect(banner.getByText(echoed, { exact: false })).toHaveCount(1);
  await expect(banner.locator("p")).toHaveCount(1);

  // Earlier sailings are collapsed behind an explicit toggle.
  await page.getByRole("button", { name: /Show 3 earlier sailings/ }).click();

  const rows = page.getByTestId("departures").locator("li");
  await expect(rows).toHaveCount(8);

  // Every signal band on one screen.
  await expect(page.locator('[data-state="departed"]')).toHaveCount(1);
  await expect(page.locator('[data-state="departed"]')).toContainText(/Sailed at .*\+2 min/);
  await expect(page.locator('[data-state="gone"]')).toHaveCount(2);
  await expect(page.locator('[data-state="boarding"]')).toHaveCount(1);
  await expect(page.locator('[data-state="tight"]')).toHaveCount(1);
  await expect(page.locator('[data-state="comfortable"]')).toHaveCount(2);

  // The struck tidal cancellation renders with its reason.
  const cancelled = page.locator('[data-state="cancelled"]');
  await expect(cancelled).toHaveCount(1);
  await expect(cancelled).toContainText("tidal cancellation");
  await expect(cancelled).toContainText("Cancelled");

  // Fares: the LineItemLookup regression pair renders $7.10, honestly labeled.
  await page.getByRole("button", { name: /^Fares/ }).click();
  const panel = page.getByRole("dialog", { name: "Fares" });
  await expect(panel).toBeVisible();
  await expect(panel.getByRole("row").filter({ hasText: "Adult (age" })).toContainText("$7.10");
  await expect(page.getByText("Senior (age 65 & over) / Disability")).toBeVisible();
  await expect(page.getByText(/Fares for travel \d{4}-\d{2}-\d{2}, retrieved/)).toBeVisible();

  await panel.getByRole("button", { name: "Done" }).click();
  // Calendar: exactly the published 14-day horizon.
  await page.getByTestId("travel-date").click();
  const days = page.getByRole("dialog", { name: "Travel date" }).locator("[aria-pressed]");
  await expect(days).toHaveCount(14);
  await expect(days.first()).toHaveAccessibleName(/^Today,/);
});

test("empty days and out-of-range dates degrade honestly", async ({ page }) => {
  const baseMs = Date.now();
  await interceptTripData(page, baseMs);

  // A missing file cannot confirm a day with no service.
  await page.goto(`/trip/${SLUG}/?date=${shiftYmd(soundToday(), 5)}`);
  await expect(page.getByTestId("schedule-warning")).toBeVisible();

  // Out of range either way clamps to today with an honest note.
  await page.goto(`/trip/${SLUG}/?date=2099-01-01`);
  await expect(page.getByText(/Schedules are published 14 days out/)).toBeVisible();

  await page.goto(`/trip/${SLUG}/?date=1999-01-01`);
  await expect(page.getByText(/Past sailings aren't browsable/)).toBeVisible();
});

test("an exhausted day previews tomorrow's first sailings", async ({ page }) => {
  const baseMs = Date.now();
  await interceptTripData(page, baseMs);

  // Override (Playwright routes are LIFO): today has only past sailings,
  // tomorrow's file exists in full.
  const day = buildDay(baseMs);
  const pastOnly = { ...day, sailings: day.sailings.filter((s) => s.depart_ms < baseMs) };
  const today = soundToday();
  const tomorrow = shiftYmd(today, 1);
  await page.route(`**/data/pairs/${DEP}-${ARR}/*.json`, (r) => {
    const url = r.request().url();
    const body = url.endsWith(`/${today}.json`)
      ? pastOnly
      : url.endsWith(`/${shiftYmd(today, -1)}.json`)
        ? { ...day, service_date: shiftYmd(today, -1), sailings: [], adjustments: [] }
      : url.endsWith(`/${tomorrow}.json`)
        ? { ...buildDay(baseMs + 24 * 60 * MIN), service_date: tomorrow, adjustments: [] }
        : null;
    return body
      ? r.fulfill({ body: JSON.stringify(body), contentType: "application/json" })
      : r.fulfill({ status: 404, body: "" });
  });

  await page.goto(`/trip/${SLUG}/`);
  const empty = page.getByTestId("empty-day");
  await expect(empty).toContainText("No more sailings today");
  await expect(empty).toContainText("Tomorrow starts:");
  await empty.getByRole("button", { name: "See tomorrow's schedule" }).click();
  await expect(page).toHaveURL(new RegExp(`date=${tomorrow}`));
  await expect(page.getByTestId("departures").locator("li")).toHaveCount(8);
});

test("picker filters to real mates and remembers your run", async ({ page }) => {
  const baseMs = Date.now();
  await interceptTripData(page, baseMs);

  await page.goto(`/trip/${SLUG}/`);
  await expect(page.getByTestId("answer-line")).toBeVisible({ timeout: 15_000 });

  await page.goto("/trip/");
  await expect(page.getByRole("main").getByText(`Your run: Seattle → Bainbridge Island`)).toBeVisible();

  await expect(page.getByText("Browse by departure terminal")).toHaveCount(0);
  const from = page.getByRole("button", { name: /^From,/ });
  const to = page.getByRole("button", { name: /^To,/ });
  await expect(to).toBeDisabled();
  await from.click();
  const menu = page.getByRole("dialog");
  await menu.getByRole("button", { name: "Seattle", exact: true }).click();
  await to.click();
  await expect(menu.getByText("Edmonds")).toHaveCount(0);
  await menu.getByRole("button", { name: "Bainbridge Island" }).click();
  await from.click();
  await expect(menu.getByRole("button", { name: "Seattle", pressed: true })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(from).toBeFocused();
  await page.getByRole("button", { name: "Next sailings" }).click();
  await expect(page).toHaveURL(new RegExp(`/trip/${SLUG}/?`));
});

test("a cancel WSF already dropped from the schedule holds its slot in the list", async ({ page }) => {
  // Keep the synthetic cancellation inside this service day, away from the 03:00 cutoff.
  const baseMs = Date.parse("2026-12-10T20:00:00Z");
  await page.clock.setFixedTime(baseMs);
  await interceptTripData(page, baseMs);

  // Override (LIFO): a tidal cancel at a time with no row - WSF drops
  // advance-published cancels from /schedule/{date} itself - two minutes
  // out, i.e. AHEAD of the boarding +6 boat yet after the departed -8 one,
  // plus a route bulletin naming it in WSF's military form.
  const day = buildDay(baseMs);
  const slotMs = baseMs + 2 * MIN;
  const hhmm = HHMM.format(new Date(slotMs));
  // matched: true - Seattle/Bainbridge is a two-terminal route, so the
  // builder pins the cancel to this pair and the row speaks with certainty.
  day.adjustments = [
    { type: "cancel", time_local: hhmm, terminal_id: DEP, tidal: true, matched: true },
  ];
  const today = soundToday(baseMs);
  await page.route(`**/data/pairs/${DEP}-${ARR}/*.json`, (r) =>
    r.request().url().endsWith(`/${today}.json`)
      ? r.fulfill({ body: JSON.stringify(day), contentType: "application/json" })
      : r.fulfill({ status: 404, body: "" }),
  );
  const index = JSON.parse(fixture("pairs-index.json")) as {
    pairs: { dep: number; arr: number; route_id: number | null }[];
  };
  const routeId = index.pairs.find((p) => p.dep === DEP && p.arr === ARR)!.route_id!;
  await page.route("**/data/alerts.json", (r) =>
    r.fulfill({
      contentType: "application/json",
      body: JSON.stringify({
        v: 1,
        generated_at: new Date(baseMs).toISOString(),
        watermark: "7:0",
        alerts: [
          {
            id: 7,
            title: "Sea/BI - Tidal cancellation",
            text: `The ${hhmm.replace(":", "")} SEA>BI sailing is cancelled due to low tides.`,
            published: new Date(baseMs).toISOString(),
            route_ids: [routeId],
            all_routes: false,
          },
        ],
      }),
    }),
  );

  await page.goto(`/trip/${SLUG}/`);
  await expect(page.getByTestId("answer-line")).toBeVisible({ timeout: 15_000 });

  // No floating day note; the slot is a row in the list, in time order.
  // It is still in the future, so it shows even though it precedes the
  // next real boat - it must not hide behind "Show earlier sailings",
  // which counts sailings only.
  await expect(page.getByText(/departure from this terminal area is cancelled/)).toHaveCount(0);
  await expect(page.getByRole("button", { name: /Show 3 earlier sailings/ })).toBeVisible();
  const rows = page.getByTestId("departures").locator("li");
  const slot = page.getByTestId("cancelled-slot");
  await expect(slot).toHaveCount(1);
  await expect(slot).toContainText("Sailing removed by WSF");
  await expect(slot).toContainText("tidal cancellation");
  await expect(rows.nth(0)).toHaveAttribute("data-state", "removed");
  await expect(rows.nth(1)).toHaveAttribute("data-state", "boarding");
  await expect(rows.nth(2)).toHaveAttribute("data-state", "tight");

  // The link opens the route-alerts disclosure on the bulletin that names
  // the slot (a closed <details> would swallow the anchor jump).
  const banner = page.getByTestId("alert-banner");
  await expect(banner).not.toHaveAttribute("open", "");
  await slot.getByRole("link", { name: "See WSF alert" }).click();
  await expect(banner).toHaveAttribute("open", "");
  await expect(page).toHaveURL(/#alert-7$/);
  await expect(banner.locator("#alert-7")).toBeInViewport();
});

test("failed schedule can retry and only a verified empty day reports no trips", async ({ page }) => {
  await interceptTripData(page, Date.now());
  const day = { ...buildDay(Date.now()), sailings: [], adjustments: [] };
  const yesterday = shiftYmd(soundToday(), -1);
  await page.route(`**/data/pairs/7-3/${yesterday}.json`, r => r.fulfill({json: {...day, service_date:yesterday}}));
  let fail = true;
  await page.route(`**/data/pairs/7-3/${soundToday()}.json`, (route) =>
    fail ? route.fulfill({ status: 503 }) : route.fulfill({ json: day }),
  );
  await page.goto(`/trip/${SLUG}/`);
  await expect(page.getByTestId("schedule-warning")).toContainText("couldn’t load");
  await expect(page.getByTestId("empty-day")).toHaveCount(0);
  fail = false;
  await page.getByRole("button", { name: "Retry", exact: true }).click();
  await expect(page.getByTestId("empty-day")).toContainText("No sailings this day");
  await expect(page.getByTestId("schedule-warning")).toHaveCount(0);
});

test("tomorrow survives direction changes and reloads on a small phone", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await interceptTripData(page, Date.now());
  const tomorrow = shiftYmd(soundToday(), 1);
  await page.goto(`/trip/${SLUG}/`);
  await page.getByTestId("travel-date").click();
  await page.getByRole("button", { name: /^Tomorrow,/ }).click();
  const swap = page.getByRole("link", { name: /⇄ Bainbridge/ });
  // Measure both in the same frame as tomorrow's forecast loads above them.
  const [heading, link] = await swap.evaluate(el =>
    [document.querySelector("h1")!, el].map(node => node.getBoundingClientRect().toJSON())
  );
  expect(link!.x).toBeGreaterThanOrEqual(heading!.x + heading!.width);
  expect(Math.abs(link!.y + link!.height / 2 - heading!.y - heading!.height / 2)).toBeLessThan(2);
  await swap.click();
  await expect(page).toHaveURL(new RegExp(`bainbridge-island-seattle/?[?]date=${tomorrow}`));
  await page.reload();
  await page.getByTestId("travel-date").click();
  await expect(page.getByRole("button", { name: /^Tomorrow,/ })).toHaveAttribute("aria-pressed","true");
});

test("overnight requests flag missing coverage and retain the last verified tail", async ({ page }) => {
  const time = new Date("2026-12-10T09:00:00Z");
  await page.clock.setFixedTime(time);
  await interceptTripData(page, time.getTime());
  const day = { ...buildDay(time.getTime()), service_date: "2026-12-10", adjustments: [] };
  const prior = { ...day, service_date: "2026-12-09",
    sailings: [{...day.sailings[0], depart_ms: time.getTime()+2*MIN, vessel:"Overnight", after_midnight:true}] };
  let available = false;
  await page.route("**/data/pairs/7-3/2026-12-10.json", r => r.fulfill({json: day}));
  await page.route("**/data/pairs/7-3/2026-12-09.json", r =>
    available ? r.fulfill({json: prior}) : r.fulfill({status:503}));
  await page.goto(`/trip/${SLUG}/`);
  const warning = page.getByTestId("schedule-warning");
  await expect(warning).toContainText(/overnight/i);
  available = true;
  await warning.getByRole("button", {name:"Retry"}).click();
  await expect(warning).not.toBeVisible();
  await expect(page.getByTestId("departures")).toContainText("Overnight");
  available = false;
  await page.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
  await expect(warning).toContainText(/overnight/i);
  await expect(page.getByTestId("departures")).toContainText("Overnight");
});

test("a cancelled sailing ahead of the next operating boat stays visible", async ({page}) => {
  const time = new Date("2026-12-10T21:00:00Z");
  await page.clock.setFixedTime(time);
  await interceptTripData(page, time.getTime());
  const day = { ...buildDay(time.getTime()), service_date:"2026-12-10",
    adjustments:[{type:"cancel", time_local:"13:06", terminal_id:DEP, matched:true, tidal:true}] };
  await page.route("**/data/pairs/7-3/2026-12-10.json", r => r.fulfill({json:day}));
  await page.goto(`/trip/${SLUG}/`);
  await expect(page.getByTestId("departures").locator("li").first()).toHaveAttribute("data-state","cancelled");
});

test("malformed sailing notes lead to an unavailable schedule with retry", async ({page}) => {
  await interceptTripData(page,Date.now());
  const day = buildDay(Date.now());
  await page.route(`**/data/pairs/7-3/${soundToday()}.json`, r =>
    r.fulfill({json:{...day, sailings:day.sailings.map(row => ({...row,notes:null}))}}));
  await page.goto(`/trip/${SLUG}/`);
  await expect(page.getByTestId("schedule-warning").getByRole("button",{name:"Retry"})).toBeVisible();
});

test("phone tabs keep their position, trip and date, with direct fare access", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await interceptTripData(page, Date.now());
  await page.goto(`/trip/${SLUG}/`);
  const tabs = page.getByRole("navigation", { name: "Quick links" });
  const schedule = tabs.getByText("Schedule");
  const position = await schedule.boundingBox();
  expect(position?.y).toBeGreaterThan(480);
  const trigger = page.getByRole("button", { name: /^Fares/ });
  await trigger.evaluate((el) => el.scrollIntoView({ block: "center" }));
  const scroll = await page.evaluate(() => scrollY);
  await trigger.click();
  const fares = page.getByRole("dialog", { name: "Fares" });
  await expect(fares.getByRole("button", { name: "Done" })).toBeFocused();
  await expect(fares).toBeInViewport();
  await fares.getByRole("button", { name: "Round trip" }).click();
  await expect(fares.getByRole("row").filter({ hasText: "standard veh" }).first()).toContainText("$32.60");
  await fares.getByRole("button", { name: "Estimate my total" }).click();
  await fares.getByLabel(/Additional adults/).selectOption("1");
  await expect(fares.locator("output")).toContainText("$39.70");
  await fares.getByRole("button", { name: "One-way" }).click();
  await expect(fares.locator("output")).toContainText("$23.40");
  await fares.getByRole("button", { name: "Back to fares" }).click();
  const all = fares.getByRole("button", { name: /All fares/ });
  await all.focus();
  await page.keyboard.press("Enter");
  const common = fares.getByRole("button", { name: "Show common fares" });
  await expect(common).toBeFocused();
  await expect(common).toBeInViewport();
  await expect(fares.getByText(/Monthly Pass/)).toBeVisible();
  await page.keyboard.press("Enter");
  await expect(all).toBeFocused();
  await expect(all).toBeInViewport();
  await page.keyboard.press("Escape");
  await expect(fares).toBeHidden();
  await expect(trigger).toBeFocused();
  expect(await page.evaluate(() => scrollY)).toBe(scroll);
  const tomorrow = shiftYmd(soundToday(), 1);
  // Switch immediately, without waiting for a URL change. Slow static
  // route requests used to let the second tap interrupt the date change.
  await page.route("**/trip/**/*.txt*", async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 300));
    await route.continue();
  });
  await page.getByTestId("travel-date").click();
  await page.getByRole("button", { name: /^Tomorrow,/ }).click();
  await tabs.getByText("Alerts").click();
  await expect(page.getByRole("tab", { name: "All alerts" })).toHaveAttribute("aria-selected", "true");
  expect((await schedule.boundingBox())?.y).toEqual(position?.y);
  await schedule.click();
  await expect(page).toHaveURL(new RegExp(`/trip/${SLUG}/?\\?date=${tomorrow}`));
  await page.getByTestId("travel-date").click();
  await expect(page.getByRole("button", { name: /^Tomorrow,/ })).toHaveAttribute("aria-pressed", "true");
});
