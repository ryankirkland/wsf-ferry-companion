import { expect, test } from "@playwright/test";

// Alerts UI E2E. The signed-in state is created by seeding localStorage
// with the exact keys amazon-cognito-identity-js reads; the SDK decodes
// token payloads client-side without signature verification, so an
// unsigned JWT with a future exp is a valid session as far as the UI is
// concerned. The subscription API itself is route-intercepted.

import { EMAIL, seedSession } from "./session";
const SUB = {
  id: "0007-0003-1600-1900",
  dep: 7,
  arr: 3,
  dep_name: "Seattle",
  arr_name: "Bainbridge Island",
  route_id: 5,
  window_start: "16:00",
  window_end: "19:00",
  created_at: 1750000000,
};

test("signed-out visitors get the pitch and the door", async ({ page }) => {
  await page.goto("/alerts/");
  await expect(page.getByTestId("tab-all-alerts")).toHaveAttribute("aria-selected", "true");
  await page.getByRole("tab", { name: "Your alerts" }).click();
  await expect(page).toHaveURL(/view=mine/);
  const card = page.getByTestId("signed-out");
  await expect(card).toContainText("email you when WSF reports a delay or cancellation");
  await expect(card.getByRole("link", { name: /Sign in or create/ })).toHaveAttribute(
    "href",
    /\/account\/?\?next=/,
  );
});

test("signed-in: list, add with window chips, delete", async ({ page }) => {
  await seedSession(page);
  const subs = [SUB];
  await page.route("**/v1/subscriptions", (route) => {
    if (route.request().method() === "GET") {
      return route.fulfill({ json: { subscriptions: subs } });
    }
    const body = JSON.parse(route.request().postData() ?? "{}");
    subs.push({ ...SUB, id: "new", window_start: body.window_start, window_end: body.window_end });
    return route.fulfill({ status: 201, json: { id: "new" } });
  });
  await page.route("**/v1/subscriptions/*", (route) => {
    subs.pop();
    return route.fulfill({ json: { deleted: SUB.id } });
  });

  await page.goto("/alerts/");
  await expect(page.getByTestId("tab-all-alerts")).toHaveAttribute("aria-selected", "true");
  await page.getByRole("tab", { name: "Your alerts" }).click();
  await expect(page).toHaveURL(/view=mine/);
  await expect(page.getByRole("main").getByText(EMAIL)).toBeVisible();
  const list = page.getByTestId("sub-list");
  await expect(list).toContainText("Seattle → Bainbridge Island");
  await expect(list).toContainText("16:00-19:00");

  // Add: crossing select + Morning preset chip.
  await page.getByLabel("Crossing").selectOption({ label: "Seattle → Bainbridge Island" });
  await page.getByRole("button", { name: /Morning 05:00-09:00/ }).click();
  await page.getByRole("button", { name: "Subscribe" }).click();
  await expect(list.locator("li")).toHaveCount(2);

  await list.locator("li").nth(1).getByRole("button", { name: "Remove" }).click();
  await expect(list.locator("li")).toHaveCount(1);
});

test("window validation blocks inverted ranges client-side", async ({ page }) => {
  await seedSession(page);
  await page.route("**/v1/subscriptions", (r) => r.fulfill({ json: { subscriptions: [] } }));
  await page.goto("/alerts/");
  await expect(page.getByTestId("tab-all-alerts")).toHaveAttribute("aria-selected", "true");
  await page.getByRole("tab", { name: "Your alerts" }).click();
  await expect(page).toHaveURL(/view=mine/);
  await page.getByLabel("Crossing").selectOption({ label: "Seattle → Bainbridge Island" });
  await page.getByLabel("Window start").fill("19:00");
  await page.getByLabel("Window end").fill("16:00");
  await expect(page.getByRole("button", { name: "Subscribe" })).toBeDisabled();
  await expect(page.getByText("must start before it ends")).toBeVisible();
});

