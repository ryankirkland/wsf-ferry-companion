import { expect, test, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";
import path from "node:path";

// Route filter (docs/features/realtime-map.md): checkboxes hide a
// route's boats and exclusive terminals; the choice persists per device.

const fixture = (name: string) =>
  readFileSync(path.resolve(process.cwd(), "public/dev-fixtures", name), "utf8");

const json = (body: unknown) => ({
  body: JSON.stringify(body),
  contentType: "application/json",
  headers: { "access-control-allow-origin": "*" },
});

const fleetFix = JSON.parse(fixture("fleet-frame-0.json")) as {
  vessels: { id: number; routes: string[]; state: string }[];
};
const sanJuanBoat = fleetFix.vessels.find((v) => v.routes.join() === "ana-sj")!;
const bremertonBoat = fleetFix.vessels.find((v) => v.routes.includes("sea-br"))!;

async function openMap(page: Page) {
  const fleet = JSON.parse(fixture("fleet-frame-0.json"));
  fleet.generated_at = new Date().toISOString();
  await page.route("**/data/fleet.json", (r) => r.fulfill(json(fleet)));
  await page.route("**/data/vessels.json", (r) =>
    r.fulfill({ body: fixture("vessels.json"), contentType: "application/json" }),
  );
  await page.route("**/data/terminals.json", (r) =>
    r.fulfill({ body: fixture("terminals.json"), contentType: "application/json" }),
  );
  await page.route("**/data/pairs/index.json", (r) =>
    r.fulfill({ body: fixture("pairs-index.json"), contentType: "application/json" }),
  );
  await page.route("**/fleet-art/*.svg", (r) => r.fulfill({ status: 404, body: "" }));
  // First-visit notice cards sit over the bottom-left control column
  // until dismissed - these specs model a user past that.
  await page.addInitScript(() => {
    localStorage.setItem("wsf_analytics_optout", "1");
    localStorage.setItem("fs.data-notice-seen:v1", "1");
  });
  await page.goto("/");
  await page.getByRole("button", { name: "Skip tour" }).click();
  await page.waitForSelector("[data-vessel] .boat svg");
  await page.waitForSelector('[data-terminal="1"]', { state: "attached" });
}

test("unchecking a route hides its boats and exclusive terminals; persists", async ({ page }) => {
  await openMap(page);

  const sjBoat = page.locator(`[data-vessel="${sanJuanBoat.id}"]`);
  const brBoat = page.locator(`[data-vessel="${bremertonBoat.id}"]`);
  const anacortes = page.locator('[data-terminal="1"]');
  await expect(sjBoat).toHaveCount(1);

  await page.getByRole("button", { name: "Routes", exact: true }).click();
  await page.getByRole("checkbox", { name: "Anacortes - San Juans" }).uncheck();

  await expect(sjBoat).not.toBeVisible();
  await expect(brBoat).toBeVisible();
  await expect(anacortes).not.toBeVisible();
  // Seattle serves two routes; hiding one never hides the terminal.
  await expect(page.locator('[data-terminal="7"]')).toBeVisible();

  // The preference survives a reload. (Wait on a VISIBLE boat - the
  // first [data-vessel] in DOM order may be a correctly-hidden one.)
  await page.reload();
  await page.waitForSelector(`[data-vessel="${bremertonBoat.id}"] .boat svg`);
  await page.waitForSelector('[data-terminal="1"]', { state: "attached" });
  await expect(page.locator(`[data-vessel="${sanJuanBoat.id}"]`)).not.toBeVisible();
  // The circle carries a visible-routes badge while filtering.
  await expect(page.getByTestId("route-count")).toHaveText("7");

  // Show all restores everything.
  await page.getByRole("button", { name: "Routes", exact: true }).click();
  await page.getByRole("button", { name: "Show all routes" }).click();
  await expect(page.locator(`[data-vessel="${sanJuanBoat.id}"]`)).toBeVisible();
  await expect(page.locator('[data-terminal="1"]')).toBeVisible();
});

test("out-of-service boats get their own toggle; persists", async ({ page }) => {
  await openMap(page);

  // Sealth (28) is tied up: insvc false, no routes - unreachable by the
  // route checkboxes, which is exactly why the toggle exists.
  const oosBoat = page.locator('[data-vessel="28"]');
  await expect(oosBoat).toBeVisible();

  await page.getByRole("button", { name: "Routes", exact: true }).click();
  await page.getByRole("checkbox", { name: "Out-of-service boats" }).uncheck();

  await expect(oosBoat).not.toBeVisible();
  // In-service boats are untouched.
  await expect(page.locator(`[data-vessel="${bremertonBoat.id}"]`)).toBeVisible();

  await page.reload();
  await page.waitForSelector(`[data-vessel="${bremertonBoat.id}"] .boat svg`);
  await expect(page.locator('[data-vessel="28"]')).not.toBeVisible();

  await page.getByRole("button", { name: "Routes", exact: true }).click();
  await page.getByRole("checkbox", { name: "Out-of-service boats" }).check();
  await expect(page.locator('[data-vessel="28"]')).toBeVisible();
});

test("the opened panel wins over first-visit notice cards", async ({ page }) => {
  // NO seen-flag seeding: this is the true first visit, notices up. On
  // phones the panel card and the consent banner share screen space -
  // a control the user just tapped must take the tap (the third
  // instance of the overlay-eats-control class: FAB, Subscribe, this).
  const fleet = JSON.parse(fixture("fleet-frame-0.json"));
  fleet.generated_at = new Date().toISOString();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.route("**/data/fleet.json", (r) => r.fulfill(json(fleet)));
  await page.route("**/data/vessels.json", (r) =>
    r.fulfill({ body: fixture("vessels.json"), contentType: "application/json" }),
  );
  await page.route("**/data/terminals.json", (r) =>
    r.fulfill({ body: fixture("terminals.json"), contentType: "application/json" }),
  );
  await page.route("**/data/pairs/index.json", (r) =>
    r.fulfill({ body: fixture("pairs-index.json"), contentType: "application/json" }),
  );
  await page.route("**/fleet-art/*.svg", (r) => r.fulfill({ status: 404, body: "" }));
  await page.goto("/");
  await page.getByRole("button", { name: "Skip tour" }).click();
  await page.waitForSelector("[data-vessel] .boat svg");
  if (process.env.NEXT_PUBLIC_GA_ID) await expect(page.getByTestId("consent-banner")).toBeVisible();

  await page.getByRole("button", { name: "Routes", exact: true }).click();
  await page.getByRole("checkbox", { name: "Out-of-service boats" }).uncheck({ timeout: 5000 });
  await expect(page.locator('[data-vessel="28"]')).not.toBeVisible();
});

test("the closed circle sits on the FAB's plane; the open card beats the notices", async ({
  page,
}) => {
  /* Two regressions in one guard. The circle sat at z 60 for two days and
     floated over an open vessel card - the card is at 31 precisely so an
     open bottom sheet covers the chrome beneath it. But the OPEN checklist
     genuinely must beat the first-visit notice stack (50), or its lower
     rows are untappable on a phone. */
  await openMap(page);

  const z = (sel: string) =>
    page.locator(sel).first().evaluate((el) => getComputedStyle(el).zIndex);

  const closed = await z('[data-testid="route-panel"]');
  const fab = await z('[class*="fab"]');
  expect(closed, "the closed circle must share the boat FAB's plane").toBe(fab);

  await page.getByRole("button", { name: "Routes", exact: true }).click();
  const opened = Number(await z('[data-testid="route-panel"]'));
  expect(opened, "the open checklist must clear the notice stack").toBeGreaterThan(50);

  // ...and an open vessel card must cover the closed circle. This is the
  // bug as reported: the green circle drawn over the card's class artwork.
  await page.mouse.click(5, 5); // dismiss the checklist
  const target = await page.evaluate(() => {
    // DOM-order .first() may be off-viewport, and a moored companion sits
    // under another hull - take one that receives its own centre point.
    for (const el of document.querySelectorAll<HTMLElement>("[data-vessel]")) {
      const r = el.getBoundingClientRect();
      const cx = r.left + r.width / 2;
      const cy = r.top + r.height / 2;
      if (cx < 40 || cy < 130 || cx > innerWidth - 40 || cy > innerHeight - 170) continue;
      const hit = document.elementFromPoint(cx, cy);
      if (hit && el.contains(hit)) return { cx, cy };
    }
    return null;
  });
  expect(target, "no clickable vessel on screen").not.toBeNull();
  await page.mouse.click(target!.cx, target!.cy);

  const card = page.locator('[data-testid="vessel-card"]');
  await expect(card).toBeVisible();
  expect(
    Number(await z('[data-testid="vessel-card"]')),
    "an open card must cover the route circle, not sit under it",
  ).toBeGreaterThan(Number(closed));
});

async function tourTomorrow(page: Page, length: number) {
  await openMap(page);
  await page.route("**/data/pairs/4-7/*.json", (r) => {
    const date = new URL(r.request().url()).pathname.split("/").pop()!.slice(0, 10);
    const first = Date.parse(date + "T04:40:00-08:00");
    return r.fulfill(json({
      v: 1, pair: { dep: 4, arr: 7 }, service_date: date, adjustments: [], crossing_min: 60,
      sailings: Array.from({ length }, (_, i) => {
        const depart_ms = first + i * 3600000;
        return { depart_ms, depart: new Date(depart_ms).toISOString(), vessel_id: 5,
          vessel: "Chimacum", notes: [], loading_rule: 3 };
      }),
    }));
  });
  await page.getByTestId("boat-fab").click();
  await page.getByRole("button", { name: "Quick tour" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("button", { name: /^From / }).click();
  await dialog.getByRole("button", { name: "Bremerton", exact: true }).click();
  await dialog.getByRole("button", { name: /^To / }).click();
  await dialog.getByRole("button", { name: "Seattle", exact: true }).click();
  await dialog.getByRole("button", { name: "Next sailings" }).click();
  const tour = page.getByRole("region", { name: "Guided tour" });
  const step = (name: string) => tour.getByRole("button", { name: new RegExp(name) }).click();
  await page.getByRole("button", { name: "Driving" }).click();
  await page.getByTestId("travel-date").click();
  await page.getByRole("button", { name: /^Tomorrow,/ }).click();
  await expect(tour).toHaveAttribute("data-target", "departure");
  return { tour, step };
}

test("a single departure stays highlighted and missing route data skips the filter lesson", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const { tour, step } = await tourTomorrow(page, 1);
  await expect(tour).toContainText("full schedule");
  await expect(page.locator("[data-guide-ring]")).toBeVisible();
  await page.route("**/data/pairs/index.json", r => r.fulfill({ status: 503 }));
  await page.route("**/data/alerts.json", r => r.fulfill(json({
    v: 1, generated_at: new Date().toISOString(), watermark: "4:0",
    alerts: [{ id: 1, title: "Service change", route_ids: [], all_routes: true, published: null, text: null, body: null }],
  })));
  await step("Live map");
  await page.locator('[data-guide="service"]').click();
  await expect(page.getByTestId("all-alerts")).toBeVisible();
  await expect(tour).toHaveAttribute("data-target", "mine");
  await page.locator('[data-guide="alerts"]').click();
  await page.getByRole("button", { name: "Systemwide only" }).click();
  await expect(tour).not.toContainText("Review your notices");
});

test("closing a ferry without live 3D points to Alerts instead of the same boat", async ({ page }) => {
  const { tour, step } = await tourTomorrow(page, 1);
  const fleet = JSON.parse(fixture("fleet-frame-0.json"));
  fleet.generated_at = new Date().toISOString();
  for (const vessel of fleet.vessels) vessel.name = "Unmodeled ferry";
  await page.route("**/data/fleet.json", r => r.fulfill(json(fleet)));
  await step("Live map");
  await page.locator('[data-guide="map"]').click();
  await page.locator('[data-guide="sailings"]').click();
  await page.locator('[data-guide="closeBoat"]').click();
  await page.locator('[data-guide="routes"]').click();
  await page.locator('[data-guide="only"]').click();
  await expect(tour).toContainText("highlighted ferry");
  await page.locator(`[data-vessel="${bremertonBoat.id}"]`).click();
  await expect(tour).toContainText("Live 3D unavailable");
  await page.locator('[data-guide="closeBoat"]').click();
  await expect(tour).toHaveAttribute("data-target", "service");
  await page.locator('[data-guide="service"]').click();
  await expect(tour).toHaveAttribute("data-tour", "alerts");
});

test("Show only previews the chosen boats until the rider leaves the tour", async ({ page }) => {
  const { tour, step } = await tourTomorrow(page, 12);
  await expect(tour.getByRole("button", { name: /Live map/ })).toHaveCount(0);
  await step("Scroll to last sailing");
  await expect(tour).toContainText("full schedule");
  await step("Live map");
  const marker = page.locator('[data-testid="map-container"] [data-vessel][data-guide="map"]');
  await expect(marker).toBeInViewport();
  await expect(marker).toHaveAttribute("data-vessel", String(fleetFix.vessels.find(v =>
    v.routes.includes("sea-br") && v.state === "underway")!.id));
  await expect(tour).toContainText("Drag to move");
  const guide = page.locator("[data-gesture]");
  await expect(guide).toHaveAttribute("data-gesture", "drag");
  await expect(guide.locator("svg")).toHaveCount(1);
  await expect(guide).toHaveCSS("pointer-events", "none");
  await expect(guide).toBeInViewport({ ratio: 1 });
  await expect(tour.locator("[data-gesture]")).toHaveCount(0);
  await page.mouse.move(530, 240);
  await page.mouse.down();
  await page.mouse.move(570, 265, { steps: 5 });
  await page.mouse.up();
  await expect(tour).toContainText("zoom in");
  await expect(guide).toHaveAttribute("data-gesture", "in");
  await expect(guide.locator("svg")).toHaveCount(2);
  await page.mouse.wheel(0, -120);
  await expect(tour).toContainText("zoom out");
  await expect(guide).toHaveAttribute("data-gesture", "out");
  await page.mouse.wheel(0, 120);
  await expect(tour).toContainText("highlighted ferry");
  await expect(guide).toHaveCount(0);
  await expect.poll(() => marker.evaluate(el => {
    const ring = document.querySelector("[data-guide-ring]")?.getBoundingClientRect();
    const boat = el.getBoundingClientRect();
    return ring && ring.height >= 44 && Math.abs(ring.x + ring.width / 2 - boat.x - boat.width / 2) < 2;
  })).toBe(true);
  const original = page.viewportSize()!;
  for (const [width, height] of [[568, 320], [667, 375]] as const) {
    await page.setViewportSize({ width, height });
    await expect(tour).toHaveAttribute("data-side", /^(left|right)$/);
    await marker.click({ trial: true });
  }
  await page.mouse.move(500, 290);
  await page.mouse.down();
  await page.mouse.move(500, 15, { steps: 10 });
  await page.mouse.up();
  await expect(marker).toBeInViewport();
  await expect(page.locator("[data-guide-ring]")).toBeVisible();
  await page.setViewportSize({ width: 390, height: 844 });
  // The drawing makes the card taller than a landscape phone.
  await page.unroute("**/fleet-art/*.svg");
  await marker.click();
  const details = page.getByTestId("vessel-card");
  await expect(details).toBeVisible();
  await expect(tour).toHaveAttribute("data-target", "sailings");
  const toggle = details.getByRole("button", { name: /Next sailings/ });
  for (const [width, height] of [[1280, 800], [390, 844], [568, 320]] as const) {
    await page.setViewportSize({ width, height });
    await expect.poll(() => toggle.evaluate(button => {
      const bounds = button.getBoundingClientRect();
      const ring = document.querySelector("[data-guide-ring]")!.getBoundingClientRect();
      return ring.height > 0 && Math.abs(ring.top + 4 - bounds.top) < 1 &&
        button.contains(document.elementFromPoint(bounds.left + bounds.width / 2, bounds.bottom - 3));
    })).toBe(true);
    await expect(page.locator("[data-guide-ring]")).toBeVisible();
  }
  await toggle.click();
  await page.setViewportSize(original);
  await expect(tour).toHaveAttribute("data-target", "closeBoat");
  await page.getByRole("button", { name: "Close vessel details" }).click();
  await expect(marker).toHaveCount(0);
  await page.getByRole("button", { name: "Routes", exact: true }).click();
  await page.getByRole("button", { name: /Show only Seattle - Bremerton/ }).click();
  const boat = (id: number) => page.locator(`[data-vessel="${id}"]`);
  const unassigned = fleetFix.vessels.find(v => !v.routes.length)!;
  await expect(boat(bremertonBoat.id)).toBeVisible();
  await expect(boat(sanJuanBoat.id)).toBeHidden();
  await expect(boat(unassigned.id)).toBeHidden();
  await expect(tour).toContainText("Only Seattle - Bremerton");
  await expect(details).toHaveCount(0);
  await page.setViewportSize({ width: 667, height: 375 });
  await boat(bremertonBoat.id).click();
  await expect(details).toBeVisible();
  await expect(tour).toHaveAttribute("data-target", "follow");
  await page.getByRole("button", { name: "Close vessel details" }).click();
  await step("End tour");
  await expect(boat(unassigned.id)).toBeVisible();
  await expect(boat(sanJuanBoat.id)).toBeHidden();
});

test("the tour opens a bulletin and its bell keeps the selected direction", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const { tour, step } = await tourTomorrow(page, 1);
  await page.route("**/data/alerts.json", r => r.fulfill(json({
    v: 1, generated_at: new Date().toISOString(), watermark: "4:0",
    alerts: [{ id: 1, title: "Service update", route_ids: [3], all_routes: false, published: null, text: null, body: "Winter timetable" }],
  })));
  await step("Live map");
  await page.locator('[data-guide="service"]').click();
  await page.getByRole("button", { name: /^Filter by route/ }).click();
  await page.locator("[data-preferred]").click();
  await expect(tour).toHaveAttribute("data-target", "notice");
  await page.getByText("Service update").click();
  await expect(page.getByText("Winter timetable")).toBeVisible();
  await expect(tour).toHaveAttribute("data-target", "subscribe");
  await page.getByRole("button", { name: /Sign up for alerts about Service update/ }).click();
  await expect(page.getByTestId("signed-out")).toContainText("Bremerton → Seattle");
  await expect(tour).toHaveAttribute("data-target", "home");
  await page.locator('[data-guide="home"]').click();
  await expect(tour).toHaveCount(0);
  await expect(page.getByTestId("map-container")).toBeVisible();
});

test("route help works by hover and keyboard without changing the filter", async ({ page }) => {
  await openMap(page);
  const routes = page.getByRole("button", { name: "Routes", exact: true });
  await routes.click();
  await expect(page.getByRole("heading", { name: "Select visible routes" })).toBeVisible();
  const info = page.getByRole("button", { name: "About route visibility" });
  const tip = page.getByRole("tooltip");
  await expect(tip).toBeHidden();
  await info.hover();
  await expect(tip).toContainText("Unchecked routes are hidden");
  await expect(tip).toContainText("passenger trips");
  await info.click();
  await expect(tip).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(tip).toBeHidden();
  await routes.hover();
  await routes.focus();
  await page.keyboard.press("Tab");
  await expect(info).toBeFocused();
  await expect(tip).toBeVisible();
  await page.keyboard.press("Tab");
  await expect(tip).toBeHidden();
  await expect(page.getByRole("checkbox", { name: "Out-of-service boats" })).toBeChecked();
});

test.describe("phone route help", () => {
  test.use({ hasTouch: true, viewport: { width: 568, height: 320 } });
  test("help fits landscape, toggles on tap and respects reduced motion", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await openMap(page);
    await page.getByRole("button", { name: "Routes", exact: true }).tap();
    const info = page.getByRole("button", { name: "About route visibility" });
    await info.tap();
    await expect(page.getByRole("tooltip")).toBeInViewport({ ratio: 1 });
    await info.tap();
    await expect(page.getByRole("tooltip")).toBeHidden();
    await expect(page.getByRole("group", { name: "Show routes" })).toHaveCSS("transition-duration", "0s");
    await expect(page.locator("[data-vessel] .boat").first()).toHaveCSS("animation-name", "none");
  });
});

