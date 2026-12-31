import { expect, test, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";
import path from "node:path";

// Reliability + capacity against the static export, with the stats
// documents route-intercepted the same way trip.spec handles the schedule.
// These assert the HONESTY behaviour rather than the numbers: a degraded
// slot must say it degraded, a terminal that publishes nothing must say
// that too, and the sailing highlighted must be the rider's own.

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

const json = (body: unknown) => ({
  body: JSON.stringify(body),
  contentType: "application/json",
  headers: { "access-control-allow-origin": "*" },
});

const block = (n: number, pct: number | null, p50 = 3, p90 = 25) => ({
  n,
  ontime_pct: pct,
  p50,
  p90,
});

/** Slots keyed to the pair-day template's own offsets, so "your sailing"
 *  lines up with the next departure exactly as it does in production. */
function buildPairStats(baseMs: number) {
  const at = (offsetMin: number) => HHMM.format(new Date(baseMs + offsetMin * MIN));
  return {
    v: 1,
    generated_at: new Date(baseMs).toISOString(),
    data_through: "2026-07-30",
    window: { label: "last 90 days", from: "2026-05-02", to: "2026-07-30" },
    pair: {
      dep: DEP,
      arr: ARR,
      dep_name: "Seattle",
      arr_name: "Bainbridge Island",
      slug: SLUG,
    },
    ontime_definition_min: 10,
    min_slot_sample: 30,
    overall: { primary: block(1929, 73), all_time: block(192489, 88) },
    slots: [
      // The next boat (+6) has enough observations for its own row.
      { hhmm: at(6), basis: "slot", primary: block(63, 78), slot_window: block(63, 78), all_time: block(5497, 85) },
      // The one after (+18): too thin, degraded to its hour.
      { hhmm: at(18), basis: "hour", primary: block(310, 81), slot_window: block(4, 25), all_time: block(2426, 79) },
      { hhmm: at(55), basis: "slot", primary: block(62, 100, 1, 2), slot_window: block(62, 100), all_time: block(5796, 99) },
      { hhmm: at(130), basis: "slot", primary: block(90, 97), slot_window: block(90, 97), all_time: block(8387, 98) },
      { hhmm: at(210), basis: "hour", primary: block(86, 63), slot_window: block(25, 40), all_time: block(2187, 83) },
      { hhmm: at(-8), basis: "slot", primary: block(61, 92), slot_window: block(61, 92), all_time: block(5100, 94) },
      { hhmm: at(-40), basis: "slot", primary: block(58, 88), slot_window: block(58, 88), all_time: block(4900, 90) },
    ],
    seasons: [
      { season: "winter", n: 46850, ontime_pct: 93.8, p90: 7.2 },
      { season: "summer", n: 48698, ontime_pct: 79.2, p90: 18.1 },
    ],
    cancellations: {
      tracking_since: "2026-07-29",
      window: { from: "2026-07-29", to: "2026-07-29" },
      note: "Sailings pulled from the schedule in advance are not counted - treat this as a floor.",
      scheduled: 22,
      not_sailed: 2,
      days: 1,
      unreconciled_days: 0,
      rate_pct: 9.09,
    },
  };
}

/** Offsets match the pair-day template's own sailings (+6, +18, +130), because
 *  drive-up space now renders ON the departure card and the join is depart_ms:
 *  a fixture that drifts from the schedule would silently show nothing. */
function buildCapacity(baseMs: number) {
  const sailing = (offsetMin: number, drive_up: number, level: string) => ({
    depart_ms: baseMs + offsetMin * MIN,
    vessel: "Tacoma",
    cancelled: false,
    drive_up,
    level,
    max_space: 120,
    reservable: null,
  });
  return {
    v: 1,
    generated_at: new Date(baseMs).toISOString(),
    // Southworth (20) deliberately absent: the non-reporting branch.
    reporting_terminals: [3, 7],
    pairs: {
      [`${DEP}-${ARR}`]: [
        sailing(6, 90, "plenty"),
        sailing(18, 24, "filling"),
        // The +55 sailing is struck as a tidal cancellation by the schedule:
        // its card must not carry a space count as well.
        sailing(55, 40, "plenty"),
        sailing(130, 3, "full"),
      ],
    },
  };
}

const SUMMARY = {
  v: 1,
  generated_at: "2026-07-31T07:00:00Z",
  data_through: "2026-07-30",
  window: { label: "last 90 days", from: "2026-05-02", to: "2026-07-30" },
  ontime_definition_min: 10,
  coverage: {
    since: "2002-03-01",
    through: "2026-07-30",
    sailings: 3493725,
    vessels: 30,
    pairs_published: 38,
    note: "Every departure the fleet reported since 2002-03-01.",
    thin_days: [],
    thin_days_note: "Days below half the recent median.",
  },
  system: { primary: block(38177, 79, 2.8, 17.8), all_time: block(3493725, 90.1, 2, 9.9) },
  by_year: Array.from({ length: 25 }, (_, i) => ({
    year: 2002 + i,
    n: 140000,
    ontime_pct: 92 - i * 0.4,
    p90: 9,
  })),
  by_month: Array.from({ length: 12 }, (_, i) => ({
    month: i + 1,
    n: 280000,
    ontime_pct: 90 - i,
    p90: 8,
  })),
  superlatives: {
    most_punctual_vessel: { vessel_name: "Walla Walla", ontime_pct: 94.6, n: 705 },
    roughest_month: { month: 7, ontime_pct: 81.2, n: 312127 },
    most_punctual_pair: {
      dep: 17,
      arr: 11,
      name: "Port Townsend to Coupeville",
      slug: "port-townsend-coupeville",
      ontime_pct: 93.5,
      n: 1217,
    },
    toughest_pair: {
      dep: 15,
      arr: 1,
      name: "Orcas Island to Anacortes",
      slug: "orcas-island-anacortes",
      ontime_pct: 30.3,
      n: 175,
    },
  },
  vessels: [
    { vessel_name: "Walla Walla", primary: block(900, 96), all_time: block(50000, 88) },
    { vessel_name: "Tacoma", primary: block(800, 71), all_time: block(50000, 85) },
  ],
  cancellations: {
    tracking_since: "2026-07-29",
    window: { from: "2026-07-29", to: "2026-07-29" },
    note: "Treat this as a floor.",
    scheduled: 526,
    not_sailed: 18,
    pair_days: 38,
    unreconciled_days: 0,
    rate_pct: 3.42,
  },
};

async function interceptStats(page: Page, baseMs: number) {
  // Playwright matches the LAST registered route first, so the catch-all
  // goes down before the specific pair or it would shadow it.
  await page.route("**/data/stats/pairs/*.json", (r) => r.fulfill({ status: 404, body: "" }));
  await page.route(`**/data/stats/pairs/${DEP}-${ARR}.json`, (r) =>
    r.fulfill(json(buildPairStats(baseMs))),
  );
  await page.route("**/data/stats/summary.json", (r) => r.fulfill(json(SUMMARY)));
  await page.route("**/data/capacity.json", (r) => r.fulfill(json(buildCapacity(baseMs))));
}

/** The schedule side, trimmed from trip.spec: enough for a next boat. */
async function interceptSchedule(page: Page, baseMs: number) {
  const raw = fixture("pair-day.template.json")
    .replace(/"%%MS(-?\d+)%%"/g, (_, n) => String(baseMs + Number(n) * MIN))
    .replace(/%%ISO(-?\d+)%%/g, (_, n) => new Date(baseMs + Number(n) * MIN).toISOString())
    .replace(
      /%%TODAY%%/g,
      new Intl.DateTimeFormat("en-CA", {
        timeZone: "America/Los_Angeles",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
      }).format(new Date(baseMs)),
    )
    .replace(/%%NOW%%/g, new Date(baseMs).toISOString());
  const day = JSON.parse(raw) as { sailings: { depart_ms: number }[]; adjustments: unknown[] };
  // Strike the +55 min sailing, exactly as trip.spec does: a cancelled card
  // must not also carry a drive-up count.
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
  await page.route("**/data/pairs/index.json", (r) =>
    r.fulfill({ body: fixture("pairs-index.json"), contentType: "application/json" }),
  );
  await page.route("**/data/pairs/*/*.json", (r) => {
    const [dep, arr] = new URL(r.request().url()).pathname.split("/").at(-2)!.split("-").map(Number);
    return r.fulfill(json({ ...day, pair: { dep, arr } }));
  });
  await page.route("**/data/fares/*.json", (r) =>
    r.fulfill({ body: fixture("fares-14-5.json"), contentType: "application/json" }),
  );
  await page.route("**/data/alerts.json", (r) =>
    r.fulfill(json({ v: 1, generated_at: new Date(baseMs).toISOString(), watermark: "1:0", alerts: [] })),
  );
  await page.route("**/data/fleet.json", (r) =>
    r.fulfill(json({ v: 1, generated_at: new Date(baseMs).toISOString(), vessels: [] })),
  );
  await page.route("**/data/vessels.json", (r) => r.fulfill(json({ v: 1, vessels: [] })));
}

test.describe("pair reliability", () => {
  test.beforeEach(async ({ page }) => {
    const baseMs = Date.now();
    await interceptSchedule(page, baseMs);
    await interceptStats(page, baseMs);
    await page.goto(`/trip/${SLUG}/`);
  });

  test("one route summary shows the window, sample and definition", async ({ page }) => {
    const summary = page.getByTestId("reliability").locator("summary");
    await expect(summary).toBeVisible();
    await expect(summary.getByTestId("reliability-headline")).toHaveText("73%");
    await expect(summary).toContainText("1,929 sailings");
    await expect(summary).toContainText("last 90 days");
    await expect(summary).toContainText("within 10 minutes of schedule");
    await expect(page.getByTestId("slot-list")).toBeHidden();
    await expect(page.getByTestId("seasons")).toBeHidden();
    await expect(page.getByTestId("cancellations")).toBeHidden();
  });

  test("the rider's sailing appears once, first in the expanded list", async ({ page }) => {
    await page.getByTestId("reliability").locator("summary").click();
    const first = page.getByTestId("slot-row").first();
    const your = first.getByTestId("your-sailing");
    await expect(your).toBeVisible();
    const time = (await your.textContent())?.match(/(\d{1,2}:\d{2}\s?[AP]M)/)?.[1];
    expect(time).toBeTruthy();
    await expect(page.getByTestId("answer-line")).toContainText(time!);
    await expect(first).toContainText("63 sailings");
    await expect(first).toContainText("78%");
    await expect(page.getByTestId("reliability").getByText("78%", { exact: true })).toHaveCount(1);
  });

  test("a thin slot shows the hour sample and rate instead", async ({ page }) => {
    await page.getByTestId("reliability").locator("summary").click();
    const hour = page.locator('[data-testid="slot-row"][data-basis="hour"]').first();
    await expect(hour).toBeVisible();
    await expect(hour).toContainText("310 sailings");
    await expect(hour).toContainText("81%");
    await expect(hour).not.toContainText("25%");
    const legend = page.getByTestId("hour-legend");
    await expect(legend).toContainText("fewer than 30 departures");
    await expect(legend).toContainText("surrounding hour");
  });

  test("one day of cancellation tracking shows a count and floor caveat", async ({ page }) => {
    await page.getByTestId("reliability").locator("summary").click();
    const cancellations = page.getByTestId("cancellations");
    await expect(cancellations).toBeVisible();
    await expect(cancellations).toContainText("2026-07-29");
    await expect(cancellations).toContainText("2 of 22");
    await expect(cancellations).toContainText("floor");
    await expect(cancellations).toContainText("too early for a meaningful rate");
    await expect(cancellations).not.toContainText("%");
  });

  test("keyboard toggle reveals all departures and seasons at phone width", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 568 });
    const summary = page.getByTestId("reliability").locator("summary");
    await summary.press("Enter");
    await expect(page.getByTestId("slot-row")).toHaveCount(7);
    await expect(page.getByTestId("slot-row").last()).toBeVisible();
    await expect(page.getByTestId("seasons")).toContainText("48,698 sailings");
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
    await summary.press("Space");
    await expect(page.getByTestId("slot-list")).toBeHidden();
  });
});

