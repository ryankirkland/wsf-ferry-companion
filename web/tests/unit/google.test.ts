import { afterEach, expect, it, vi } from "vitest";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.resetModules();
});

it("requires separate permission, strips referrers and limits manual views to public routes", async () => {
  vi.stubEnv("NEXT_PUBLIC_GA_ID", "G-TEST123456");
  const storage = new Map([["wsf_analytics_consent_seen", "1"]]);
  const append = vi.fn();
  const dataLayer: IArguments[] = [];
  vi.stubGlobal("window", { localStorage: { getItem: (key: string) => storage.get(key) }, dataLayer });
  vi.stubGlobal("document", {
    head: { append }, createElement: () => ({}), referrer: "https://example.org/private?token=test",
  });
  vi.stubGlobal("location", { origin: "https://soundferries.com" });
  const { googlePageview } = await import("@/lib/analytics/google");
  googlePageview("/");
  expect(append).not.toHaveBeenCalled();
  storage.set("fs.google-analytics:v1", "1");
  for (const path of ["/account", "/alerts/", "/unsubscribe/", "/admin/analytics", "/trip/unknown/"]) {
    googlePageview(path);
  }
  expect(append).not.toHaveBeenCalled();
  googlePageview("/trip");
  googlePageview("/trip/");
  googlePageview("/trip/seattle-bremerton/");
  expect(append).toHaveBeenCalledTimes(1);
  expect(dataLayer.filter(args => args[1] === "page_view")).toHaveLength(2);
  expect(JSON.stringify(dataLayer)).not.toContain("private");
  googlePageview("/account/");
  expect(window["ga-disable-G-TEST123456"]).toBe(true);
  storage.set("wsf_analytics_optout", "1");
  googlePageview("/");
  expect(window["ga-disable-G-TEST123456"]).toBe(true);
});
