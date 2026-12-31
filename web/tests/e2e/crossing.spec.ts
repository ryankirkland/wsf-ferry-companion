import { test, expect, type Page } from "@playwright/test";

test.use({ viewport: { width: 512, height: 360 } });

async function openControls(page: Page) {
  await page.getByRole("button", { name: "Open crossing controls" }).click();
  await expect(page.getByRole("region", { name: "Crossing controls" })).toBeVisible();
}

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
  await openControls(page);
  const position = page.getByRole("slider");
  await expect(page.getByLabel("Ferry model").locator("option:checked")).toHaveText("MV Kitsap");
  if (
    !(await page.evaluate(
      () => !!document.createElement("canvas").getContext("webgl2"),
    ))
  ) {
    await expect(page.getByText(/Illustrated view/).filter({ visible: true })).toBeVisible();
    return;
  }
  await expect(position).toHaveValue("830", { timeout: 30000 });
  const links = page.getByRole("navigation", { name: "Quick links" });
  await expect(links.getByRole("link", { name: "Map" })).toBeInViewport();
  await expect(links.getByRole("link", { name: "Schedule" })).toBeInViewport();
  await expect(page.getByTestId("loading-ferry")).toHaveCount(0);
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
  // Force the close approach while paused. This draws the low-speed
  // screw wash and samples the pier depth atlas before the loop test.
  await position.fill("3559");
  await page.evaluate(
    () =>
      new Promise<void>((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
      ),
  );
  await expect(camera).toBeVisible();
  expect(
    await canvas.evaluate((el) =>
      (el as HTMLCanvasElement).getContext("webgl2")?.getError(),
    ),
  ).toBe(0);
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
      const getParameter = gl.getParameter;
      gl.getParameter = function (p) {
        return p === this.MAX_TEXTURE_SIZE ? 4096 : getParameter.call(this, p);
      };
      const viewport = gl.viewport;
      gl.viewport = function (x, y, w, h) {
        if (
          this.canvas instanceof HTMLCanvasElement &&
          w === 541 &&
          h === 395
        ) {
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
      await expect(page.getByText(/Illustrated view/).filter({ visible: true })).toBeVisible();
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

test("illustrated playback works without downloading terrain when WebGL is disabled", async ({
  page,
}) => {
  await page.addInitScript(() => {
    const get = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (
      this: HTMLCanvasElement,
      name: string,
      ...args: unknown[]
    ) {
      return name === "webgl2"
        ? null
        : Reflect.apply(get, this, [name, ...args]);
    } as typeof get;
  });
  const requests: string[] = [];
  page.on("request", (r) => {
    if (/(course.json|sound.gz|streets.gz)$/.test(r.url()))
      requests.push(r.url());
  });
  await page.goto("/crossing/?t=720&pause=1");
  await openControls(page);
  await expect(
    page.getByRole("img", { name: /Illustrated sailing/ }),
  ).toBeVisible();
  await expect(page.getByRole("slider")).toHaveValue("720");
  await expect(page.getByLabel("Camera")).toHaveCount(0);
  await page.getByRole("slider").fill("2200");
  await page.getByRole("button", { name: "Retry 3D" }).click();
  await expect(page.getByRole("slider")).toHaveValue("2200");
  await page.getByLabel("Playback speed").selectOption("6");
  await page.getByRole("button", { name: "Play", exact: true }).click();
  await expect(page.getByRole("slider")).not.toHaveValue("2200");
  expect(requests).toEqual([]);
});
test("terrain failure can be retried without resetting the trip", async ({
  page,
}) => {
  await page.route("**/sound.gz", (r) => r.fulfill({ status: 503 }));
  await page.goto("/crossing/?pause=1&t=124");
  await openControls(page);
  if (
    !(await page.evaluate(
      () => !!document.createElement("canvas").getContext("webgl2"),
    ))
  )
    return;
  await expect(page.getByText(/3D could not load/)).toBeVisible();
  await page.getByRole("slider").fill("2900");
  await page.unroute("**/sound.gz");
  await page.getByRole("button", { name: "Retry 3D" }).click();
  await expect(page.getByLabel("Camera")).toBeVisible({ timeout: 30000 });
  await expect(page.getByRole("slider")).toHaveValue("2900");
});

test("Chimacum animates during a pending download and yields to Kitsap on failure", async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  if (
    !(await page.evaluate(
      () => !!document.createElement("canvas").getContext("webgl2"),
    ))
  )
    return;
  const pending = page.waitForRequest("**/sound.gz");
  let finish!: () => void;
  const gate = new Promise<void>((resolve) => {
    finish = resolve;
  });
  await page.route("**/sound.gz", async (route) => {
    await gate;
    await route.fulfill({ status: 503 });
  });
  await page.goto("/crossing/", { waitUntil: "domcontentloaded" });
  await pending;
  const loader = page.getByTestId("loading-ferry");
  try {
    await expect(loader).toBeVisible();
    await expect(loader).toHaveText("");
    const loops = () =>
      loader.evaluate(
        (el) =>
          el
            .getAnimations({ subtree: true })
            .filter((a) => a.effect?.getTiming().iterations === Infinity)
            .length,
      );
    await expect.poll(loops).toBeGreaterThan(0);
    await page.emulateMedia({ reducedMotion: "reduce" });
    await expect.poll(loops).toBe(0);
  } finally {
    finish();
  }
  await expect(
    page.getByRole("img", { name: /Illustrated sailing/ }),
  ).toBeVisible();
  await expect(loader).toHaveCount(0);
});

test("map clock and live crossing work without WebGL and keep tracking live", async ({
  page,
}) => {
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = () => null;
  });
  await page.clock.setFixedTime(new Date("2026-12-27T02:00:00Z"));
  await page.route("**/data/fleet.json", (route) => {
    const boat = {
      id: 74,
      left: "2026-12-27T01:05:00Z",
      eta: "2026-12-27T02:06:00Z",
      name: "Chimacum",
      dep: 4,
      arr: 7,
      lat: 47.600493,
      lon: -122.350705,
      speed: 12,
      heading: 90,
      state: "underway",
      insvc: true,
      age_s: 9,
      routes: ["sea-br"],
    };
    return route.fulfill({
      json: {
        v: 1,
        generated_at: "2026-12-27T02:00:00Z",
        vessels: [boat, { ...boat, id: 17, name: "Kaleetan", dep: 7, arr: 4 }],
      },
    });
  });
  await page.goto("/crossing/?pause=1&t=830");
  await expect(page.locator("main h1")).toHaveText("Bremerton → Seattle");
  await expect(page.locator("main h1 + p span")).toHaveText(["Simulated 5:46 PM", "ETA 6:46 PM"]);
  await openControls(page);
  const html = page.locator("html"),
    position = page.getByRole("slider");
  await expect(html).toHaveAttribute("data-mode", "dusk");
  await page.getByLabel("Lighting").selectOption("night");
  await expect(html).toHaveAttribute("data-mode", "night");
  await page.getByLabel("Lighting").selectOption("auto");
  await expect(html).toHaveAttribute("data-mode", "dusk");
  await page.getByRole("button", { name: "Follow live" }).click();
  await expect(position).toBeDisabled();
  await expect(page.getByLabel("Follow ferry")).toHaveValue("74");
  const drawing = page.getByRole("img", { name: /Illustrated sailing/ });
  await expect(drawing).toHaveAccessibleName(/MV Chimacum/);
  await expect(drawing.locator("[data-class]")).toHaveAttribute(
    "data-class",
    "olympic",
  );
  await expect
    .poll(() =>
      position.evaluate((el) => (el as HTMLInputElement).valueAsNumber),
    )
    .toBeGreaterThan(3100);
  await page.getByLabel("Follow ferry").selectOption("17");
  await expect(page.locator("main h1")).toHaveText("Seattle → Bremerton");
  const times = page.locator("main h1 + p");
  await expect(times).not.toContainText("Live");
  await expect(times.locator("span")).toHaveText(["Left 5:05 PM", "ETA 6:06 PM"]);
  for (const width of [320, 390]) {
    await page.setViewportSize({ width, height: 700 });
    const [from, to, left, eta, logo, menu] = await Promise.all([
      page.locator("main h1 span").first(), page.locator("main h1 span").last(),
      times.locator("span").first(), times.locator("span").last(),
      page.getByRole("link", { name: "Sound Ferries", exact: true }),
      page.getByRole("button", { name: "Open crossing controls" }),
    ].map(async item => (await item.boundingBox())!));
    expect(left!.x).toBeCloseTo(from!.x);
    expect(eta!.x + eta!.width).toBeCloseTo(to!.x + to!.width);
    expect(from!.x).toBeGreaterThan(logo!.x + logo!.width);
    expect(to!.x + to!.width).toBeLessThan(menu!.x);
    expect(left!.y + left!.height).toBeLessThan(menu!.y + menu!.height);
  }
  await expect(drawing).toHaveAccessibleName(/MV Kaleetan/);
  await expect(drawing.locator("[data-class]")).toHaveAttribute(
    "data-class",
    "super",
  );
  await expect
    .poll(() =>
      position.evaluate((el) => (el as HTMLInputElement).valueAsNumber),
    )
    .toBeLessThan(500);
  await expect(page.getByRole("button", { name: "Simulation" })).toHaveCount(0);
  await page.goto("/crossing/?pause=1&t=830&live=0");
  await openControls(page);
  await expect(position).toBeEnabled();
  await expect(drawing).toHaveAccessibleName(/MV Kitsap/);
  await page.getByLabel("Ferry model").selectOption("37");
  await expect(drawing).toHaveAccessibleName(/MV Wenatchee/);
  await expect(position).toHaveValue("830");
});