test("guided fare comparison explains drive-up space and keeps the rider preference", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  const baseMs = Date.parse("2026-12-10T20:00:00Z");
  await page.clock.setFixedTime(baseMs);
  await interceptSchedule(page, baseMs);
  await interceptStats(page, baseMs);
  let releaseCapacity!: () => void;
  const capacityReady = new Promise<void>(resolve => { releaseCapacity = resolve; });
  await page.route("**/data/capacity.json", async route => {
    await capacityReady;
    await route.fulfill(json(buildCapacity(baseMs)));
  });
  await page.addInitScript(() => localStorage.setItem("fs.rider-mode:v1", "walk"));
  await page.goto("/");
  const welcome = page.getByRole("dialog");
  for (const [field, terminal] of [[/^From /, "Seattle"], [/^To /, "Bainbridge Island"]] as const) {
    await welcome.getByRole("button", { name: field }).click();
    await welcome.getByRole("button", { name: terminal, exact: true }).click();
  }
  await welcome.getByRole("button", { name: "Next sailings" }).click();
  const tip = page.getByRole("region", { name: "Guided tour" });
  await expect(tip).toHaveAttribute("data-target", "times");
  for (const [width, height] of [[390, 844], [568, 320], [320, 568]] as const) {
    await page.setViewportSize({ width, height });
    await expect.poll(() => page.getByTestId("departure-status").evaluate(status => {
      const ring = document.querySelector("[data-guide-ring]")!.getBoundingClientRect();
      const text = status.getBoundingClientRect();
      const tip = document.querySelector("[data-tour]")!.getBoundingClientRect();
      return ring.top <= text.top && ring.bottom >= text.bottom && text.bottom <= innerHeight &&
        (tip.top >= text.bottom || tip.bottom <= text.top);
    })).toBe(true);
  }
  await tip.getByRole("button", { name: /Rider options/ }).click();
  for (const mode of ["Walking on", "Driving"]) {
    await page.getByRole("button", { name: mode }).click();
    const fares = page.getByRole("button", { name: /fares/i }).first();
    await expect(tip).toContainText("Tap Fares");
    if (mode === "Driving") {
      await expect(tip).toContainText("car and driver");
      releaseCapacity();
      await expect(tip).toContainText("without reservations");
    }
    const sizes = mode === "Driving" ? [[320, 568], [568, 320], [390, 844]] as const : [[320, 568]] as const;
    for (const [width, height] of sizes) {
      await page.setViewportSize({ width, height });
      await expect.poll(() => fares.evaluate((button, driving) => {
        const ring = document.querySelector("[data-guide-ring]")!.getBoundingClientRect();
        const bounds = button.getBoundingClientRect();
        const hint = document.querySelector("[data-tour]")!.getBoundingClientRect();
        const count = document.querySelector('[data-testid="drive-up"]')?.getBoundingClientRect();
        const header = document.querySelector("[data-itinerary]")!.getBoundingClientRect();
        if (driving && (!count || count.top < header.bottom || count.bottom > ring.top)) return false;
        return Math.abs(ring.top + 4 - bounds.top) < 1 && Math.abs(ring.bottom - 4 - bounds.bottom) < 1 &&
          (hint.top >= bounds.bottom || hint.bottom <= (count?.top ?? bounds.top));
      }, mode === "Driving")).toBe(true);
    }
    if (mode === "Driving") {
      await page.setViewportSize({ width: 1280, height: 800 });
      await expect(tip).toHaveAttribute("data-side", "right");
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.setViewportSize({ width: 1200, height: 800 });
      await expect.poll(() => fares.evaluate(el =>
        document.querySelector("[data-tour]")!.getBoundingClientRect().left > el.getBoundingClientRect().right,
      )).toBe(true);
      await expect(page.getByTestId("answer-line").getByTestId("drive-up")).toBeInViewport({ ratio: 1 });
      expect(await page.evaluate(() => window.scrollY)).toBe(0);
    }
    await fares.click();
    const dialog = page.getByTestId("fares-panel");
    await expect(dialog.getByRole("button", { name: "One-way" })).toHaveAttribute("aria-pressed", "true");
    await dialog.getByRole("button", { name: "Round trip" }).click();
    await expect(dialog.getByRole("button", { name: "Done" })).toHaveAttribute("data-prompt", "true");
    await dialog.getByRole("button", { name: "Done" }).click();
  }
  await expect(tip).toHaveAttribute("data-target", "dates");
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
  await tip.getByRole("button", { name: "End tour" }).click();
  await expect(page.getByRole("button", { name: "Walking on" })).toHaveAttribute("aria-pressed", "true");
  expect(await page.evaluate(() => localStorage.getItem("fs.rider-mode:v1"))).toBe("walk");
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await expect(page.getByTestId("travel-date")).toBeInViewport();
  await expect(page.getByRole("heading", { level: 1 })).toBeInViewport();
});

