import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { runInNewContext } from "node:vm";

const origin = "https://soundferries.com";
const source = readFileSync(new URL("./index-rewrite.js.tftpl", import.meta.url), "utf8")
  .replaceAll("${domain}", "soundferries.com");
const handler = runInNewContext(source + "\nhandler");
const run = (uri, querystring = {}, host = "soundferries.com") =>
  handler({ request: { uri, headers: { host: { value: host } }, querystring } });

test("schedule aliases permanently redirect once before the S3 rewrite", () => {
  for (const path of ["/trip", "/trip/anacortes-friday-harbor", "/trip/coupeville-port-townsend"]) {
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
  for (const path of ["/trip/index.txt", "/trip/seattle-bremerton/index.txt", "/measurement.html",
    "/data/pairs/index.json", "/sitemap.xml", "/_next/static/app.js"]) {
    assert.equal(run(path).uri, path);
  }
  assert.equal(run("/").uri, "/index.html");
  assert.equal(run("/account").uri, "/account/index.html");
  assert.equal(run("/stats/", {}, "www.soundferries.com").headers.location.value, origin + "/stats/");
});
