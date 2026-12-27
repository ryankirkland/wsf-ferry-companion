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