test.describe("drive-up capacity", () => {
  test("space rides on the departure card it describes, in WSF's own wording", async ({ page }) => {
    // Keep the synthetic cancellation inside this service day, away from the 03:00 cutoff.
    const baseMs = Date.parse("2026-12-10T20:00:00Z");
    await page.clock.setFixedTime(baseMs);
    await interceptSchedule(page, baseMs);
    await interceptStats(page, baseMs);
    await page.goto(`/trip/${SLUG}/`);

    // No separate section: the reading sits inside the sailing's own row,
    // joined on depart_ms (owner's call, 2026-08-30). Visible rows run from
    // the next boat on: +6, +18, +55 (cancelled), +130, +210.
    const rows = page.getByTestId("departures").locator("li");
    await expect(rows.nth(0).getByTestId("drive-up")).toContainText("90 drive-up spaces");
    await expect(rows.nth(1).getByTestId("drive-up")).toContainText("24 left");
    await expect(rows.nth(1).getByTestId("drive-up")).toContainText("filling up");
    await expect(rows.nth(3).getByTestId("drive-up")).toContainText("3 left");
    await expect(rows.nth(3).getByTestId("drive-up")).toHaveAttribute("data-level", "full");
    await expect(rows.nth(3).getByTestId("drive-up")).toContainText("nearly full");
    // The struck sailing says "Cancelled" and nothing about space.
    await expect(rows.nth(2)).toHaveAttribute("data-state", "cancelled");
    await expect(rows.nth(2).getByTestId("drive-up")).toHaveCount(0);

    // The meaning and the reading's age stay on the page, once.
    const note = page.getByTestId("capacity-note");
    await expect(note).toContainText("Reserved spaces are a separate pool");
    await expect(page.getByTestId("departures").getByText(/^As of /)).toHaveCount(1);
  });

  test("a future date shows no space at all - the feed only knows now", async ({ page }) => {
    const baseMs = Date.now();
    await interceptSchedule(page, baseMs);
    await interceptStats(page, baseMs);
    await page.goto(`/trip/${SLUG}/`);
    await expect(page.getByTestId("drive-up").first()).toBeVisible();

    await page.getByTestId("travel-date").click();
    await page.getByRole("button", { name: /^Tomorrow,/ }).click();
    await expect(page.getByTestId("drive-up")).toHaveCount(0);
    await expect(page.getByTestId("capacity-note")).toHaveCount(0);
  });

  test("the terminal feed's own cancellation says where it comes from", async ({ page }) => {
    const baseMs = Date.parse("2026-12-10T20:00:00Z");
    await page.clock.setFixedTime(baseMs);
    await interceptSchedule(page, baseMs);
    await interceptStats(page, baseMs);
    // WSF's space feed marks the next boat cancelled while the schedule has
    // not struck it: the row still carries its countdown, so the contrary
    // claim must be attributed rather than sit bare beside it.
    await page.route("**/data/capacity.json", (r) => {
      const doc = buildCapacity(baseMs);
      doc.generated_at = new Date(baseMs - 45 * MIN).toISOString();
      doc.pairs[`${DEP}-${ARR}`]![0]!.cancelled = true;
      return r.fulfill(json(doc));
    });
    await page.goto(`/trip/${SLUG}/`);

    const rows = page.getByTestId("departures").locator("li");
    const chip = rows.nth(0).getByTestId("drive-up");
    await expect(chip).toHaveText("Cancelled at the terminal");
    await expect(chip).toHaveAttribute("data-level", "cancelled");
    await expect(rows.first()).toContainText(/Stale · .* [AP]M/);
    await page.getByRole("button", { name: "Walking on" }).click();
    await expect(chip).toHaveText("Cancelled at the terminal");
    await expect(rows.first()).toContainText(/Stale · .* [AP]M/);
    await page.getByRole("button", { name: "Fares", exact: true }).click({timeout: 3000});
    await expect(page.getByRole("dialog", { name: "Fares" })).toBeVisible();
  });

  test("a stale quiet snapshot cannot describe current reporting", async ({ page }) => {
    const baseMs = Date.parse("2026-12-10T20:00:00Z");
    await page.clock.setFixedTime(baseMs);
    await interceptSchedule(page, baseMs);
    await page.route("**/data/capacity.json", (r) => r.fulfill(json({
      v: 1, generated_at: new Date(baseMs - 45 * MIN).toISOString(), reporting_terminals: [], pairs: {},
    })));
    await page.goto(`/trip/${SLUG}/`);
    await expect(page.getByTestId("capacity-unconfirmed")).toContainText(/Last update: .* [AP]M/);
    await expect(page.getByTestId("capacity-quiet")).toHaveCount(0);
  });

  test("nothing on a card means the note says so, not an as-of stamp", async ({ page }) => {
    const baseMs = Date.now();
    await interceptSchedule(page, baseMs);
    await interceptStats(page, baseMs);
    // The feed is publishing for this run, but on instants no card carries -
    // the fourth absence the move created. The page must not stamp a reading
    // time over a list with no numbers on it.
    await page.route("**/data/capacity.json", (r) => {
      const doc = buildCapacity(baseMs);
      for (const s of doc.pairs[`${DEP}-${ARR}`]!) s.depart_ms += 37_000;
      return r.fulfill(json(doc));
    });
    await page.goto(`/trip/${SLUG}/`);

    await expect(page.getByTestId("departures").locator("li").first()).toBeVisible();
    await expect(page.getByTestId("drive-up")).toHaveCount(0);
    await expect(page.getByTestId("capacity-note")).toHaveCount(0);
    await expect(page.getByTestId("capacity-empty")).toContainText(
      "None are available yet",
    );
  });

  test("a terminal that publishes nothing says so instead of showing an empty gauge", async ({
    page,
  }) => {
    const baseMs = Date.now();
    await interceptSchedule(page, baseMs);
    await interceptStats(page, baseMs);
    // Southworth is not in reporting_terminals.
    await page.goto("/trip/southworth-vashon-island/");

    const absent = page.getByTestId("capacity-absent");
    await expect(absent).toBeVisible();
    await expect(absent).toContainText("does not report drive-up space");
    await expect(absent).toContainText("not a sign the lot is full");
  });
});

