import { expect, test, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";
import path from "node:path";

// Inline route schedule on the vessel card (docs/features/realtime-map.md):
// tapping "Next sailings" expands the current pair's day schedule in place
// (no navigation), with a persistent collapse chevron and an in-card day
// picker bounded to the same today..+13 horizon as the sailing schedule.

const DEP = 7;
const ARR = 4; // seattle-bremerton, matches the "Chimacum" fixture vessel below
const MIN = 60_000;

const fixture = (name: string) =>
  readFileSync(path.resolve(process.cwd(), "public/dev-fixtures", name), "utf8");

const soundToday = () =>
  new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Los_Angeles",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());

const shiftYmd = (ymd: string, days: number) => {
  const d = new Date(`${ymd}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
};

function resolveTemplate(raw: string, baseMs: number): string {
  return raw
    .replace(/"%%MS(-?\d+)%%"/g, (_, n) => String(baseMs + Number(n) * MIN))
    .replace(/%%ISO(-?\d+)%%/g, (_, n) => new Date(baseMs + Number(n) * MIN).toISOString())
    .replace(/%%TODAY%%/g, soundToday())
    .replace(/%%NOW%%/g, new Date(baseMs).toISOString());
}

function buildDay(baseMs: number) {
  const day = JSON.parse(resolveTemplate(fixture("pair-day.template.json"), baseMs));
  day.pair = { dep: DEP, arr: ARR };
  day.adjustments = [];
  return day;
}

async function interceptData(page: Page, day: unknown, lateBySeconds?: number) {
  const json = (body: unknown) => ({
    body: JSON.stringify(body),
    contentType: "application/json",
    headers: { "access-control-allow-origin": "*" },
  });
  const fleet = JSON.parse(fixture("fleet-frame-0.json"));
  fleet.generated_at = new Date().toISOString();
  if (lateBySeconds !== undefined) {
    const target = (fleet.vessels as Array<Record<string, unknown>>).find((v) => v.id === 74);
    if (!target || typeof target.sched !== "string") throw new Error("missing Chimacum schedule");
    target.left = new Date(Date.parse(target.sched) + lateBySeconds * 1000).toISOString();
  }
  await page.route("**/data/fleet.json", (r) => r.fulfill(json(fleet)));
  await page.route("**/data/vessels.json", (r) =>
    r.fulfill({ body: fixture("vessels.json"), contentType: "application/json" }),
  );
  await page.route("**/data/terminals.json", (r) =>
    r.fulfill({ body: fixture("terminals.json"), contentType: "application/json" }),
  );
  const today = soundToday();
  await page.route(`**/data/pairs/${DEP}-${ARR}/*.json`, (r) => {
    const wanted = r.request().url().endsWith(`/${today}.json`);
    return wanted ? r.fulfill(json(day)) : r.fulfill({ status: 404, body: "" });
  });
}

test("Next sailings expands the current route's schedule inline and collapses back", async ({
  page,
}) => {
  const baseMs = Date.now();
  const day = buildDay(baseMs);
  await interceptData(page, day);

  // Chimacum (id 74) is underway on dep 7 / arr 4 in the fixture fleet.
  await page.goto("/?vessel=74");
  const card = page.getByTestId("vessel-card");
  await expect(card).toBeVisible({ timeout: 20_000 });
  await expect(card).toContainText("Chimacum");
  await expect(card.getByRole("link", { name: "Follow in 3D" })).toHaveAttribute("href", "/crossing/?vessel=74&v=3&live=1");

  const origin = card.getByTestId("route-origin");
  const destination = card.getByTestId("route-destination");
  await expect(origin).toContainText("Left at");
  await expect(origin).toContainText("Seattle");
  await expect(origin).toContainText("1 min late");
  await expect(destination).toContainText("Est. arrival");
  await expect(destination).toContainText("Bremerton");
  await expect(card).not.toContainText("Underway");
  await expect(card.getByTestId("schedule-comparison")).toHaveCount(0);

  const [cardBox, leftTime, lateness, originTerminal, eta, destinationTerminal] =
    await Promise.all([
      card.boundingBox(),
      origin.locator("span").nth(0).boundingBox(),
      origin.getByText("1 min late", { exact: true }).boundingBox(),
      origin.locator("span").last().boundingBox(),
      destination.locator("span").nth(0).boundingBox(),
      destination.locator("span").nth(1).boundingBox(),
    ]);
  expect(cardBox).not.toBeNull();
  expect(cardBox!.width).toBe(400);
  expect(leftTime).not.toBeNull();
  expect(lateness).not.toBeNull();
  expect(originTerminal).not.toBeNull();
  expect(eta).not.toBeNull();
  expect(destinationTerminal).not.toBeNull();
  expect(leftTime!.y).toBeLessThan(originTerminal!.y);
  expect(Math.abs(leftTime!.y - lateness!.y)).toBeLessThanOrEqual(2);
  expect(eta!.y).toBeLessThan(destinationTerminal!.y);

  const toggle = card.getByRole("button", { name: /Next sailings/ });
  await expect(toggle).toBeVisible();
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  const toggleLayout = await toggle.evaluate((element) => ({
    clientWidth: element.clientWidth,
    scrollWidth: element.scrollWidth,
    whiteSpace: getComputedStyle(element).whiteSpace,
  }));
  expect(toggleLayout.whiteSpace).toBe("nowrap");
  expect(toggleLayout.scrollWidth).toBeLessThanOrEqual(toggleLayout.clientWidth);

  await toggle.click();
  const schedule = page.getByTestId("vessel-schedule");
  await expect(schedule).toBeVisible();
  await expect(toggle).toHaveAttribute("aria-expanded", "true");

  // Same day data and row rendering as the sailing schedule: 8 sailings, with
  // everything before the next boat collapsed behind the earlier-sailings
  // toggle (DepartureList's existing behavior, reused as-is).
  const rows = schedule.getByTestId("departures").locator("li");
  await expect(rows).toHaveCount(5);
  await schedule.getByRole("button", { name: /Show \d+ earlier sailing/ }).click();
  await expect(rows).toHaveCount(8);

  // Today..+13 day picker, defaulting to today.
  await schedule.getByTestId("travel-date").click();
  const days = page.getByRole("dialog", { name: "Travel date" }).locator("[aria-pressed]");
  await expect(days).toHaveCount(14);
  await expect(days.first()).toHaveAttribute("aria-pressed", "true");
  await page.keyboard.press("Escape");
  await expect(schedule.getByTestId("travel-date")).toBeFocused();

  // No navigation happened - still the map, same vessel selected.
  await expect(page).toHaveURL(/\/\?vessel=74/);

  // The reveal is a measured pixel height (useCollapsibleHeight), so the
  // track carries a real px value while open, never "auto".
  const track = card.getByTestId("schedule-collapse");
  await expect(track).toHaveCSS("overflow", "hidden");
  await expect
    .poll(async () => parseFloat(await track.evaluate((e) => (e as HTMLElement).style.height)))
    .toBeGreaterThan(0);

  // The chevron/toggle stays reachable and collapses back to the base card.
  // Closing drops the track to 0 on the same commit the toggle flips, but
  // the list stays mounted until that transition has run - it must not
  // vanish a third of a second before the box around it catches up. The
  // click and the read happen inside ONE in-page evaluate, one microtask
  // apart (React flushes a discrete event's updates by then), so the
  // 320 ms mounted window is never raced by protocol round trips on a
  // slow runner.
  const justClosed = await toggle.evaluate(async (button) => {
    (button as HTMLButtonElement).click();
    await Promise.resolve();
    const collapse = document.querySelector("[data-testid='schedule-collapse']") as HTMLElement;
    return {
      expanded: button.getAttribute("aria-expanded"),
      height: collapse.style.height,
      listMounted: collapse.querySelector("[data-testid='vessel-schedule']") !== null,
    };
  });
  expect(justClosed).toEqual({ expanded: "false", height: "0px", listMounted: true });
  // ...and once the transition has run, the list is unmounted (Playwright's
  // hidden check ignores ancestor clipping, so this is the unmount).
  await expect(schedule).toBeHidden();
});

test("matching displayed minutes do not claim a one-minute delay", async ({ page }) => {
  const baseMs = Date.now();
  await interceptData(page, buildDay(baseMs), 45);

  await page.goto("/?vessel=74");
  const card = page.getByTestId("vessel-card");
  await expect(card).toBeVisible({ timeout: 20_000 });
  await expect(card.getByTestId("route-origin")).toContainText("Left at 12:50 AM");
  await expect(card.getByTestId("route-origin")).not.toContainText("late");
});

test("switching days inside the expanded schedule shows that day's sailings", async ({ page }) => {
  const baseMs = Date.now();
  const day = buildDay(baseMs);
  await interceptData(page, day);

  await page.goto("/?vessel=74");
  await page.getByTestId("vessel-card").getByRole("button", { name: /Next sailings/ }).click();
  const schedule = page.getByTestId("vessel-schedule");
  await expect(schedule.getByTestId("departures").locator("li")).toHaveCount(5);

  // Tomorrow's file 404s in this fixture - an unavailable schedule, not a crash.
  const tomorrow = shiftYmd(soundToday(), 1);
  await schedule.getByTestId("travel-date").click();
  await page.getByRole("button", { name: /^Tomorrow,/ }).click();
  await expect(page.getByText(tomorrow)).toHaveCount(0); // no stray raw date leaks into copy
  await expect(schedule.getByTestId("schedule-warning")).toBeVisible();
});

test("a boat with no current route/pair shows no Next sailings control", async ({ page }) => {
  await interceptData(page, buildDay(Date.now()));

  // Tokitae (id 68) is "yard" state at synthetic terminal 122 - no PAIRS match.
  await page.goto("/?vessel=68");
  const card = page.getByTestId("vessel-card");
  await expect(card).toBeVisible({ timeout: 20_000 });
  await expect(card).toContainText("Tokitae");
  await expect(card.getByRole("button", { name: /Next sailings/ })).toHaveCount(0);
});

// Found while building this feature: a vessel with no class drawing renders
// a shorter card, which puts the "Next sailings" toggle in the same
// bottom-left footprint as the boat FAB. The FAB used to win the z-index
// fight and drew its circle over the toggle's label. The card must always
// win that fight - it's the open surface, the FAB is chrome underneath it.
test("the boat FAB never covers the vessel card's Next sailings control", async ({ page }) => {
  await interceptData(page, buildDay(Date.now()));
  // Force a missing profile: the drawing 404s and removes
  // itself, producing the shortest (worst-case) card height.
  await page.route("**/fleet-art/*.svg", (r) => r.fulfill({ status: 404, body: "" }));

  await page.goto("/?vessel=74");
  const toggle = page.getByTestId("vessel-card").getByRole("button", { name: /Next sailings/ });
  await expect(toggle).toBeVisible({ timeout: 20_000 });

  const fab = page.getByTestId("boat-fab");
  const clash = await page.evaluate(() => {
    const t = [...document.querySelectorAll("button")].find((b) =>
      b.textContent?.includes("Next sailings"),
    );
    const f = document.querySelector('[data-testid="boat-fab"]');
    if (!t || !f) return "missing";
    const tr = t.getBoundingClientRect();
    const fr = f.getBoundingClientRect();
    const overlaps = !(tr.right < fr.left || tr.left > fr.right || tr.bottom < fr.top || tr.top > fr.bottom);
    if (!overlaps) return false;
    // They occupy the same screen region - the card must be the one drawn
    // on top (higher effective stacking), never the FAB.
    return Number(getComputedStyle(t.closest('[data-testid="vessel-card"]')!).zIndex) <=
      Number(getComputedStyle(f).zIndex);
  });
  expect(clash).toBe(false);
  await expect(fab).toBeVisible(); // still present underneath, not removed
});

test("a cancelled-only vessel day shows the cancellation", async ({page}) => {
  const day = buildDay(Date.now());
  day.sailings = [];
  day.adjustments = [{ type:"cancel", time_local:"13:45", terminal_id:DEP, matched:true, tidal:true }];
  await interceptData(page,day);
  await page.goto("/?vessel=74");
  await page.getByTestId("vessel-card").getByRole("button", {name:/Next sailings/}).click();
  await expect(page.getByTestId("vessel-schedule").getByTestId("departures")).toContainText(/cancel/i);
  await expect(page.getByTestId("schedule-empty")).toHaveCount(0);
});

test("a short phone can scroll expanded sailings and still close the vessel", async ({ page }) => {
  await page.setViewportSize({ width: 844, height: 390 });
  const dock = page.getByTestId("boat-fab");
  await interceptData(page, buildDay(Date.now()));
  await page.goto("/?vessel=74");
  const card = page.getByTestId("vessel-card");
  await card.getByRole("button", { name: /Next sailings/ }).click();
  await expect(card.getByTestId("travel-date")).toBeVisible();
  const close = card.getByRole("button", { name: "Close vessel details" });
  await expect(close).toBeInViewport({ ratio: 1 });
  await expect.poll(() => card.evaluate((el) => {
    el.scrollTop = el.scrollHeight;
    return el.scrollTop;
  })).toBeGreaterThan(0);
  await expect(close).toBeInViewport({ ratio: 1 });
  await expect(dock).toBeHidden();
  await expect.poll(() => card.evaluate(el => Math.round(el.getBoundingClientRect().bottom))).toBe(390);
  await close.click();
  await expect(dock).toBeVisible();
  await expect(card).toHaveCount(0);
});

test("Bainbridge map card pins the vessel on the island crossing", async ({ page }) => {
  await interceptData(page, buildDay(Date.now()));
  await page.goto("/?vessel=32");
  await expect(page.getByTestId("vessel-card").getByRole("link", { name: "Follow in 3D" })).toHaveAttribute(
    "href", "/crossing/bainbridge/?vessel=32&v=3&live=1",
    { timeout: 20_000 },
  );
});

test("regional map card opens the named ferry and the correct leg", async ({ page }) => {
  await interceptData(page, buildDay(Date.now()));
  await page.goto("/?vessel=19");
  await expect(page.getByTestId("vessel-card").getByRole("link", { name: "Follow in 3D" })).toHaveAttribute(
    "href", "/crossing/southworth-vashon-island/?vessel=19&v=3&live=1",
    { timeout: 20_000 },
  );
});
