import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("fs.tour-seen:v1", "1");
    localStorage.setItem("wsf_analytics_optout", "1");
  });
  const at = Math.floor(Date.now() / 1000);
  await page.route("**/data/**", r => r.fulfill({ status: 503 }));
  await page.route("**/data/fleet.json", r => r.fulfill({ json: {
    ...JSON.parse(readFileSync("public/dev-fixtures/fleet-frame-0.json", "utf8")),
    generated_at: new Date().toISOString(),
  } }));
  await page.route("**/data/kitsap/fleet.json", r => r.fulfill({ json: {
    v: 1, asOf: at, positions: [
      { boat: "commander", lat: 47.561451, lon: -122.622818, at, speed_kn: 0, route: null },
      { boat: "lady-swift", lat: 47.561771, lon: -122.623245, at, speed_kn: 0, route: null },
      { boat: "enetai", lat: 47.55, lon: -122.405, at, speed_kn: 31, bearing: 235, route: "405" },
    ],
  } }));
});

test("Fast Ferries are selectable and independent of WSF filters", async ({ page }) => {
  await page.setViewportSize({width:390,height:844});
  await page.goto("/");
  const fast = page.locator('[data-operator="kitsap"]');
  await expect(fast).toHaveCount(3);
  await page.getByLabel("View ferry Commander", {exact:true}).click();
  const card = page.getByTestId("vessel-card");
  await expect(card).toContainText("No route reported");
  await expect(card).toContainText("128 ft long");
  await page.getByLabel("Close vessel details").click();
  await page.getByLabel("View ferry Lady Swift", {exact:true}).click();
  await expect(card).toContainText("27 ft beam");
  await page.getByLabel("Close vessel details").click();
  const moving = page.getByLabel("View ferry Enetai", {exact:true});
  await expect(moving).toHaveClass(/flip/);
  await moving.click();
  await expect(card).toContainText("Seattle → Southworth");
  await expect(card.getByRole("link")).toHaveAttribute("href","/trip/seattle-southworth/?mode=walk");
  await page.getByLabel("Close vessel details").click();
  await page.getByRole("button", {name:"Routes", exact:true}).click();
  await page.getByLabel("Kitsap Fast Ferries").uncheck();
  await expect(moving).not.toBeVisible();
  await page.goto("/ambient/");
  await expect(fast).toHaveCount(3);
  await expect(moving).not.toBeVisible();
});

test("deep link works even without WSF", async ({ page }) => {
  await page.route("**/data/fleet.json", r => r.fulfill({status:503}));
  await page.goto("/?vessel=-403");
  await expect(page.getByTestId("vessel-card")).toContainText("Lady Swift");
  await expect(page.getByTestId("class-drawing").locator("img")).toHaveAttribute("src","/kitsap/reliance.svg");
});

test("a mixed route keeps passenger mode through Swap until an explicit choice", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("fs.rider-mode:v1", "drive"));
  await page.goto("/trip/bremerton-seattle/?mode=walk");
  const walk = page.getByRole("button", {name: "Walking on"});
  await expect(walk).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("link", {name: /Swap/}).click();
  await expect(page).toHaveURL(/seattle-bremerton\/?\?mode=walk/);
  await expect(walk).toHaveAttribute("aria-pressed", "true");
  expect(await page.evaluate(() => localStorage.getItem("fs.rider-mode:v1"))).toBe("drive");
  await page.getByRole("button", {name: "Driving"}).click();
  await expect(page).not.toHaveURL(/mode=walk/);
  await page.reload();
  await expect(walk).toHaveAttribute("aria-pressed", "false");
});
