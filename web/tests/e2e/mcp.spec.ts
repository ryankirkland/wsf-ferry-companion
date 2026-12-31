import { expect, test } from "@playwright/test";

const url = "https://api.soundferries.com/mcp";

test("copy setup instructions and inspect read-only ferry tools on a phone", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.setViewportSize({ width: 360, height: 800 });
  const calls: unknown[] = [];
  await page.route(url, async (route) => {
    const { method, params } = route.request().postDataJSON();
    if (method === "tools/list") {
      return route.fulfill({ json: { id: 1, result: { tools: [
        { name: "hidden", annotations: { readOnlyHint: false } },
        { name: "check_crossing", description: "Schedule", annotations: { readOnlyHint: true },
          inputSchema: { properties: { origin: {}, destination: {}, service_date: {} } } },
      ] } } });
    }
    calls.push(params.arguments);
    const result = params.arguments.service_date
      ? { isError: true, content: [{ text: "Error executing tool check_crossing: Past dates are unavailable." }] }
      : { structuredContent: { scheduled_departures: [], service_date: "2026-12-31", current_bulletins: { coverage: "unavailable", items: null } } };
    await route.fulfill({ json: { id: 1, result } });
  });
  await page.goto("/mcp/");
  const click = (name: string) => page.getByRole("button", { name, exact: true }).click();
  await click("Copy prompt");
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain(url);
  await click("Codex");
  await click("Copy command");
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe("codex mcp add sound-ferries --url " + url);
  await click("Load tools");
  await page.getByText("View tool schema").click();
  await expect(page.getByRole("button", { name: "hidden" })).toHaveCount(0);
  const date = page.getByLabel(/Service date/);
  await date.fill("01/01/2000");
  await click("Run tool");
  await expect(page.locator("form").getByRole("alert")).toHaveText("Past dates are unavailable.");
  await date.fill("");
  await click("Run tool");
  await expect(page.getByText("Current bulletins are unavailable.")).toBeVisible();
  const pair = { origin: "Bremerton", destination: "Seattle" };
  expect(calls).toEqual([{ ...pair, service_date: "01/01/2000" }, pair]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
  await page.getByRole("combobox", { name: "Crossing" }).selectOption("seattle-bremerton");
  await expect(page.getByText("Tool result")).toHaveCount(0);
});
