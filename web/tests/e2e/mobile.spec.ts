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
  await expect(page.getByTestId("tab-all-alerts")).toHaveAttribute("aria-selected", "true");
  await expect(page).toHaveURL(/view=active/);
  await expect(page).toHaveURL(/dep=7&arr=4/);
  await page.getByRole("tab", { name: "Your alerts" }).tap();
  await expect(page).toHaveURL(/dep=7&arr=4$/);
});
