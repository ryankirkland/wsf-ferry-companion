import { test, expect } from "@playwright/test";

test.use({ viewport: { width: 512, height: 360 } });

test("scenic simulation can seek, change view and loop without the live feed", async ({
  page,
}) => {
  // Allow the same total software-rendering budget as the retina
  // scenario across multiple resizes, camera changes and the loop.
  test.setTimeout(210000);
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

test.describe("retina presentation", () => {
  test.use({ viewport: { width: 416, height: 304 }, deviceScaleFactor: 2 });
  test("a slow rendering tier keeps the display and recorded canvas at full size", async ({
    page,
  }) => {
    test.setTimeout(210000);
    // Use sparse simulation timestamps without imposing a real hardware load.
    await page.addInitScript(() => {
      const frame = window.requestAnimationFrame.bind(window);
      let stamp = 0;
      let reduced = false;
      // Hold the simulated clock at the first complete fallback frame.
      // Browser callbacks still run, but the engine avoids queuing more
      // software-rendered frames while Playwright reads back GL state.
      window.requestAnimationFrame = (callback) =>
        frame(() => {
          if (!reduced) stamp += 175;
          callback(stamp);
        });
      const gl = WebGL2RenderingContext.prototype;
      const viewport = gl.viewport;
      gl.viewport = function (x, y, w, h) {
        if (this.canvas instanceof HTMLCanvasElement && w === 541 && h === 395) {
          reduced = true;
          this.canvas.dataset.reduced = "true";
        }
        return viewport.call(this, x, y, w, h);
      };
    });
    // Exercise the same adaptive renderer on open water. Rendering
    // the full terminal on every warmup frame can exhaust the software
    // GPU timeout before the first low-resolution frame reaches the screen.
    await page.goto("/crossing/?t=2900&v=2");
    if (
      !(await page.evaluate(
        () => !!document.createElement("canvas").getContext("webgl2"),
      ))
    ) {
      await expect(page.getByText(/Could not start/)).toBeVisible();
      return;
    }
    const canvas = page.locator("canvas");
    await expect(canvas).toHaveAttribute("data-reduced", "true", {
      timeout: 165000,
    });
    await expect(canvas).toHaveAttribute("width", "832");
    await expect(canvas).toHaveAttribute("height", "608");
    expect(
      await canvas.evaluate((el) => {
        const gl = (el as HTMLCanvasElement).getContext("webgl2")!;
        const program = gl.getParameter(gl.CURRENT_PROGRAM);
        const grade = gl.getUniformLocation(program, "grade");
        return [
          gl.getError(),
          ...gl.getParameter(gl.VIEWPORT),
          grade && gl.getUniform(program, grade),
        ];
      }),
    ).toEqual([0, 0, 0, 832, 608, false]);
  });
});