test("Bainbridge defaults to live tracking and keeps a pinned vessel in the illustrated view", async ({
  page,
}) => {
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = () => null;
  });
  const west = {
    id: 37,
    name: "Wenatchee",
    lat: 47.600767,
    lon: -122.445712,
    heading: 265,
    speed: 13.1,
    state: "underway",
    insvc: true,
    age_s: 5,
    dep: 7,
    arr: 3,
    routes: ["sea-bi"],
  };
  const east = {
    ...west,
    id: 32,
    name: "Tacoma",
    dep: 3,
    arr: 7,
    lat: 47.622478,
    lon: -122.509103,
    state: "docked",
  };
  await page.route("**/data/fleet.json", (r) =>
    r.fulfill({
      json: {
        v: 1,
        generated_at: new Date().toISOString(),
        vessels: [east, west],
      },
    }),
  );
  await page.goto("/crossing/bainbridge/");
  await openControls(page);
  const ferry = page.getByLabel("Follow ferry");
  await expect(ferry).toHaveValue("37");
  const controls = page.getByRole("region", { name: "Crossing controls" });
  await expect(controls.getByText("Seattle → Bainbridge", { exact: true })).toBeVisible();
  const slider = page.getByRole("slider");
  await expect(slider).toBeDisabled();
  await expect(slider).toHaveAttribute("max", "2100");
  await page.goto("/crossing/bainbridge/?vessel=32&live=1&v=3");
  await openControls(page);
  await expect(ferry).toHaveValue("32");
  await expect(controls.getByText("Bainbridge → Seattle", { exact: true })).toBeVisible();
  await expect(controls.getByText(/Docked/)).toBeVisible();
  await expect(page.getByRole("button", { name: "Simulation" })).toHaveCount(0);
  await page.goto("/crossing/bainbridge/?vessel=32&live=0&v=3");
  await openControls(page);
  await expect(slider).toBeEnabled();
  await expect(page.getByLabel("Ferry model")).toHaveValue("32");
  await page.goto("/crossing/bainbridge/?vessel=74&live=1");
  await openControls(page);
  await expect(controls.getByText("Waiting for live GPS…")).toBeVisible();
  await expect(ferry).toHaveValue("74");
});

