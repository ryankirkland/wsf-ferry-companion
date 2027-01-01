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
  await expect(page.getByText(/All clients and tools share 2 requests/)).toBeVisible();
  await page.getByRole("button", { name: /check_crossing/ }).click();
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

test("MCP actions use the current theme", async ({ page }) => {
  await page.clock.install({ time: new Date("2026-07-10T16:59:45-07:00") });
  await page.goto("/mcp/");
  await expect(page.getByRole("heading", { name: "Sound Ferries MCP", exact: true })).toBeVisible();
  await page.route(url, route => route.fulfill({ json: { id: 1, result: { tools: [
    { name: "list_routes", description: "Routes", annotations: { readOnlyHint: true }, inputSchema: { properties: {} } },
  ] } } }));
  await page.getByRole("button", { name: /list_routes/ }).click();
  for (const [mode, elapsed] of [["day", 0], ["dusk", 20000], ["night", 14400000]] as const) {
    if (elapsed) await page.clock.fastForward(elapsed);
    await expect(page.locator("html")).toHaveAttribute("data-mode", mode);
    const accent = await page.getByRole("main").locator("nav a").first().evaluate(a => getComputedStyle(a).color);
    for (const name of ["Copy prompt", "Run tool"]) {
      await expect(page.getByRole("button", { name })).toHaveCSS("background-color", accent);
    }
  }
});

test("the reference shares one live schema request after a throttle", async ({ page }) => {
  let requests = 0;
  await page.route(url, async route => {
    if (++requests === 1) return route.fulfill({ status: 429 });
    return route.fulfill({ json: { id: 1, result: { tools: [
      { name: "list_routes", annotations: { readOnlyHint: true }, inputSchema: { properties: {} } },
      { name: "get_alerts", annotations: { readOnlyHint: false }, inputSchema: { properties: {} } },
    ] } } });
  });
  await page.goto("/mcp/");
  const routes = page.getByRole("button", { name: /list_routes/ });
  await expect(routes).toHaveAttribute("aria-expanded", "false");
  await expect(page.getByRole("button", { name: /get_alerts/ })).toBeVisible();
  expect(requests).toBe(0);
  await routes.click();
  await expect(page.getByText(/server is busy/)).toBeVisible();
  await page.getByRole("button", { name: "Retry" }).click();
  await expect(page.getByText("No parameters required.")).toBeVisible();
  await page.getByRole("button", { name: /get_alerts/ }).click();
  await expect(routes).toHaveAttribute("aria-expanded", "false");
  await expect(page.getByText(/tool is currently unavailable/)).toBeVisible();
  await expect(page.getByRole("button", { name: "Run tool" })).toHaveCount(0);
  expect(requests).toBe(2);
});

test("the public MCP guide is discoverable without JavaScript", async ({ browser, request }) => {
  const canonical = "https://soundferries.com/mcp/";
  const page = await browser.newPage({ javaScriptEnabled: false, viewport: { width: 320, height: 640 } });
  try {
    const response = await page.goto("/mcp/");
    expect(response?.status()).toBe(200);
    expect(response?.headers()["x-robots-tag"] ?? "").not.toMatch(/noindex|none/i);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", canonical);
    await expect(page.locator('meta[name="robots"][content*="noindex" i]')).toHaveCount(0);
    const article = page.locator("article");
    for (const term of ["Washington State Ferries (WSF)", "Streamable HTTP", "No Sound Ferries account or API key", "Model Context Protocol", "list_routes", "check_crossing", "get_alerts", url]) {
      await expect(article).toContainText(term, { useInnerText: true });
    }
    const guide = JSON.parse(await article.locator('script[type="application/ld+json"]').innerText());
    expect(guide.url).toBe(canonical);
    expect(guide.about.availableChannel.serviceUrl).toBe(url);
    const card = url + "/server-card";
    await expect(article.getByRole("link", { name: "MCP server card" })).toHaveAttribute("href", card);
    expect(guide.about.subjectOf.url).toBe(card);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
    expect(await (await request.get("/sitemap.xml")).text()).toContain(`<loc>${canonical}</loc>`);
    const instructions = await (await request.get("/llms.txt")).text();
    for (const link of [canonical, card, guide.about.sameAs]) expect(instructions).toContain(link);
  } finally {
    await page.close();
  }
});