test("an overnight-quiet feed blames the feed, not the terminal", async ({ page }) => {
  const baseMs = Date.now();
  await interceptSchedule(page, baseMs);
  await interceptStats(page, baseMs);
  // The real 01:00 PT payload: nothing reporting anywhere.
  await page.route("**/data/capacity.json", (r) =>
    r.fulfill(
      json({
        v: 1,
        generated_at: new Date(baseMs).toISOString(),
        reporting_terminals: [],
        pairs: {},
      }),
    ),
  );
  await page.goto(`/trip/${SLUG}/`);

  const quiet = page.getByTestId("capacity-quiet");
  await expect(quiet).toBeVisible();
  await expect(quiet).toContainText("not publishing drive-up space for any terminal");
  // Seattle DOES report during the day; the page must not claim otherwise.
  await expect(page.getByTestId("capacity-absent")).toHaveCount(0);
});

test.describe("/stats overview", () => {
  test.beforeEach(async ({ page }) => {
    await interceptStats(page, Date.now());
    await page.goto("/stats/");
  });

  test("recent performance and route links precede collapsed breakdowns", async ({ page }) => {
    await expect(page.getByRole("heading", { name: "The on-time record" })).toBeVisible();
    await expect(page.getByTestId("reliability-headline")).toHaveText("79%");
    await expect(page.getByText("38,177 sailings · last 90 days")).toBeVisible();
    await expect(page.getByText(/within 10 minutes of schedule/)).toBeVisible();
    await expect(page.getByRole("link", { name: /Find your route/ })).toHaveAttribute("href", /\/trip\/?$/);
    await expect(page.getByRole("link", { name: /Orcas Island to Anacortes/ })).toContainText("175 sailings");
    await expect(page.locator("main details[open]")).toHaveCount(0);
    await expect(page.getByText(/3,493,725 sailings/)).toBeHidden();
  });

  test("yearly chart explains its baseline and exposes exact samples on mobile", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 568 });
    await page.getByText("On time by year", { exact: true }).click();
    await expect(page.getByText(/3,493,725 sailings/)).toBeVisible();
    await expect(page.getByText(/scale starts at 50% and ends at 100%/)).toBeVisible();
    const bars = page.getByTestId("year-chart").locator("> div");
    await expect(bars).toHaveCount(25);
    await expect(bars.last()).toBeVisible();
    await page.getByText("Yearly figures", { exact: true }).click();
    await expect(page.getByRole("row", { name: /2002 92% 140,000/ })).toBeVisible();
    await page.getByText("Seasonal trends by month").click();
    await expect(page.getByTestId("month-grid").locator("> div")).toHaveCount(12);
    await expect(page.getByTestId("month-grid")).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  });

  test("vessel records give sample sizes and explain route assignments", async ({ page }) => {
    await page.getByText("Vessel performance").click();
    const vessels = page.getByTestId("vessel-list");
    await expect(vessels).toBeVisible();
    await expect(vessels).toContainText("Walla Walla");
    await expect(vessels).toContainText("900 sailings");
    await expect(page.getByText(/Route assignments affect/)).toBeVisible();
  });

  test("methodology keeps cancellation limits and coverage visible on request", async ({ page }) => {
    await page.getByText("Methodology and coverage").click();
    await expect(page.getByText(/Only reported departures count/)).toBeVisible();
    await expect(page.getByText(/2026-07-29.*floor/)).toBeVisible();
  });

  test("superlative cards link through to the pair page", async ({ page }) => {
    await page.getByRole("link", { name: /Port Townsend to Coupeville/ }).click();
    await expect(page).toHaveURL(/port-townsend-coupeville/);
  });
});

