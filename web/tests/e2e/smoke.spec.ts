import { expect, test, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";
import path from "node:path";

// Playwright runs with cwd = the config directory (web/).
const fixture = (name: string) =>
  readFileSync(path.resolve(process.cwd(), "public/dev-fixtures", name), "utf8");

/** Serve fixture fleet data on the live-data paths; the exported site runs
 * with DATA_MODE=live in CI builds' production env semantics. */
async function interceptData(page: Page) {
  const fleet = JSON.parse(fixture("fleet-frame-0.json"));
  fleet.generated_at = new Date().toISOString();
  await page.route("**/data/fleet.json", (route) =>
    route.fulfill({ json: fleet, headers: { "access-control-allow-origin": "*" } }),
  );
  await page.route("**/data/vessels.json", (route) =>
    route.fulfill({
      body: fixture("vessels.json"),
      contentType: "application/json",
      headers: { "access-control-allow-origin": "*" },
    }),
  );
}

test("the map page loads, draws the fleet, and switches modes", async ({ page }) => {
  await interceptData(page);
  // Hold hydration until the static loader has drawn and filled the ferry.
  let resume!: () => void;
  const scripts = new Promise<void>((resolve) => { resume = resolve; });
  await page.route("**/*.js", async (route) => {
    if (route.request().resourceType() === "script") await scripts;
    await route.continue();
  });
  await page.goto("/", { waitUntil: "commit" });
  const loader = page.getByTestId("loading-ferry");
  const initialLoader = await loader.elementHandle();
  try {
    await expect(loader).toBeVisible();
    await expect(loader).toHaveText("");
    await expect(loader).toHaveAccessibleName(/Chimacum/);
    await loader.evaluate(async (el) => {
      const drawing = el.getAnimations({ subtree: true }).filter((a) =>
        a.effect?.getTiming().iterations === 1);
      if (!drawing.length) throw new Error("Expected the ferry drawing to start");
      await Promise.all(drawing.map((a) => a.finished));
    });
  } finally {
    resume();
  }
  await page.getByRole("button", { name: "Skip tour" }).click();

  await expect(page.locator("canvas.maplibregl-canvas")).toBeVisible({ timeout: 20_000 });
  // The loading ferry (with the voice line as its accessible name) goes
  // with the veil once the map is up.
  expect(await initialLoader.evaluate((el) => el.isConnected)).toBe(true);
  await expect(loader).toBeHidden({ timeout: 20_000 });
  await expect(loader.locator("img")).toHaveCount(0);
  const motion = () => loader.evaluate((el) =>
    el.getAnimations({ subtree: true }).map((animation) => animation.playState),
  );
  // The persistent veil must not run animations behind the live map.
  await expect.poll(motion).toEqual(["paused", "paused", "paused"]);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect.poll(motion).toEqual([]);
  await page.emulateMedia({ reducedMotion: "no-preference" });

  // The full 21-vessel roster renders as markers.
  await expect(page.locator("[data-vessel]")).toHaveCount(21, { timeout: 15_000 });

  // Class icons: dims map every boat to its class, and lengths scale for
  // real (a Jumbo Mark II marker is wider than a Kwa-di Tabil's).
  await expect(page.locator('[data-vessel-class="Jumbo Mark II"]').first()).toBeVisible({
    timeout: 10_000,
  });
  const widths = await page
    .locator("[data-vessel]")
    .evaluateAll((els) => [...new Set(els.map((el) => (el as HTMLElement).style.width))]);
  expect(widths.length).toBeGreaterThanOrEqual(4); // several classes on screen

  // Markers must be absolutely positioned by MapLibre - if any stylesheet
  // out-orders .maplibregl-marker, boats render in document flow and stack
  // off their true positions (shipped once; never again).
  const positions = await page
    .locator("[data-vessel]")
    .evaluateAll((els) => els.map((el) => getComputedStyle(el).position));
  expect(positions.every((p) => p === "absolute")).toBe(true);

  // And two markers must never share the exact same translate (flow-stacking
  // symptom): transforms should be dominated by distinct map positions.
  const transforms = await page
    .locator("[data-vessel]")
    .evaluateAll((els) => els.map((el) => el.style.transform));
  expect(new Set(transforms).size).toBeGreaterThan(transforms.length / 2);

  // The real quirk cases carry their states.
  await expect(page.locator("[data-vessel].stale").first()).toBeAttached();
  await expect(page.locator("[data-vessel].muted").first()).toBeAttached(); // yard

  // Mode switch flips the document attribute and a probed token.
  await page.getByRole("button", { name: "night" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-mode", "night");
  const accent = await page.evaluate(() =>
    getComputedStyle(document.documentElement).getPropertyValue("--accent").trim(),
  );
  expect(accent).toBe("#8bc9ff");
  await page.getByRole("button", { name: "dusk" }).click();
  await page.getByTestId("construction-notice").getByRole("link", { name: /About/ }).click();
  await expect(page.getByRole("heading", { name: "About Sound Ferries" })).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("data-mode", "dusk");
});

test("ambient renders chromeless with a clock", async ({ page }) => {
  await interceptData(page);
  await page.goto("/ambient/");
  await expect(page.getByRole("button", { name: "auto" })).toHaveCount(0);
  await expect(page.getByLabel("Current time on Puget Sound")).toBeVisible();
});

test("the honest 404 page exists for CloudFront's error mapping", async ({ page }) => {
  await page.goto("/404.html", { waitUntil: "load" });
  await expect(page.getByText("This slip is empty.")).toBeVisible();
});

// Map chrome regressions found by reading the deployed page, not by any
// test: the FAB sat on top of the attribution (a licensing obligation),
// and only 5 of 20 terminals were ever labelled.
test("the boat FAB never covers the map attribution", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Skip tour" }).click();
  await page.waitForTimeout(2500);
  const clash = await page.evaluate(() => {
    const a = document.querySelector(".maplibregl-ctrl-attrib");
    const fab = document.querySelector('[class*="fab"], [class*="Fab"]');
    if (!a || !fab) return "missing";
    const ar = a.getBoundingClientRect();
    const fr = fab.getBoundingClientRect();
    return !(ar.right < fr.left || ar.left > fr.right || ar.bottom < fr.top || ar.top > fr.bottom);
  });
  expect(clash).toBe(false);
});

test("the card and marker use the same scalable class profile", async ({ page }) => {
  await interceptData(page);
  await page.goto("/");
  await page.getByRole("button", { name: "Skip tour" }).click();
  const marker = page.locator("[data-vessel][data-vessel-class]").first();
  const image = marker.locator(".boat img");
  await expect(image).toHaveAttribute("src", /^\/fleet-art\/[a-z0-9-]+\.svg$/);
  const src = await image.getAttribute("src");
  await marker.dispatchEvent("click");
  const card = page.getByTestId("vessel-card");
  await expect(card).toBeVisible();

  const drawing = page.getByTestId("class-drawing");
  await expect(drawing).toBeVisible();
  await expect(drawing.locator("img")).toHaveAttribute("src", src!);
  await expect(drawing.locator("img")).toHaveJSProperty("complete", true);
  expect(await drawing.locator("img").evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
  // Describe the class, since sister ships share a profile.
  await expect(drawing.locator("img")).toHaveAttribute("alt", /class ferry$/);

  // The status the rider tapped for comes first.
  const order = await card.evaluate((el) =>
    [...el.children].map((c) => c.getAttribute("data-testid") ?? c.tagName),
  );
  expect(order.indexOf("class-drawing")).toBeGreaterThan(order.indexOf("H2"));
});

test("a missing class drawing leaves no broken frame", async ({ page }) => {
  await interceptData(page);
  await page.route("**/fleet-art/*.svg", (r) => r.fulfill({ status: 404, body: "" }));
  await page.goto("/");
  await page.getByRole("button", { name: "Skip tour" }).click();
  await page.locator("[data-vessel][data-vessel-class]").first().dispatchEvent("click");
  await expect(page.getByTestId("vessel-card")).toBeVisible();
  await expect(page.getByTestId("class-drawing")).toHaveCount(0);
});

// Two first-visit regressions found by the 2026-08-17 new-user walk.
test("the consent banner never blocks the boat FAB", async ({ page }) => {
  await interceptData(page);
  await page.goto("/");
  await page.getByRole("button", { name: "Skip tour" }).click();
  await page.waitForTimeout(2500);
  // Banner visible (fresh visitor) AND the FAB still takes the tap. No
  // tight click timeout: an overlapping banner fails as "element
  // intercepts pointer events" at any timeout, which is the regression
  // this guards - a short deadline only adds load-flakiness on busy
  // runners.
  if (process.env.NEXT_PUBLIC_GA_ID) await expect(page.getByTestId("consent-banner")).toBeVisible();
  await page.locator('[class*="fab"]').first().click();
  await expect(page.getByTestId("nav-drawer").getByRole("link", { name: "Scenic crossing" })).toBeVisible();
});

test("map About goes straight to sources and support links", async ({ page }) => {
  await interceptData(page);
  await page.goto("/");
  await page.getByRole("button", { name: "Skip tour" }).click();
  const footer = page.getByTestId("construction-notice");
  await footer.getByRole("link", { name: /About/ }).click();
  await expect(page).toHaveURL(/\/about\/$/);
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(footer.getByRole("link")).toHaveCount(0);
  const main = page.getByRole("main");
  await expect(main).toContainText("Washington State Ferries");
  await expect(main).toContainText("National Weather Service");
  await expect(main).toContainText("AirNow");
  await expect(main.locator('a[href^="mailto:"]')).toBeVisible();
  const links = main.getByRole("navigation", { name: "About and support" });
  await expect(links.getByRole("link")).toHaveText(["Send feedback", "Privacy", "Terms"]);
  await expect(links.getByText("Privacy")).toHaveAttribute("href", "/privacy/");
  await expect(links.getByText("Terms")).toHaveAttribute("href", "/terms/");
  await page.goBack();
  await expect(page).toHaveURL("/");
  await expect(footer.getByRole("link", { name: /About/ })).toBeVisible();
});

test("the landing page hydrates without a React error", async ({ page }) => {
  // The masthead clock was baked at BUILD time into the static HTML, so
  // every real visitor hydrated against a stale time string and React
  // threw #418. The server now renders a placeholder the client swaps.
  await interceptData(page);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/");
  await page.getByRole("button", { name: "Skip tour" }).click();
  await page.waitForTimeout(3000);
  expect(errors.filter((m) => /418|hydrat/i.test(m))).toEqual([]);
  // And the clock is a real time, not the placeholder.
  await expect(page.locator("body")).not.toContainText("--:--");
});

test("the staleness banner speaks the DATA's clock, not the page's", async ({ page }) => {
  // Caught live during the 2026-08-19 WSDOT outage: the snapshot FILE
  // kept serving while its contents froze, and the banner tracked the
  // rider's load time - overstating freshness during the exact event
  // it exists for. A fresh page load over a 40-minute-old snapshot must
  // say the snapshot's time.
  const frozenAt = Date.now() - 40 * 60_000;
  const fleet = JSON.parse(fixture("fleet-frame-0.json"));
  fleet.generated_at = new Date(frozenAt).toISOString();
  await interceptData(page);
  await page.route("**/data/fleet.json", (r) =>
    r.fulfill({ body: JSON.stringify(fleet), contentType: "application/json" }),
  );
  await page.goto("/");
  await page.getByRole("button", { name: "Skip tour" }).click();

  const banner = page.locator('[class*="staleBanner"]');
  await expect(banner).toBeVisible({ timeout: 20_000 });
  const frozenClock = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Los_Angeles",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(frozenAt));
  await expect(banner).toContainText(frozenClock);
});

test("the drawer offers a keyboard alternative to overlapping ferry targets", async ({page}) => {
  await interceptData(page);
  await page.goto("/");
  await page.getByRole("button", { name: "Skip tour" }).click();
  const fab = page.getByTestId("boat-fab");
  await fab.click();
  await page.getByText("Find a ferry by name").click();
  const drawer = page.getByTestId("nav-drawer");
  await drawer.locator("details button").last().scrollIntoViewIfNeeded();
  await expect(drawer.getByRole("button", { name: "Close" })).toBeInViewport({ ratio: 1 });
  await drawer.locator("details button").first().click();
  await expect(page.getByRole("button", { name:"Close vessel details" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(page.getByTestId("vessel-card")).not.toBeVisible();
  await expect(fab).toBeFocused();
});
