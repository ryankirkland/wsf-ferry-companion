import { beta } from "./session";
import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";

test.beforeEach(async ({ page }) => {
  await beta(page);
  await page.addInitScript(() => {
    localStorage.setItem("fs.tour-seen:v1", "1");
    localStorage.setItem("wsf_analytics_optout", "1");
  });
  const at = Math.floor(Date.now() / 1000);
  await page.route("**/data/**", r => r.fulfill({ status: 503 }));
  await page.route("**/data/fleet.json", r => r.fulfill({ json: {
    ...JSON.parse(readFileSync("public/dev-fixtures/fleet-frame-0.json", "utf8")),
    generated_at: new Date().toISOString(),
  } }));
  await page.route("**/v1/kitsap/fleet.json", r => r.fulfill({ json: {
    v: 1, asOf: at, positions: [
      { boat: "commander", lat: 47.561451, lon: -122.622818, at, speed_kn: 0, route: null },
      { boat: "lady-swift", lat: 47.561771, lon: -122.623245, at, speed_kn: 0, route: null },
      { boat: "enetai", lat: 47.5959, lon: -122.41233, at, speed_kn: 31, bearing: 235, route: "405" },
    ],
  } }));
});

test("Fast Ferries are selectable and independent of WSF filters", async ({ page }) => {
  await page.setViewportSize({width:390,height:844});
  await page.goto("/");
  const fast = page.locator('[data-operator="kitsap"]');
  await expect(fast).toHaveCount(3);
  const offsetBoat = page.locator('[data-operator="kitsap"].offset .boat').first();
  await expect(offsetBoat).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
  await expect(offsetBoat).toHaveCSS("box-shadow", "none");
  await page.getByLabel("View ferry Commander", {exact:true}).click();
  const card = page.getByTestId("vessel-card");
  await expect(card).toContainText("No route reported");
  await expect(card.getByRole("link",{name:"Follow in 3D"})).toHaveCount(0);
  await expect(card).toContainText("128 ft long");
  await page.getByLabel("Close vessel details").click();
  await page.getByLabel("View ferry Lady Swift", {exact:true}).click();
  await expect(card).toContainText("27 ft beam");
  await page.getByLabel("Close vessel details").click();
  const moving = page.getByLabel("View ferry Enetai", {exact:true});
  await expect(moving).toHaveClass(/flip/);
  await moving.click();
  await expect(card).toContainText("Seattle → Southworth");
  await expect(card.getByRole("link",{name:"View sailing schedule"})).toHaveAttribute("href","/trip/seattle-southworth/?mode=walk");
  await page.getByLabel("Close vessel details").click();
  await page.getByRole("button", {name:"Routes", exact:true}).click();
  const group = page.getByRole("group", {name: "Kitsap Fast Ferries"});
  await expect(group.getByText("Seattle - Southworth")).toContainText("Enetai");
  await group.getByLabel("Seattle - Southworth (Fast Ferry)").uncheck();
  await page.getByLabel("Out-of-service boats").uncheck();
  await expect(page.locator('[data-vessel="-406"]')).toBeVisible();
  await expect(page.locator('[data-vessel="-403"]')).toBeVisible();
  await expect(moving).not.toBeVisible();
  await page.goto("/ambient/");
  await expect(fast).toHaveCount(3);
  await expect(moving).not.toBeVisible();
  await expect(page.locator('[data-vessel="-406"]')).toBeVisible();
});

test("deep link works even without WSF", async ({ page }) => {
  await page.route("**/data/fleet.json", r => r.fulfill({status:503}));
  await page.goto("/?vessel=-403");
  await expect(page.getByTestId("vessel-card")).toContainText("Lady Swift");
  await expect(page.getByTestId("class-drawing").locator("img")).toHaveAttribute("src","/kitsap/reliance.svg");
});

test("a mixed route keeps passenger mode through Swap until an explicit choice", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("fs.rider-mode:v1", "drive"));
  await page.goto("/trip/bremerton-seattle/?mode=walk");
  const walk = page.getByRole("button", {name: "Walking on"});
  await expect(walk).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("link", {name: /Swap/}).click();
  await expect(page).toHaveURL(/seattle-bremerton\/?\?mode=walk/);
  await expect(walk).toHaveAttribute("aria-pressed", "true");
  expect(await page.evaluate(() => localStorage.getItem("fs.rider-mode:v1"))).toBe("drive");
  await page.getByRole("button", {name: "Driving"}).click();
  await expect(page).not.toHaveURL(/mode=walk/);
  await page.reload();
  await expect(walk).toHaveAttribute("aria-pressed", "false");
});