test("low annual rates stay on the chart and reporting gaps are flagged", async ({ page }) => {
  await page.route("**/data/stats/summary.json", (route) => route.fulfill(json({
    ...SUMMARY,
    by_year: [{ year: 2026, n: 800, ontime_pct: 42, p90: 33 }],
    coverage: {
      ...SUMMARY.coverage,
      thin_days: [{ service_date: "2026-07-24", n: 20, vessels: 2 }],
    },
  })));
  await page.goto("/stats/");
  await expect(page.getByText(/Possible gaps/)).toBeVisible();
  await page.getByText("On time by year", { exact: true }).click();
  await expect(page.getByText(/scale starts at 0%/)).toBeVisible();
  await page.getByText("Methodology and coverage").click();
  await expect(page.getByText(/below half the recent median on 2026-07-24/)).toBeVisible();
});

test("one illustrated ticket, compact later boats and persistent walk-on fares", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  const at = Date.parse("2026-12-10T21:00:00Z");
  await page.clock.setFixedTime(at);
  await interceptSchedule(page, at);
  await interceptStats(page, at);
  await page.route("**/data/vessels.json", (r) => r.fulfill({
    body: fixture("vessels.json"), contentType: "application/json",
  }));
  await page.route("**/data/weather.json", (r) => r.fulfill(json({
    v: 1, terminals: { 7: { name: "Seattle", as_of: new Date(at).toISOString(),
      hours: [[at, 44, "rain", 70, 5, "W", "Rain"]] } },
  })));
  await page.goto(`/trip/${SLUG}/`);
  const ticket = page.getByTestId("answer-line");
  await expect(ticket).toHaveCount(1);
  const scene = page.getByTestId("crossing-weather");
  await expect(scene.locator('[data-sky="day"]')).toHaveAttribute("data-weather", "rain");
  await expect(scene.locator("img")).toHaveAttribute("src", /\/fleet-art\/jumbo-mark-ii\.svg$/);
  await expect(ticket.getByTestId("drive-up")).toContainText("90 drive-up spaces");
  await expect(page.getByTestId("board-row").first()).toContainText("24 left");
  const walk = page.getByRole("button", { name: "Walking on" });
  const stack = [scene, walk, page.getByRole("heading", { level: 1 }), page.getByTestId("travel-date"), ticket];
  const tops = await Promise.all(stack.map(item => item.evaluate(el => el.getBoundingClientRect().top)));
  expect(tops).toEqual([...tops].sort((a, b) => a - b));
  await walk.click();
  await expect(page.getByTestId("drive-up")).toHaveCount(0);
  await expect(page.getByTestId("capacity-note")).toHaveCount(0);
  await page.reload();
  await expect(walk).toHaveAttribute("aria-pressed", "true");
  await ticket.getByRole("button", { name: /Passenger fares/ }).click();
  await expect(page.getByRole("dialog", { name: "Fares" })).toBeVisible();
  await page.getByRole("button", { name: "Done" }).click();
  await page.getByRole("button", { name: "Driving" }).click();
  await expect(ticket.getByTestId("drive-up")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});

