import { expect, test } from "@playwright/test";
import { beta, seedSession } from "./session";

for (const account of ["anonymous", "other account"]) {
  test(account + " cannot browse or fetch the private beta", async ({ page }) => {
    if (account !== "anonymous") await seedSession(page);
    const requests: string[] = [];
    await page.route("**/v1/kitsap/**", r => {
      requests.push(new URL(r.request().url()).pathname);
      return r.fulfill({ status: 403 });
    });
    await page.addInitScript(() => localStorage.setItem("fs.tour-seen:v1","1"));
    await page.goto("/trip/");
    await expect(page.getByTestId("pair-picker")).not.toContainText("(beta)");
    for (const url of ["/trip/seattle-southworth/", "/crossing/fast-kingston-seattle/", "/trip/bremerton-seattle/?mode=walk"]) {
      await page.goto(url);
      await expect(page.getByText(/Kitsap Transit|Fast Ferry/)).toHaveCount(0);
      await expect(page.locator("[data-crossing]")).toHaveCount(0);
    }
    expect(requests.every(p => p === "/v1/kitsap/access")).toBe(true);
    if (account === "anonymous") expect(requests).toEqual([]);
    else expect(requests.length).toBeGreaterThan(0);
  });
}

test("beta destination choices disappear on sign-out", async ({page}) => {
  await beta(page);
  await page.goto("/trip/");
  await page.getByRole("button", { name: /^From,/ }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Seattle", exact: true }).click();
  await page.getByRole("button", { name: /^To,/ }).click();
  const label = page.getByRole("button", { name: "Kingston (beta)" });
  await expect(label).toBeVisible();
  await page.evaluate(() => {
    localStorage.clear();
    window.dispatchEvent(new Event("session-change"));
  });
  await expect(label).toHaveCount(0);
  await expect(page.getByTestId("pair-picker")).not.toContainText("(beta)");
});
