import { expect, test } from "@playwright/test";

test("back-button to map after drawer navigation", async ({ page }) => {
  await page.route("**/data/**", (r) => r.fulfill({ status: 404, body: "" }));
  await page.goto("/");
  await page.getByRole("button", { name: "Skip tour" }).click();
  await page.getByTestId("boat-fab").click();          // open drawer
  await page.getByTestId("nav-drawer").getByRole("link", { name: "About Sound Ferries" }).click(); // navigate away with drawer open
  await expect(page).toHaveURL(/about/);
  await page.goBack();                                  // browser back
  await expect(page).toHaveURL(/\/$/);
  const fab = page.getByTestId("boat-fab");
  await expect(fab).toBeVisible({ timeout: 5000 });
  const drawer = page.getByTestId("nav-drawer");
  await expect(drawer).not.toBeVisible(); // drawer should not be stuck open
  const backdropCount = await page.locator("[class*='backdrop']").count();
  expect(backdropCount).toBe(0);
});

test("trip page wordmark back to map", async ({ page }) => {
  await page.route("**/data/**", (r) => r.fulfill({ status: 404, body: "" }));
  await page.goto("/trip/seattle-bainbridge-island/");
  await page.getByRole("link", { name: "Sound Ferries", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Sound Ferries", exact: true })).toBeVisible();
  await expect(page.getByTestId("boat-fab")).toBeVisible({ timeout: 5000 });
});

test("trip vessel chip deep-links to a selected boat on the map", async ({ page }) => {
  const { readFileSync } = await import("node:fs");
  const path = await import("node:path");
  const fx = (n: string) => readFileSync(path.resolve(process.cwd(), "public/dev-fixtures", n), "utf8");
  const fleet = JSON.parse(fx("fleet-frame-0.json"));
  fleet.generated_at = new Date().toISOString();
  await page.route("**/data/fleet.json", (r) => r.fulfill({ json: fleet }));
  await page.route("**/data/vessels.json", (r) =>
    r.fulfill({ body: fx("vessels.json"), contentType: "application/json" }),
  );
  const target = fleet.vessels.find((v: { state: string }) => v.state === "underway");
  await page.goto(`/?vessel=${target.id}`);
  const card = page.getByTestId("vessel-card");
  await expect(card).toBeVisible({ timeout: 20_000 });
  await expect(card).toContainText(target.name);
  // And the card is not a dead end: "Next sailings" expands the schedule
  // inline rather than navigating away (see vessel-schedule.spec.ts).
  await expect(card.getByRole("button", { name: /Next sailings/ })).toBeVisible();
  await expect(page).toHaveURL(/\/\?vessel=/); // still on the map, no navigation
});

test("drawer offers sign-in to a signed-out visitor", async ({ page }) => {
  const { readFileSync } = await import("node:fs");
  const path = await import("node:path");
  const fx = (n: string) => readFileSync(path.resolve(process.cwd(), "public/dev-fixtures", n), "utf8");
  const fleet = JSON.parse(fx("fleet-frame-0.json"));
  fleet.generated_at = new Date().toISOString();
  await page.route("**/data/fleet.json", (r) => r.fulfill({ json: fleet }));
  await page.route("**/data/vessels.json", (r) =>
    r.fulfill({ body: fx("vessels.json"), contentType: "application/json" }),
  );
  await page.goto("/");
  await page.getByRole("button", { name: "Skip tour" }).click();
  await page.getByTestId("boat-fab").click();
  const drawer = page.getByTestId("nav-drawer");
  await expect(drawer.getByRole("link", { name: /Sign in/ })).toHaveAttribute(
    "href",
    /\/account\/?\?next=/,
  );
});

test("More carries map lighting to Ambient and Scenic, while live uses Pacific time", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.clock.setFixedTime(new Date("2026-12-31T12:00:00-08:00"));
  await page.route("**/data/**", r => r.fulfill({ status: 404, body: "" }));
  await page.addInitScript(() => {
    const get = HTMLCanvasElement.prototype.getContext;
    // Exercise the illustrated fallback without starting a second WebGL scene.
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, ...args: Parameters<typeof get>) {
      if (location.pathname.startsWith("/crossing")) return null;
      return get.apply(this, args);
    } as typeof get;
  });
  await page.goto("/");
  await page.getByRole("button", { name: "Skip tour" }).click();
  await page.getByRole("button", { name: "Map appearance" }).click();
  await page.getByRole("button", { name: "night" }).click();
  const more = page.getByTestId("boat-fab");
  const drawer = page.getByTestId("nav-drawer");
  const root = page.locator("html");
  await more.click();
  await expect(drawer.locator('a[href^="/stats"]')).toHaveCount(0);
  const mcp = drawer.getByRole("link", { name: "Sound Ferries MCP" });
  await expect(mcp).toBeVisible();
  expect(await mcp.evaluate(a => a.clientWidth)).toBe(await drawer.evaluate(d => d.clientWidth));
  await drawer.getByText("Ambient mode").click();
  await expect(page.getByTestId("ambient-exit")).toBeVisible();
  await expect(root).toHaveAttribute("data-mode", "night");
  await page.getByTestId("ambient-exit").click();
  await more.click();
  await drawer.getByText("Scenic crossing").click();
  await page.getByRole("button", { name: "Open crossing controls" }).click();
  const lighting = page.getByLabel("Lighting");
  await expect(lighting).toHaveValue("night");
  await expect(root).toHaveAttribute("data-mode", "night");
  await page.getByRole("button", { name: "Follow live" }).click();
  await expect(lighting).toHaveValue("auto");
  await expect(root).toHaveAttribute("data-mode", "day");
  await lighting.selectOption("dusk");
  await expect(root).toHaveAttribute("data-mode", "dusk");
  await page.getByRole("button", { name: "Close crossing controls" }).click();
  await page.getByRole("link", { name: "Map", exact: true }).click();
  await expect(page.getByRole("button", { name: "Map appearance" })).toBeVisible();
  await expect(root).toHaveAttribute("data-mode", "night");
});
