import { expect, test } from "@playwright/test";

test.use({ viewport: { width: 320, height: 568 } });

test.beforeEach(async ({ page }) => {
  await page.route("**/data/**", (r) => r.fulfill({ status: 503 }));
  await page.goto("/");
});

test("tour is optional, keyboard accessible, remembered and replayable", async ({ page }) => {
  const offer = page.getByRole("button", { name: /New here/ });
  await offer.click();
  const tour = page.getByRole("dialog");
  await expect(tour.getByRole("button", { name: "Skip tour" })).toBeFocused();
  await expect(tour).toContainText("Find your next ferry");
  await tour.getByText("Next", { exact: true }).click();
  await expect(tour).toContainText("Follow a boat");
  await tour.getByText("Back", { exact: true }).click();
  await tour.getByText("Next", { exact: true }).click();
  await tour.getByText("Next", { exact: true }).click();
  await tour.getByText("Done").click();
  await expect(tour).not.toBeVisible();
  await expect(page.getByRole("button", { name: "Quick tour" })).toBeFocused();
  await page.reload();
  if (process.env.NEXT_PUBLIC_GA_ID) await expect(page.getByTestId("consent-banner")).toBeVisible();
  await expect(offer).not.toBeVisible();
  await page.getByRole("button", { name: "Quick tour" }).click();
  await page.keyboard.press("Escape");
  await expect(tour).not.toBeVisible();
  await expect(page.getByRole("button", { name: "Quick tour" })).toBeFocused();
  if (process.env.NEXT_PUBLIC_GA_ID) {
    await page.getByText("Opt out").click();
    expect(await page.evaluate(() => localStorage.getItem("wsf_analytics_optout"))).toBe("1");
  }
});

test("drawer contains focus and returns it, schedule is one tap away", async ({ page }) => {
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
  await expect(page.getByRole("navigation", { name: /Browse/ }).locator("a")).toHaveCount(38);
});

test("skipping does not change analytics choices or block replay", async ({ page }) => {
  await page.getByRole("button", { name: "Skip tour" }).click();
  if (process.env.NEXT_PUBLIC_GA_ID) await expect(page.getByTestId("consent-banner")).toBeVisible();
  await page.getByRole("button", { name: "Quick tour" }).click();
  await page.getByRole("link", { name: /Choose a crossing/ }).click();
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
  expect(links.size).toBe(38);
  for (const path of links) {
    const canonical = "https://soundferries.com" + path;
    expect(guide).toContain("(" + canonical + ")");
    expect(sitemap).toContain("<loc>" + canonical + "</loc>");
    const html = await (await request.get(path)).text();
    expect(html).toContain('rel="canonical" href="' + canonical + '"');
    expect(html).toContain('"@type":"BreadcrumbList"');
    expect(html).toContain("Pacific time");
    if (process.env.TIMETABLE_DATE) {
      expect(sitemap).toContain(`<loc>${canonical}</loc>\n<lastmod>${process.env.TIMETABLE_DATE}</lastmod>`);
      expect(html).toContain(`data-timetable="${process.env.TIMETABLE_DATE}"`);
      expect(html).toContain(`<time dateTime="${process.env.TIMETABLE_DATE}"`);
    }
    expect(html).toContain('property="og:image"');
  }
});

test("page views and navigation no longer send first-party analytics", async ({ page }) => {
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