test("unsubscribe page: fragment token, button-gated, POSTs once", async ({ page }) => {
  let posts = 0;
  await page.route("**/v1/unsubscribe*", (route) => {
    posts += 1;
    return route.fulfill({ json: { unsubscribed: true, removed: 2 } });
  });
  await page.goto("/unsubscribe/#tok123");
  await expect(page.getByTestId("unsubscribe-card")).toContainText("stops all Sound Ferries alert emails");
  expect(posts).toBe(0); // landing alone must never unsubscribe
  await page.getByRole("button", { name: /Unsubscribe from everything/ }).click();
  await expect(page.getByTestId("unsubscribed")).toContainText("2 subscriptions removed");
  expect(posts).toBe(1);
});

test("account page renders the sign-in machine", async ({ page }) => {
  await page.goto("/account/");
  const form = page.getByTestId("account-form");
  await expect(form.getByLabel("Email")).toBeVisible();
  await expect(form.getByLabel("Password")).toBeVisible();
  await form.getByRole("button", { name: /Create an account/ }).click();
  await expect(page.getByRole("heading", { name: "Create your account" })).toBeVisible();
  await expect(page.getByText("At least 12 characters")).toBeVisible();
});

test("pair pages link to prefilled alerts", async ({ page }) => {
  // The link renders only once the pairs index resolves a route_id.
  const { readFileSync } = await import("node:fs");
  const path = await import("node:path");
  const index = readFileSync(
    path.resolve(process.cwd(), "public/dev-fixtures/pairs-index.json"),
    "utf8",
  );
  await page.route("**/data/pairs/index.json", (r) =>
    r.fulfill({ body: index, contentType: "application/json" }),
  );
  await page.route("**/data/pairs/7-3/*", (r) => r.fulfill({ status: 404, body: "" }));
  await page.route("**/data/fleet.json", (r) => r.fulfill({ status: 404, body: "" }));
  await page.route("**/data/alerts.json", (r) => r.fulfill({ status: 404, body: "" }));
  await page.route("**/data/fares/*", (r) => r.fulfill({ status: 404, body: "" }));
  await page.goto("/trip/seattle-bainbridge-island/");
  await expect(page.getByRole("link", { name: "Get alerts for this run" })).toHaveAttribute(
    "href",
    /\/alerts\/?\?dep=7&arr=3/,
  );
});

test("boat FAB survives client-side navigation back to the map", async ({ page }) => {
  // Regression: navigating /alerts -> wordmark -> map left the FAB
  // missing until a hard refresh (Ryan, 2026-07-30, on production).
  await page.route("**/data/**", (r) => r.fulfill({ status: 404, body: "" }));
  await page.goto("/alerts/");
  await page.getByRole("link", { name: /Ferry/ }).first().click();
  await expect(page).toHaveURL(/\/$/);
  const fab = page.getByTestId("boat-fab");
  await expect(fab).toBeVisible();
  // Poll, don't snapshot: the (site) layout's FAB unmounts and the map
  // page's own FAB mounts during this navigation, and a one-shot
  // evaluate can measure the detached one (computed position "").
  await expect
    .poll(() => fab.evaluate((el) => getComputedStyle(el).position))
    .toBe("fixed");
  const viewport = page.viewportSize()!;
  await expect
    .poll(async () => {
      const box = await fab.boundingBox();
      return (
        box !== null &&
        box.y + box.height <= viewport.height &&
        box.x < 100
      );
    })
    .toBe(true);
});

// From the 2026-08-18 sign-up walk: a signup error rode into the
// forgot-password screen, where "User already exists" read as a statement
// about the reset.
test("switching auth flows clears the previous flow's error", async ({ page }) => {
  await page.route("**/cognito-idp.us-west-2.amazonaws.com/**", (r) =>
    r.fulfill({
      status: 400,
      contentType: "application/x-amz-json-1.1",
      body: JSON.stringify({ __type: "UsernameExistsException", message: "User already exists" }),
    }),
  );
  await page.goto("/account/");
  await page.getByRole("button", { name: "New here? Create an account" }).click();
  await page.locator('input[type="email"]').fill("someone@example.com");
  await page.locator('input[type="password"]').first().fill("Long-Enough-Password-9");
  await page.getByRole("button", { name: /create/i }).click();
  await expect(page.locator('[class*="error"]')).toContainText(/already has an account/);

  // Now walk to forgot-password: the signup error must not follow.
  await page.getByRole("button", { name: /back to sign in/i }).click();
  await page.getByRole("button", { name: /forgot password/i }).click();
  await expect(page.locator('[class*="error"]')).toHaveCount(0);
});