test("pointer movement leaves the drawer closed and navigation reachable", async ({ page }) => {
  await page.route("**/sound.gz", (route) => route.abort());
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/crossing/");
  const links = page.getByRole("navigation", { name: "Quick links" });
  const controls = page.getByRole("region", { name: "Crossing controls" });
  await page.mouse.move(150, 160);
  await expect(controls).toBeHidden();
  await openControls(page);
  await expect(controls.locator("label").filter({ hasText: "Playback speed" })).toBeVisible();
  await page.getByLabel("Playback speed").selectOption("6");
  await page.keyboard.press("Escape");
  await expect(controls).toBeHidden();
  await page.mouse.move(180, 260);
  await expect(controls).toBeHidden();
  await openControls(page);
  await expect(page.getByLabel("Playback speed")).toHaveValue("6");
  await page.getByRole("button", { name: "Close crossing controls" }).click();
  await expect(controls).toBeHidden();
  const logo = page.getByRole("link", { name: "Sound Ferries", exact: true });
  await expect(logo).toBeInViewport({ ratio: 1 });
  await expect(logo).toHaveAttribute("href", "/");
  await expect(logo).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
  const corner = (await logo.boundingBox())!;
  expect(corner.height).toBeGreaterThanOrEqual(44);
  expect(corner.width).toBeLessThan(80);
  expect(corner.x).toBeLessThan(24);
  expect(corner.y).toBeLessThan(24);
  await links.getByRole("link", { name: "Schedule" }).click();
  await expect(page).toHaveURL(/\/trip\/?$/);

  await page.setViewportSize({ width: 844, height: 390 });
  await page.goto("/crossing/?pause=1");
  await openControls(page);
  const map = links.getByRole("link", { name: "Map" });
  await expect.poll(() => controls.evaluate(el => el.getBoundingClientRect().right)).toBeCloseTo(844);
  const panel = (await controls.boundingBox())!;
  expect(panel.y + panel.height).toBeLessThan((await map.boundingBox())!.y);
  await map.click();
  await expect(page).toHaveURL(/\/$/);
});