test("restoring a route animates only the returning boats", async ({ page }) => {
  await openMap(page);
  await page.getByRole("button", { name: "Routes", exact: true }).click();
  const route = page.getByRole("checkbox", { name: "Anacortes - San Juans" });
  await route.uncheck();
  const boat = page.locator(`[data-vessel="${sanJuanBoat.id}"] .boat`);
  await expect(boat).toBeHidden();
  await boat.evaluate(el => el.addEventListener("animationstart", () => el.setAttribute("data-arrived", "yes")));
  await route.check();
  await expect(boat).toHaveAttribute("data-arrived", "yes");
  await expect(boat).toHaveCSS("opacity", "1");
});

test("the checklist expands from and returns to the Routes circle", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openMap(page);
  const routes = page.getByRole("button", { name: "Routes", exact: true });
  const panel = page.getByTestId("route-panel").locator('[role="group"]').first();
  await panel.evaluate(el => el.addEventListener("transitionrun", event => {
    if ((event as TransitionEvent).propertyName === "transform") {
      el.setAttribute("data-motion", el.hasAttribute("inert") ? "closing" : "opening");
    }
  }));
  await routes.click();
  await expect(panel).toHaveAttribute("data-motion", "opening");
  await expect(panel).toHaveCSS("transform", "none");
  await routes.click();
  await expect(panel).toHaveAttribute("inert", "");
  await expect(panel).toHaveAttribute("data-motion", "closing");
  await expect(panel).toHaveCSS("visibility", "hidden");
  const center = await routes.evaluate(button => {
    const rect = button.getBoundingClientRect();
    return [rect.x + rect.width / 2, rect.y + rect.height / 2];
  });
  const point = await panel.evaluate(el => {
    const rect = el.getBoundingClientRect();
    return [rect.x, rect.y];
  });
  expect(point[0]).toBeCloseTo(center[0]!, 1);
  expect(point[1]).toBeCloseTo(center[1]!, 1);
});
