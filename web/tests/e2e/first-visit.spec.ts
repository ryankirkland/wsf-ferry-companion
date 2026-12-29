import { expect, test } from "@playwright/test";

test.use({ viewport: { width: 320, height: 568 } });

test.beforeEach(async ({ page }) => {
  await page.route("**/data/**", (r) => r.fulfill({ status: 503 }));
  await page.goto("/");
});

test("tour is optional, keyboard accessible, remembered and replayable", async ({ page }) => {
  const welcome = page.getByRole("dialog", { name: "Welcome to Sound Ferries" });
  await expect(welcome).toBeVisible();
  await expect(welcome).toHaveCSS("width", "320px");
  await expect(welcome).toHaveCSS("height", "568px");
  await expect(welcome.getByRole("heading")).toBeFocused();
  await expect(welcome.locator("select")).toHaveCount(0);
  await expect(welcome.getByRole("button", { name: /^To / })).toBeDisabled();
  await page.keyboard.press("Escape");
  await expect(welcome).toBeHidden();
  const replay = page.getByRole("button", { name: "Quick tour" });
  await expect(replay).toBeFocused();
  await page.reload();
  await expect(replay).toBeVisible();
  await replay.click();
  await expect(welcome.getByRole("heading")).toBeFocused();
  const from = welcome.getByRole("button", { name: /^From / });
  await from.click();
  const list = page.getByRole("dialog", { name: "Where are you leaving from?" });
  await expect(list.getByRole("button", { name: "Seattle", exact: true })).toBeVisible();
  expect(await list.evaluate((el) => el.scrollHeight <= el.clientHeight + 1)).toBe(true);
  await page.keyboard.press("Escape");
  await expect(from).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(replay).toBeFocused();
});

test("the welcome and guide respect reduced motion", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByRole("heading")).toBeVisible();
  expect(await dialog.evaluate(el => el.getAnimations({ subtree: true }).length)).toBe(0);
  await page.addStyleTag({ content: "html { font-size: 200% !important; }" });
  await dialog.getByRole("button", { name: /^From / }).click();
  await dialog.getByRole("button", { name: "Bremerton", exact: true }).click();
  await dialog.getByRole("button", { name: /^To / }).click();
  await dialog.getByRole("button", { name: "Seattle", exact: true }).click();
  const destination = dialog.getByRole("button", { name: /^To / });
  await expect(destination).toBeFocused();
  await expect(destination).toBeInViewport({ ratio: 1 });
  await page.addStyleTag({ content: "html { font-size: 100% !important; }" });
  await dialog.getByRole("button", { name: "Next sailings" }).click();
  await page.getByRole("button", { name: "Walking on" }).click();
  await expect(page.locator('[data-tour="dates"]')).toBeVisible();
  expect(await page.locator("[data-guide-ring]").evaluate(el => el.getAnimations().length)).toBe(0);
});

