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