test("short phones fit privacy choices below the logo and controls button", async ({ page }) => {
  test.skip(!process.env.NEXT_PUBLIC_GA_ID, "Requires the consent banner");
  await page.route("**/sound.gz", (route) => route.abort());
  await page.setViewportSize({ width: 320, height: 440 });
  await page.goto("/crossing/?pause=1");
  const banner = page.getByTestId("consent-banner");
  await expect(banner).toBeVisible();
  const logo = page.getByRole("link", { name: "Sound Ferries", exact: true });
  const trigger = page.getByRole("button", { name: "Open crossing controls" });
  const mark = (await logo.boundingBox())!;
  const notice = (await banner.boundingBox())!;
  const timing = (await page.locator("main h1 + p").boundingBox())!;
  expect(timing.y + timing.height).toBeLessThan(notice.y);
  expect(mark.y + mark.height).toBeLessThan(notice.y);
  const icon = (await trigger.boundingBox())!;
  expect(icon.y + icon.height).toBeLessThan(notice.y);
  for (const button of await banner.getByRole("button").all()) {
    await expect(button).toBeInViewport({ ratio: 1 });
  }
});

test("regional routes follow the same boat across an island leg change and support offline simulation", async ({page})=>{
 await page.addInitScript(()=>{HTMLCanvasElement.prototype.getContext=()=>null});
 const boat={id:69,name:"Samish",lat:48.507351,lon:-122.677,speed:0,heading:0,state:"docked",insvc:true,age_s:10,dep:1,arr:15,routes:["ana-sj"]};
 let polls=0;
 await page.route("**/data/fleet.json",r=>{
 polls++;
 return r.fulfill({json:{v:1,generated_at:new Date().toISOString(),vessels:[boat]}});
 });
 await page.goto("/crossing/anacortes-friday-harbor/?vessel=69&live=1");
 await expect(page).toHaveURL(/anacortes-orcas-island\/\?vessel=69&live=1/);
 await openControls(page);
 await expect(page.getByLabel("Follow ferry")).toHaveValue("69");
 await expect(page.getByRole("region",{name:"Crossing controls"}).getByText("Anacortes → Orcas Island",{exact:true})).toBeVisible();
 const choices=page.getByLabel("Choose crossing");
 await expect(choices.locator("option")).toHaveCount(19);
 await expect(choices.locator('option[value^="/crossing/fast-"]')).toHaveCount(0);
 await expect(page.getByRole("button",{name:"Simulation"})).toHaveCount(0);
 await page.goto("/crossing/anacortes-orcas-island/?live=0");
 await openControls(page);
 const before=polls;
 await page.getByLabel("Choose crossing").selectOption("/crossing/point-defiance-tahlequah/");
 await page.waitForURL("**/point-defiance-tahlequah/?live=0");
 await openControls(page);
 await expect(page.getByLabel("Ferry model")).toHaveValue("65");
 await expect(page.getByRole("slider")).toHaveAttribute("max","900");
 expect(polls).toBe(before);
});