test("a rider can try real controls and set up email for the chosen crossing", async ({ page }) => {
  await page.route("**/sound.gz", (r) => r.abort());
  const tour = page.getByRole("region", { name: "Guided tour" });
  const step = (name: string) => tour.getByRole("button", { name: new RegExp(name) }).click();
  const welcome = page.getByRole("dialog");
  await welcome.getByRole("button", { name: /^From / }).click();
  await welcome.getByRole("button", { name: "Bremerton", exact: true }).click();
  await welcome.getByRole("button", { name: /^To / }).click();
  await welcome.getByRole("button", { name: "Seattle", exact: true }).click();
  await page.getByRole("button", { name: "Next sailings" }).click();
  await expect(page).toHaveURL(/trip\/bremerton-seattle/);
  const checkHint = async (target: string) => {
    await expect.poll(() => tour.evaluate((hint, key) => {
      const control = document.querySelector(`[data-guide="${key}"]`);
      if (!control || !hint.dataset.side) return false;
      const a = hint.getBoundingClientRect();
      const b = control.getBoundingClientRect();
      const ring = document.querySelector("[data-guide-ring]")?.getBoundingClientRect();
      return !!ring && Math.abs(ring.x + ring.width / 2 - b.x - b.width / 2) < 1 &&
        Math.abs(ring.y + ring.height / 2 - b.y - b.height / 2) < 1 && a.top >= 0 && a.left >= 0 && a.bottom <= innerHeight && a.right <= innerWidth &&
        (a.bottom <= b.top || b.bottom <= a.top || a.right <= b.left || b.right <= a.left);
    }, target)).toBe(true);
  };
  await checkHint("schedule");
  // Reproduce the vertical space taken by the illustration and service
  // notices even when the feeds in this tour test are unavailable.
  await page.locator('[data-guide="schedule"]').evaluate(control => {
    control.style.marginTop = "200px";
  });
  await checkHint("schedule");
  await page.setViewportSize({ width: 500, height: 280 });
  await checkHint("schedule");
  await page.setViewportSize({ width: 568, height: 320 });
  const largeText = await page.addStyleTag({ content: "html { font-size: 150% !important; }" });
  await checkHint("schedule");
  await page.getByRole("button", { name: "Walking on" }).click({ trial: true });
  await largeText.evaluate(node => node.remove());
  await checkHint("schedule");
  await page.getByRole("button", { name: "Walking on" }).click();
  await expect(tour).toHaveAttribute("data-tour", "dates");
  await expect(page.getByRole("button", { name: "Walking on" })).toHaveAttribute("aria-pressed", "true");
  await expect(tour).toContainText("Tap the date");
  await checkHint("dates");
  await expect(tour).toHaveAttribute("data-side", "right");
  await page.setViewportSize({ width: 320, height: 568 });
  await expect(tour).toHaveAttribute("data-side", "dock");
  await expect(page.getByRole("button", { name: "Walking on" })).toBeInViewport();
  await page.getByTestId("travel-date").click();
  await expect(tour).toContainText("Choose a day");
  await checkHint("tomorrow");
  await page.getByRole("tab", { name: "Tomorrow" }).click();
  await expect(tour).toHaveAttribute("data-tour", "dates");
  await expect(tour.getByRole("status")).toContainText("Schedule for");
  await expect(page).toHaveURL(/date=/);
  const tomorrow = page.url();
  await step("Live map");
  await expect(tour).toHaveAttribute("data-tour", "map");
  await step("Back");
  await expect(page).toHaveURL(tomorrow);
  await step("Live map");
  await expect(page.getByTestId("map-container")).toBeVisible();
  await step("Show routes");
  await checkHint("routes");
  await page.getByRole("button", { name: "Routes", exact: true }).click();
  await checkHint("only");
  await page.setViewportSize({ width: 568, height: 320 });
  await checkHint("only");
  await page.getByRole("button", { name: /Show only Seattle - Bremerton/ }).click({ timeout: 15000 });
  await expect(tour).toHaveAttribute("data-tour", "routes");
  await expect(tour.getByRole("status")).toHaveText("Showing Seattle - Bremerton");
  await expect(page.getByTestId("route-count")).toHaveText("1");
  await expect(page.getByTestId("map-container")).toBeVisible();
  await page.setViewportSize({ width: 320, height: 568 });
  await step("Try 3D");
  await expect(tour).toHaveAttribute("data-tour", "scene");
  await checkHint("scene");
  await page.getByRole("button", { name: "Open crossing controls" }).click();
  await expect(tour).toBeHidden();
  await page.getByRole("button", { name: "Play", exact: true }).click();
  await checkHint("service");
  await page.getByRole("navigation", { name: "Quick links" }).getByText("Alerts").click();
  await expect(page.getByTestId("tab-all-alerts")).toHaveAttribute("aria-selected", "true");
  await expect(page.getByRole("button", { name: "Try again" })).toBeVisible();
  await checkHint("retry");
  await page.getByRole("navigation", { name: "Quick links" }).getByText("Alerts").click();
  await expect.soft(tour).toContainText("Optional email alerts");
  const mine = page.getByTestId("tab-mine-alerts");
  const all = page.getByTestId("tab-all-alerts");
  await mine.press("ArrowRight");
  await expect.soft(all).toBeFocused();
  await all.press("ArrowLeft");
  await expect.soft(mine).toBeFocused();
  await all.click();
  await step("Email alerts");
  await expect(tour).toContainText("Bremerton → Seattle");
  await expect(page).toHaveURL(/dep=4&arr=7/);
  await expect(page.getByLabel("Email", { exact: true })).toBeVisible();
  await checkHint("email");
  await page.getByRole("button", { name: "Back to sign in" }).click();
  await expect(page.getByTestId("account-form").getByRole("button", { name: "Sign in", exact: true })).toBeVisible();
  await step("My schedule");
  await expect(page).toHaveURL(tomorrow);
  await expect(tour).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Walking on" })).toHaveAttribute("aria-pressed", "true");
});

