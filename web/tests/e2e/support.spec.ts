import { expect, test } from "@playwright/test";
import { seedSession } from "./session";

test.use({ viewport: { width: 320, height: 640 } });

test("a rider can report a sailing without sharing query parameters or an email", async ({ page }) => {
  await page.route("**/data/**", r => r.fulfill({status:503}));
  await page.route("**/v1/feedback", r => r.fulfill({status:202,json:{}}));
  await page.goto("/trip/seattle-bremerton/?date=2026-12-31#private");
  await page.getByTestId("construction-notice").getByText("Feedback").click();
  await page.getByLabel("What’s this about?").selectOption("Bug");
  await page.getByLabel("Message", {exact:true}).fill("Test message");
  const request = page.waitForRequest("**/v1/feedback");
  await page.getByRole("button", {name:"Send message"}).click();
  expect((await request).postDataJSON()).toEqual({
    topic:"Bug", email:"", website:"", message:"Test message", page:"/trip/seattle-bremerton/"
  });
  await expect(page.getByText("Thanks for helping", {exact:false})).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});

test("account deletion requires password and confirmation", async ({page}) => {
  await seedSession(page);
  await page.goto("/account/");
  await page.getByText("Delete account", {exact:true}).click();
  const button = page.getByRole("button", {name:"Permanently delete my account"});
  await button.click();
  await expect(page.getByLabel("Confirm your password")).toBeFocused();
  await page.getByLabel("Confirm your password").fill("test");
  await button.click();
  await expect(page.getByRole("checkbox")).toBeFocused();
});

test("public information pages have canonical URLs and a domain contact", async ({ request }) => {
  for (const path of ["/about/", "/privacy/", "/terms/", "/feedback/"]) {
    const html = await (await request.get(path)).text();
    expect(html).toContain("https://soundferries.com" + path);
    expect(html).toContain("mailto:hello@soundferries.com");
    expect(html).not.toContain("@gmail.com");
  }
});

test("More keeps primary tabs separate and links the illustrated support pages", async ({ page }) => {
  await page.goto("/about/?private=1");
  const drawer = page.getByTestId("nav-drawer");
  const scene = page.locator("main header svg").first();
  await expect(scene).toBeVisible();
  await page.getByTestId("boat-fab").click();
  await expect(drawer.locator('a:is([href="/"], [href^="/trip"], [href^="/alerts"])')).toHaveCount(0);
  await expect(drawer.locator('a[href^="/crossing"]')).toHaveCount(1);
  await expect(drawer.locator("linearGradient")).toHaveCount(2);
  await drawer.getByRole("link", { name: "Send feedback" }).click();
  await expect(drawer).toBeHidden();
  await expect(page.getByRole("heading", { name: "Send feedback" })).toBeVisible();
  await expect(scene).toBeVisible();
  await expect(page.getByRole("main")).toContainText("the page /about/");
});

test("support links include only the originating page path", async ({ page }) => {
  for (const path of ["/about/", "/privacy/", "/terms/"]) {
    await page.goto(path + "?private=1#secret");
    await page.getByRole("main").getByRole("link", { name: "Send feedback" }).click();
    await expect(page).toHaveURL("/feedback/?from=" + encodeURIComponent(path));
    await expect(page.locator("form small")).toContainText("the page " + path);
  }
});

test("an open About page follows Pacific sunset and night without a refresh", async ({ page }) => {
  await page.clock.install({ time: new Date("2026-07-10T16:59:50-07:00") });
  await page.goto("/about/");
  await expect(page.getByRole("button", { name: "Quick tour" })).toBeVisible();
  const root = page.locator("html");
  await expect(root).toHaveAttribute("data-mode", "day");
  await page.clock.fastForward(15000);
  await expect(root).toHaveAttribute("data-mode", "dusk");
  await page.clock.fastForward(4 * 60 * 60 * 1000);
  await expect(root).toHaveAttribute("data-mode", "night");
});