test("replaying the tour can skip 3D and prefill alerts without subscribing", async ({ page }) => {
  await seedSession(page);
  let writes = 0;
  await page.route("**/data/**", (route) => route.fulfill({ status: 503 }));
  await page.route("**/v1/subscriptions", (route) => {
    if (route.request().method() !== "GET") writes++;
    return route.fulfill({ json: { subscriptions: [] } });
  });
  await page.goto("/alerts/");
  await page.getByRole("button", { name: "Quick tour" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("button", { name: /^From / }).click();
  await dialog.getByRole("button", { name: "Seattle", exact: true }).click();
  await dialog.getByRole("button", { name: /^To / }).click();
  await dialog.getByRole("button", { name: "Bainbridge Island", exact: true }).click();
  await dialog.getByRole("button", { name: "Next sailings" }).click();
  const tour = page.getByRole("region", { name: "Guided tour" });
  const step = (name: string) => tour.getByRole("button", { name: new RegExp(name) }).click();
  await step("Back");
  await expect(dialog.getByRole("button", { name: /^To / })).toContainText("Bainbridge Island");
  await dialog.getByRole("button", { name: "Next sailings" }).click();
  await page.getByRole("button", { name: "Driving" }).click();
  await page.getByTestId("travel-date").click();
  await page.getByRole("button", { name: /^Tomorrow,/ }).click();
  await step("Live map");
  await page.getByRole("link", { name: "Alerts", exact: true }).click();
  await expect(tour).toContainText("Service alerts");
  await page.getByRole("tab", { name: "Your alerts" }).click();
  await expect(page.getByLabel("Crossing", { exact: true })).toHaveValue("seattle-bainbridge-island");
  await expect(page.getByRole("group", { name: "Time window" })).toBeVisible();
  await expect(page).toHaveURL(/dep=7&arr=3/);
  await expect(tour).toContainText("Thank you");
  await step("Done");
  await expect(tour).toHaveCount(0);
  expect(writes).toBe(0);
});

test("sign-in accepts short input and gives the same error for either invalid credential", async ({ page }) => {
  const failures = ["NotAuthorizedException", "UserNotFoundException"];
  await page.route("https://cognito-idp.us-west-2.amazonaws.com/**", route =>
    route.fulfill({ status: 400, json: { __type: failures.shift(), message: "Provider details" } }),
  );
  await page.goto("/account/");
  const form = page.getByTestId("account-form");
  await form.getByLabel("Email").fill(EMAIL);
  const password = form.locator('input[type="password"]');
  for (const value of ["shortdemo", "LongerDemoPassword1"]) {
    await password.fill("");
    await password.pressSequentially(value);
    await form.getByRole("button", { name: "Sign in", exact: true }).click();
    await expect(form.getByRole("alert")).toHaveText("Email or password not recognized.");
  }
  expect(failures).toHaveLength(0);
  await form.getByRole("button", { name: /Create an account/ }).click();
  await expect(password).toHaveAttribute("minlength", "12");
  await form.getByRole("button", { name: "Back to sign in" }).click();
  await expect(password).not.toHaveAttribute("minlength");
  await form.getByRole("button", { name: "Forgot password" }).click();
  await page.route("https://cognito-idp.us-west-2.amazonaws.com/**", route => route.fulfill({ json: {} }));
  await form.getByRole("button", { name: "Reset your password" }).click();
  await expect(password).toHaveAttribute("minlength", "12");
});
