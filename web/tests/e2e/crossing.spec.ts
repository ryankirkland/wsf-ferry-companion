import { test, expect } from "@playwright/test";

test.use({ viewport: { width: 512, height: 360 } });

test("scenic simulation can seek, change view and loop without the live feed", async ({
  page,
}) => {
  test.setTimeout(120000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const fleet: string[] = [];
  page.on("request", (r) => {
    if (r.url().includes("/data/fleet.json")) fleet.push(r.url());
  });
  await page.goto("/crossing/?pause=1&t=830&v=1");
  const position = page.getByRole("slider");
  await expect(page.getByText(/Simulation · MV Kitsap/)).toBeVisible();
  if (
    !(await page.evaluate(
      () => !!document.createElement("canvas").getContext("webgl2"),
    ))
  ) {
    await expect(page.getByText(/Could not start/)).toBeVisible();
    return;
  }
  await expect(position).toHaveValue("830", { timeout: 30000 });
  await expect(page.getByLabel("Camera")).toHaveValue("1");
  const camera = page.getByLabel("Camera");
  await camera.selectOption("-1");
  const canvas = page.locator("canvas");
  // Cross the quality threshold while paused. A failed framebuffer copy
  // can leave a black image even as the playback clock advances.
  await page.setViewportSize({ width: 640, height: 360 });
  await expect(canvas).toHaveAttribute("width", "640", { timeout: 30000 });
  expect(
    await canvas.evaluate((el) =>
      (el as HTMLCanvasElement).getContext("webgl2")?.getError(),
    ),
  ).toBe(0);
  await page.setViewportSize({ width: 512, height: 360 });
  await canvas.focus();
  await page.keyboard.press("ArrowRight");
  // Manual motion holds the current director shot, even while paused.
  await expect(camera).toHaveValue("0");
  await page.keyboard.press("Home");
  await camera.selectOption("-1");
  await canvas.focus();
  await page.keyboard.press("=");
  await expect(camera).toHaveValue("0");
  await camera.selectOption({ label: "Stern wake" });
  await expect(camera).toHaveValue("5");
  await expect(position).toHaveValue("830");
  await camera.selectOption("3");
  await page.getByLabel("Playback speed").selectOption("6");
  await position.fill("3599.9");
  await expect(position).toHaveValue("3599.9");
  // Sample in the page. A busy software renderer can delay the next
  // Playwright poll until well past the first two simulated minutes.
  await position.evaluate((el) => {
    const slider = el as HTMLInputElement;
    function observe() {
      if (slider.valueAsNumber < 120) slider.dataset.looped = "yes";
      else requestAnimationFrame(observe);
    }
    requestAnimationFrame(observe);
  });
  await page.getByRole("button", { name: "Play", exact: true }).click();
  await expect(position).toHaveAttribute("data-looped", "yes", {
    timeout: 30000,
  });
  await page.mouse.move(10, 10);
  await page.getByRole("button", { name: "Pause" }).focus();
  await page.keyboard.press("Space");
  await expect(
    page.getByRole("button", { name: "Play", exact: true }),
  ).toBeVisible();
  await expect(page.locator("canvas")).toHaveCSS("opacity", "1");
  expect(fleet).toEqual([]);
  expect(errors).toEqual([]);
});