test("drawer contains focus and returns it, schedule is one tap away", async ({ page }) => {
  await page.getByRole("button", { name: "Skip tour" }).click();
  const fab = page.getByTestId("boat-fab");
  await fab.click();
  const drawer = page.getByTestId("nav-drawer");
  await expect(drawer.getByRole("button", { name: "Close" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(fab).toBeFocused();
  await page.keyboard.press("Tab");
  expect(await drawer.evaluate((d) => d.contains(document.activeElement))).toBe(false);
  await page.getByRole("navigation", { name: "Quick links" }).getByText("Schedule").click();
  await expect(page.getByTestId("pair-picker")).toBeVisible();
  await expect(page.getByRole("navigation", { name: /Browse/ }).locator("a")).toHaveCount(42);
});

test("skipping does not change analytics choices or block replay", async ({ page }) => {
  await page.getByRole("button", { name: "Skip tour" }).click();
  if (process.env.NEXT_PUBLIC_GA_ID) await expect(page.getByTestId("consent-banner")).toBeVisible();
  await page.getByRole("button", { name: "Quick tour" }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await expect(page.getByTestId("pair-picker")).toBeVisible();
});

test("all crossings are discoverable in the static export", async ({ request }) => {
  const guide = await (await request.get("/llms.txt")).text();
  const home = await (await request.get("/")).text();
  expect(home).toContain('"@type":"WebSite"');
  expect(home).toContain('name="msvalidate.01"');
  expect((await request.get("/admin/analytics/")).status()).toBe(404);
  for (const path of ["/account/", "/unsubscribe/"]) {
    expect(await (await request.get(path)).text()).toContain('name="robots" content="noindex');
    expect(guide).not.toContain(path);
  }
  const sitemap = await (await request.get("/sitemap.xml")).text();
  const trip = await (await request.get("/trip/")).text();
  const links = new Set(Array.from(trip.matchAll(/href="(\/trip\/[^"/]+\/)"/g), (match) => match[1]!));
  expect(links.size).toBe(42);
  for (const path of links) {
    const canonical = "https://soundferries.com" + path;
    expect(guide).toContain("(" + canonical + ")");
    expect(sitemap).toContain("<loc>" + canonical + "</loc>");
    const html = await (await request.get(path)).text();
    expect(html).toContain('rel="canonical" href="' + canonical + '"');
    expect(html).toContain('"@type":"BreadcrumbList"');
    expect(html).toContain("Pacific time");
    const fastOnly = /kingston-seattle|southworth-seattle|seattle-kingston|seattle-southworth/.test(path);
    expect(html.includes('data-fast-ferry-only="true"')).toBe(fastOnly);
    if (process.env.TIMETABLE_DATE && !fastOnly) {
      expect(sitemap).toContain(`<loc>${canonical}</loc>\n<lastmod>${process.env.TIMETABLE_DATE}</lastmod>`);
      expect(html).toContain(`data-timetable="${process.env.TIMETABLE_DATE}"`);
      expect(html).toContain(`<time dateTime="${process.env.TIMETABLE_DATE}"`);
    }
    expect(html).toContain('property="og:image"');
  }
});

test("page views and navigation no longer send first-party analytics", async ({ page }) => {
  await page.getByRole("button", { name: "Skip tour" }).click();
  const requests: string[] = [];
  page.on("request", (request) => {
    if (new URL(request.url()).pathname === "/v1/events") requests.push(request.url());
  });
  await page.reload();
  await page.getByRole("navigation", { name: "Quick links" }).getByText("Schedule").click();
  await expect(page.getByTestId("pair-picker")).toBeVisible();
  expect(requests).toEqual([]);
});

test("the production timetable opens on a narrow screen without JavaScript", async ({ browser }) => {
  test.skip(!process.env.TIMETABLE_DATE, "Production export only");
  const page = await browser.newPage({ javaScriptEnabled: false, viewport: { width: 320, height: 640 } });
  try {
    await page.goto("/trip/seattle-bremerton/");
    const schedule = page.locator("details[data-timetable]");
    await schedule.locator("summary").click();
    await expect(schedule.locator("h3 time").first()).toBeVisible();
    await expect(schedule.locator("li time, section p").first()).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  } finally {
    await page.close();
  }
});
