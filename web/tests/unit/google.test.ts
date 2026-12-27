import { afterEach, expect, it, vi } from "vitest";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.resetModules();
});

it("only loads the tag in a clean document with permission on a public route", async () => {
  vi.stubEnv("NEXT_PUBLIC_GA_ID", "G-TEST123456");
  const storage = new Map([["wsf_analytics_consent_seen", "1"]]);
  const append = vi.fn();
  const load = vi.fn();
  const replaceState = vi.fn();
  const remove = vi.fn();
  const frame = {
    contentDocument: {}, dataset: {}, remove, onload: () => {}, referrerPolicy: "",
    contentWindow: {
      location: { pathname: "/measurement.html" },
      history: { replaceState },
      document: { head: { append: load }, createElement: () => ({}) },
      gtag: vi.fn(),
    },
  };
  vi.stubGlobal("window", { localStorage: { getItem: (key: string) => storage.get(key) } });
  vi.stubGlobal("document", { body: { append }, createElement: () => frame });
  vi.stubGlobal("location", { origin: "https://soundferries.com", search: "?private=secret" });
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
  expect(append).toHaveBeenCalledTimes(1);
  expect(frame.referrerPolicy).toBe("no-referrer");
  frame.onload();
  expect(replaceState).toHaveBeenCalledWith(null, "", "/trip/");
  expect(load).toHaveBeenCalledTimes(1);
  googlePageview("/account/");
  expect(remove).toHaveBeenCalledOnce();
  googlePageview("/trip/seattle-bremerton/");
  expect(append).toHaveBeenCalledTimes(2);
  storage.set("wsf_analytics_optout", "1");
  frame.onload();
  expect(load).toHaveBeenCalledTimes(1);
  googlePageview("/");
  expect(remove).toHaveBeenCalledTimes(2);
  expect(append).toHaveBeenCalledTimes(2);
});