test("a poor on-time rate stays readable on the highlighted night row", async ({ page }) => {
  const base = new Date("2026-07-10T21:15:00-07:00");
  await page.clock.setFixedTime(base);
  await interceptSchedule(page, base.getTime());
  const stats = buildPairStats(base.getTime());
  stats.slots[0]!.primary.ontime_pct = 55;
  await page.route(`**/data/stats/pairs/${DEP}-${ARR}.json`, r => r.fulfill(json(stats)));
  await page.goto(`/trip/${SLUG}/`);
  await page.getByTestId("reliability").locator("summary").click();
  const row = page.getByTestId("slot-row").filter({ has: page.getByTestId("your-sailing") });
  const rate = row.getByText("55%", { exact: true });
  await expect(rate).toBeVisible();
  // Let the browser composite the translucent highlight over its card.
  const contrast = await rate.evaluate(el => {
    const ctx = document.createElement("canvas").getContext("2d")!;
    function paint(color: string) {
      ctx.fillStyle = color;
      ctx.fillRect(0, 0, 1, 1);
      const rgb = ctx.getImageData(0, 0, 1, 1).data;
      function linear(value: number) {
        const c = value / 255;
        return c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4;
      }
      return .2126 * linear(rgb[0]!) + .7152 * linear(rgb[1]!) + .0722 * linear(rgb[2]!);
    }
    const row = el.closest('[data-testid="slot-row"]')!;
    paint(getComputedStyle(row.parentElement!).backgroundColor);
    const bg = paint(getComputedStyle(row).backgroundColor);
    const fg = paint(getComputedStyle(el).color);
    return (fg + .05) / (bg + .05);
  });
  expect(contrast).toBeGreaterThanOrEqual(4.5);
});
