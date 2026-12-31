// Compare public content, ignoring build IDs and JS chunk churn.
// Keep hashes in the same immutable build artifact as the pages they describe.
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";

const manifest = "timetable-hashes.json";
const host = "https://soundferries.com";
const sitemap = readFileSync("out/sitemap.xml", "utf8");
const current = {};
for (const [, slug] of sitemap.matchAll(/<loc>https:\/\/soundferries\.com\/trip\/([a-z-]+)\/<\/loc>/g)) {
  const html = readFileSync(`out/trip/${slug}/index.html`, "utf8");
  // Kitsap-only pages intentionally have no WSF service-day document.
  if (html.includes('data-fast-ferry-only="true"')) continue;
  const timetable = html.match(/<details[^>]* data-timetable="[^"]+"[^>]*>[\s\S]*?<\/details>/)?.[0];
  if (!timetable) throw new Error(`Missing timetable for ${slug}`);
  current[`${host}/trip/${slug}/`] = createHash("sha256").update(timetable).digest("hex");
}
if (!Object.keys(current).length) throw new Error("No routes in the sitemap");
// Include the MCP guide when its text, links or structured data change.
// The illustrated header contains generated SVG IDs and CSS module names.
const guide = readFileSync("out/mcp/index.html", "utf8");
const article = guide.match(/<article\b[^>]*>([\s\S]*?)<\/article>/)?.[1];
if (!article?.includes("check_crossing")) throw new Error("Missing MCP reference");
const content = article.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ");
const links = [...article.matchAll(/<a\b[^>]*\shref="([^"]+)"/g)].map(match => match[1]);
current[host + "/mcp/"] = createHash("sha256").update(JSON.stringify([content, links])).digest("hex");
const json = JSON.stringify(current);
writeFileSync("out/" + manifest, json);
console.log("digest=" + createHash("sha256").update(json).digest("hex"));

let previous = {};
try {
  const response = await fetch(host + "/" + manifest, { signal: AbortSignal.timeout(10000) });
  if (response.ok) previous = await response.json();
  else if (response.status !== 404) throw new Error(String(response.status));
} catch (error) {
  console.warn("Unable to compare published timetables. Sending all routes.", error);
}
const urls = Object.keys(current).filter(url => current[url] !== previous?.[url]);
console.log("urls=" + JSON.stringify(urls));