test("assigned Fast Ferry opens the matching Pier 50 service without WSF or WebGL",async({page})=>{
 await page.setViewportSize({width:390,height:844})
 await page.goto("/?vessel=-405")
 const link=page.getByRole("link",{name:"Follow in 3D"})
 await expect(link).toHaveAttribute("href","/crossing/fast-southworth-seattle/?vessel=-405&v=3&live=1")
 await page.addInitScript(()=>{HTMLCanvasElement.prototype.getContext=()=>null})
 let wsf=0
 await page.route("**/data/fleet.json",r=>{wsf++; return r.abort()})
 await page.route("**/v1/kitsap/fleet.json",r=>{
 const at=Math.floor(Date.now()/1000)
 return r.fulfill({json:{v:1,asOf:at,positions:[{boat:"enetai",lat:47.5959,lon:-122.41233,at,speed_kn:34,route:"405"}]}})
 })
 await page.goto((await link.getAttribute("href"))!)
 await page.getByLabel("Open crossing controls").click()
 await expect(page.getByLabel("Follow ferry")).toHaveValue("-405")
 await expect(page.getByRole("heading",{name:"Seattle Pier 50 → Southworth"})).toBeVisible()
 await expect(page.locator('[data-waiting]')).toContainText("Route estimate")
 await expect(page.getByRole("button",{name:"Simulation"})).toHaveCount(0)
 const preview = new URL(page.url())
 preview.searchParams.set("live", "0")
 await page.goto(preview.href)
 await page.getByLabel("Open crossing controls").click()
 await expect(page.getByLabel("Ferry model").locator("option")).toHaveCount(7)
 await page.getByLabel("Ferry model").selectOption("-407")
 await expect(page.locator('#vessel')).toHaveAttribute("data-class","solano")
 expect(wsf).toBe(0)
})

test("legacy Kitsap opt-out migrates and unassigned boats have an independent filter", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("fs.hidden-routes:v1", '["kitsap"]');
    localStorage.setItem("fs.hide-oos:v1", "1");
  });
  await page.goto("/");
  const fast = page.locator('[data-operator="kitsap"]');
  await expect(fast).toHaveCount(3);
  await expect(page.locator('[data-operator="kitsap"]:visible')).toHaveCount(0);
  await page.getByRole("button", { name: "Routes", exact: true }).click();
  await expect(page.getByTestId("route-count")).toHaveText("8");
  await page.getByRole("button", {name: "Show all routes"}).click();
  await expect(page.locator('[data-operator="kitsap"]:visible')).toHaveCount(3);
  await page.getByLabel("No confirmed route (Fast Ferry)").uncheck();
  await expect(page.locator('[data-operator="kitsap"]:visible')).toHaveCount(1);
  await expect(page.locator('[data-vessel="-405"]')).toBeVisible();
});

test("map and crossing share Lady Swift GPS, including older and missing reports", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const now = Math.floor(Date.now() / 1000);
  await page.clock.setFixedTime(new Date(now * 1000));
  let age = 42;
  await page.route("**/v1/kitsap/fleet.json", r => r.fulfill({ json: {
    v: 1, asOf: now, positions: [{
      boat: "lady-swift", at: now - age, lat: 47.566299, lon: -122.516495,
      speed_kn: 22.6, bearing: 255, route: null, inferredRoute: "403",
    }],
  } }));
  await page.goto("/?vessel=-403");
  const card = page.getByTestId("vessel-card");
  await expect(card).toContainText("Inferred from GPS");
  await expect(card).toContainText("Passenger sailing unconfirmed");
  await expect(card).toContainText("22.6 kn");
  const link = card.getByRole("link", { name: "Follow in 3D" });
  await expect(link).toHaveAttribute("href", "/crossing/fast-bremerton-seattle/?vessel=-403&v=3&live=1");
  await page.addInitScript(() => { HTMLCanvasElement.prototype.getContext = () => null; });
  await page.route("**/sound.gz", r => r.abort());
  await page.goto((await link.getAttribute("href"))!, {waitUntil:"domcontentloaded"});
  await expect(page.getByText("Inferred from GPS · Last updated 42s ago", {exact:true})).toBeVisible();
  await page.getByLabel("Open crossing controls").click();
  await expect(page.getByLabel("Follow ferry")).toHaveValue("-403");
  await expect(page.locator("[data-waiting]")).toHaveText("Last updated 42s ago · Inferred from GPS");
  await page.getByLabel("Close crossing controls").click();
  const refresh = () => page.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
  age = 0;
  await refresh();
  await expect(page.getByText("Inferred from GPS · Sailing unconfirmed",{exact:true})).toBeVisible();
  age = 301;
  await refresh();
  await expect(page.getByText("Waiting for live GPS…", {exact:true}).first()).toBeVisible();
});

test("Follow in 3D expires between map polls", async ({ page }) => {
  const at = Math.floor(Date.now() / 1000);
  await page.clock.setFixedTime(new Date((at + 149) * 1000));
  await page.route("**/v1/kitsap/fleet.json", r => r.fulfill({ json: {
    v: 1, asOf: at, positions: [
      { boat: "enetai", lat: 47.5959, lon: -122.41233, at, speed_kn: 31, route: "405" },
    ],
  } }));
  await page.goto("/?vessel=-405");
  const link = page.getByRole("link", { name: "Follow in 3D" });
  await expect(link).toBeVisible();
  await page.clock.setFixedTime(new Date((at + 151) * 1000));
  await expect(page.getByTestId("vessel-card")).toContainText("Last known position");
  await expect(link).toHaveCount(0);
});
