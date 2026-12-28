import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";

// The deploy uploads _next/static first and retains old revisions.
// Keep a single snapshot so a terrain rebuild cannot change the bytes
// between hashing and export.
const files = readdirSync("public/crossing")
  .filter((name) => /\.(gz|json)$/.test(name))
  .sort()
  .map((name) => ({
    name,
    bytes: readFileSync("public/crossing/" + name),
  }));
const digest = createHash("sha256");
for (const { name, bytes } of files)
  digest.update(name + ":" + bytes.length + ":").update(bytes);
const path =
  "/_next/static/crossing/" + digest.digest("hex").slice(0, 20) + "/";
execFileSync("next", ["build"], {
  stdio: "inherit",
  env: { ...process.env, NEXT_PUBLIC_CROSSING_PATH: path },
});
mkdirSync("out" + path, { recursive: true });
for (const { name, bytes } of files) writeFileSync("out" + path + name, bytes);
