import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { runInNewContext } from "node:vm";

const origin = "https://soundferries.com";
const pages = JSON.parse(readFileSync(new URL("./crawler-pages.json", import.meta.url), "utf8"));
const source = readFileSync(new URL("./index-rewrite.js.tftpl", import.meta.url), "utf8")
  .replace("${pages}", JSON.stringify(pages))
  .replaceAll("${domain}", "soundferries.com");
const handler = runInNewContext(source + "\nhandler");
const run = (uri, querystring = {}, host = "soundferries.com") =>
  handler({ request: { uri, headers: { host: { value: host } }, querystring } });

test("schedule and MCP guide aliases permanently redirect once before the S3 rewrite", () => {
  for (const path of ["/mcp", "/trip", "/trip/anacortes-friday-harbor", "/trip/coupeville-port-townsend"]) {
    for (const suffix of ["", "/index.html"]) {
      const response = run(path + suffix);
      assert.equal(response.statusCode, 308);
      assert.equal(response.headers.location.value, origin + path + "/");
    }
    assert.equal(run(path + "/").uri, path + "/index.html");
  }
});

test("keep dates, campaign encoding, plus signs, empty and repeated values on either host", () => {
  const params = {
    date: { value: "2026-12-31" },
    "q%20term": { value: "one%20two+a%2Bb%26c" },
    v: { value: "1", multiValue: [{ value: "1" }, { value: "2" }] },
    empty: { value: "" },
  };
  for (const host of ["soundferries.com", "www.soundferries.com"]) {
    const response = run("/trip/seattle-bremerton", params, host);
    assert.equal(response.headers.location.value,
      origin + "/trip/seattle-bremerton/?date=2026-12-31&q%20term=one%20two+a%2Bb%26c&v=1&v=2&empty=");
  }
});

test("leave assets, Next navigation and unrelated requests alone", () => {
  for (const path of ["/mcp/index.txt", "/trip/index.txt", "/trip/seattle-bremerton/index.txt", "/measurement.html",
    "/data/pairs/index.json", "/sitemap.xml", "/_next/static/app.js"]) {
    assert.equal(run(path).uri, path);
  }
  assert.equal(run("/").uri, "/index.html");
  assert.equal(run("/account").uri, "/account/index.html");
  assert.equal(run("/stats/", {}, "www.soundferries.com").headers.location.value, origin + "/stats/");
});

test("only allowlisted page and agent labels reach the crawler log", () => {
  assert.ok(Buffer.byteLength(source) < 10240);
  const logs = [];
  const observe = runInNewContext(source + "\nhandler", { console: { log: line => logs.push(line) } });
  function visit(uri, ua = "Mozilla/5.0 (compatible; OAI-SearchBot/1.0; private)", method = "GET") {
    const headers = { host: { value: "soundferries.com" }, "user-agent": { value: ua } };
    return observe({ request: { uri, method, headers, querystring: { token: { value: "private" } } } });
  }
  for (const path of pages) {
    assert.match(path, /^\/(?:[a-z-]+\/){0,2}$|^\/(robots\.txt|sitemap\.xml|llms\.txt)$/);
    assert.equal(visit(path).uri, run(path).uri);
    assert.equal(logs.pop(), "sf-crawler oai-searchbot " + path);
  }
  assert.equal(pages.filter(p => p.startsWith("/trip/") && p !== "/trip/").length, 38);
  visit("/trip/edmonds-kingston");
  visit("/trip/edmonds-kingston/", "Mozilla/5.0");
  visit("/alerts/", "Googlebot", "HEAD");
  visit("/account/");
  visit("/unsubscribe/");
  visit("/trip/private-value/");
  visit("/sitemap.xml", "fakeGPTBot");
  visit("/llms.txt", "ChatGPT-User/1.0");
  visit("/crossing/port-townsend-coupeville/", "Mozilla/5.0 (compatible; bingbot/2.0)");
  visit("/alerts", "Claude-SearchBot/1.0");
  assert.deepEqual(logs, [
    "sf-crawler chatgpt-user /llms.txt",
    "sf-crawler bingbot /crossing/port-townsend-coupeville/",
    "sf-crawler claude-searchbot /alerts/",
  ]);
});
