import { test, expect } from "@playwright/test";

test.use({ viewport: { width: 320, height: 568 }, hasTouch: true });

test("Alerts distinguishes an outage from an empty feed and retries", async ({ page }) => {
  let offline = true;
  await page.route("**/data/alerts.json", (route) => offline
    ? route.fulfill({ status: 503, body: "" })
    : route.fulfill({ json: { v: 1, generated_at: new Date().toISOString(), watermark: "0:0", alerts: [] } }));
  await page.goto("/alerts/?view=active");
  await expect(page.getByTestId("all-alerts-empty")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Try again" })).toBeVisible();
  offline = false;
  await page.getByRole("button", { name: "Try again" }).tap();
  await expect(page.getByTestId("all-alerts-empty")).toBeVisible();
});

test("malformed bulletin can be retried even when route names are unavailable", async ({ page }) => {
  let malformed = true;
  await page.route("**/data/**", (route) => route.fulfill({ status: 503, body: "" }));
  await page.route("**/data/alerts.json", (route) => route.fulfill({ json: {
    v: 1, generated_at: new Date().toISOString(), watermark: "1:0",
    alerts: [{ id: 1, title: "Delay", body: malformed ? {} : "Late sailing",
      text: null, published: null, all_routes: false, route_ids: [987] }],
  } }));
  await page.goto("/alerts/?view=active");
  await expect(page.getByRole("alert").filter({ hasText: "load service alerts" })).toBeVisible();
  malformed = false;
  await page.getByRole("button", { name: "Try again" }).tap();
  await expect(page.getByTestId("all-alerts")).toContainText("route 987");
});

test("switching alert views keeps a prefilled crossing", async ({ page }) => {
  await page.goto("/alerts/?dep=7&arr=4");
  await expect(page.getByTestId("tab-all-alerts")).toHaveAttribute("aria-selected", "false");
  await page.getByRole("navigation", { name: "Quick links" }).getByText("Alerts").tap();
  await expect(page.getByRole("tab", { name: "Your alerts" })).toHaveAttribute("aria-selected", "true");
  await page.getByTestId("tab-all-alerts").tap();
  await expect(page.getByTestId("tab-all-alerts")).toHaveAttribute("aria-selected", "true");
  await page.getByRole("navigation", { name: "Quick links" }).getByText("Alerts").tap();
  await expect(page).toHaveURL(/view=active/);
  await expect(page).toHaveURL(/dep=7&arr=4/);
  await page.getByRole("tab", { name: "Your alerts" }).tap();
  await expect(page).toHaveURL(/dep=7&arr=4$/);
});

test("public alerts filter shared notices once, including systemwide and island searches", async ({ page }) => {
  await page.route("**/data/pairs/index.json", (route) => route.fulfill({
    path: "public/dev-fixtures/pairs-index.json", contentType: "application/json",
  }));
  const bulletin = (id: number, title: string, route_ids: number[]) => ({
    id, title, route_ids, all_routes: !route_ids.length, published: null, text: null, body: null,
  });
  await page.route("**/data/alerts.json", (route) => route.fulfill({ json: {
    v: 1, generated_at: new Date().toISOString(), watermark: "4:0",
    alerts: [
      bulletin(1, "Winter timetable", []),
      { ...bulletin(2, "Terminal work", [3, 5, 3]), body: "Elevator closed" },
      bulletin(3, "Island delays", [9]),
      bulletin(4, "Loading update", [3]),
    ],
  } }));
  await page.goto("/alerts/");
  await expect(page.getByTestId("tab-all-alerts")).toHaveAttribute("aria-selected", "true");
  const route = page.getByRole("button", { name: /^Filter by route/ });
  const search = page.getByRole("searchbox");
  await expect(page.getByRole("heading", { name: "Multiple routes" })).toBeVisible();
  await route.tap();
  const menu = page.getByRole("dialog", { name: "Filter by route" });
  await expect(menu.getByRole("button", { name: "All routes" })).toBeFocused();
  await menu.getByRole("button", { name: "Bremerton ↔ Seattle" }).tap();
  await expect(menu).toBeHidden();
  await expect(route).toContainText("Bremerton ↔ Seattle");
  await route.tap();
  await expect(menu.getByRole("button", { name: "Bremerton ↔ Seattle", pressed: true })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(route).toBeFocused();
  await expect(page.getByRole("status").filter({ hasText: "3 alerts" })).toBeVisible();
  await expect(page.getByText("Winter timetable")).toBeVisible();
  await expect(page.getByText("Island delays")).toHaveCount(0);
  await expect(page.getByText("Elevator closed")).toBeHidden();
  await search.fill("elevator");
  await page.getByText("Terminal work").tap();
  await expect(page.getByText("Elevator closed")).toBeVisible();
  await search.fill("orcas");
  await expect(page.getByText("No alerts match these filters.")).toBeVisible();
  await page.getByRole("button", { name: "Clear filters" }).tap();
  await search.fill("orcas");
  await expect(page.getByText("Island delays")).toBeVisible();
  await search.fill("");
  await route.tap();
  await menu.getByRole("button", { name: "Systemwide only" }).tap();
  await expect(page.getByText("Winter timetable")).toBeVisible();
  await expect(page.getByText("Terminal work")).toHaveCount(0);
  await page.getByTestId("tab-all-alerts").press("ArrowLeft");
  await expect(page.getByTestId("tab-mine-alerts")).toBeFocused();
});

test("missing WSF route names and IDs preserve notice coverage", async ({ page }) => {
  await page.route("**/data/pairs/index.json", (route) => route.fulfill({
    path: "public/dev-fixtures/pairs-index.json", contentType: "application/json",
  }));
  const common = { published: null, text: null, body: null, all_routes: false };
  await page.route("**/data/alerts.json", (route) => route.fulfill({ json: {
    v: 1, generated_at: new Date().toISOString(), watermark: "2:0",
    alerts: [
      { ...common, id: 1, title: "General update", route_ids: [] },
      { ...common, id: 2, title: "Dock repair", route_ids: [3, 99, 99] },
    ],
  } }));
  await page.goto("/alerts/?view=active");
  const picker = page.getByRole("button", { name: /^Filter by route/ });
  await picker.click();
  const choices = page.getByRole("dialog", { name: "Filter by route" });
  await expect(choices.getByText("Bremerton ↔ Seattle")).toHaveCount(1);
  await expect.soft(page.getByRole("region", { name: "Multiple routes" })).toContainText("Dock repair");
  await choices.getByRole("button", { name: "Bremerton ↔ Seattle" }).click();
  await expect.soft(page.getByText("General update")).toBeVisible();
  await picker.click();
  await choices.getByRole("button", { name: "WSF route 99" }).click();
  await expect(page.getByText("Dock repair")).toBeVisible();
  await expect(page.getByText("General update")).toBeVisible();
});
