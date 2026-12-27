import { acquisition } from "@/lib/analytics/acquisition";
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
  const script = { onload: () => {}, onerror: () => {} };
  const load = vi.fn();
  const replaceState = vi.fn();
  const remove = vi.fn();
  const frame = {
    contentDocument: {}, dataset: {}, remove, onload: () => {}, referrerPolicy: "",
    contentWindow: {
      location: { pathname: "/measurement.html" },
      history: { replaceState },
      document: { head: { append: load }, createElement: () => script },
      gtag: vi.fn(),
    },
  };
  vi.stubGlobal("window", { localStorage: { getItem: (key: string) => storage.get(key) } });
  vi.stubGlobal("document", { body: { append }, createElement: () => frame });
  vi.stubGlobal("location", { origin: "https://soundferries.com", search: "?private=secret" });
  const { googlePageview, googleEvent } = await import("@/lib/analytics/google");
  googlePageview("/");
  expect(append).not.toHaveBeenCalled();
  storage.set("fs.google-analytics:v2", "1");
  for (const path of ["/account", "/unsubscribe/", "/admin/analytics", "/trip/unknown/"]) {
    googlePageview(path);
  }
  expect(append).not.toHaveBeenCalled();
  googlePageview("/trip");
  googlePageview("/trip/");
  expect(append).toHaveBeenCalledTimes(1);
  expect(frame.referrerPolicy).toBe("no-referrer");
  googleEvent("search", { search_term: "seattle-bremerton" });
  googlePageview("/trip/seattle-bremerton/");
  frame.onload();
  const calls = frame.contentWindow.gtag;
  expect(calls).toHaveBeenCalledOnce();
  script.onload();
  expect(calls).toHaveBeenCalledWith("event", "search", expect.objectContaining({
    search_term: "seattle-bremerton", page_location: "https://soundferries.com/trip/",
  }));
  expect(calls).toHaveBeenCalledWith("event", "page_view", expect.objectContaining({
    ferry_route: "seattle-bremerton", page_referrer: "https://soundferries.com/trip/",
  }));
  googleEvent("view_fares", { rider_mode: "drive" });
  expect(calls).toHaveBeenCalledTimes(4);
  expect(replaceState).toHaveBeenCalledWith(null, "", "/trip/");
  expect(load).toHaveBeenCalledTimes(1);
  googlePageview("/account/");
  expect(remove).toHaveBeenCalledOnce();
  googleEvent("view_fares", { rider_mode: "drive" });
  expect(calls).toHaveBeenCalledTimes(4);
  googlePageview("/trip/seattle-bremerton/");
  expect(append).toHaveBeenCalledTimes(2);
  frame.onload();
  script.onerror();
  for (let i = 0; i < 100; i++) googleEvent("view_fares", { rider_mode: "walk" });
  expect(calls).toHaveBeenCalledTimes(5);
  storage.set("wsf_analytics_optout", "1");
  frame.onload();
  expect(load).toHaveBeenCalledTimes(2);
  googlePageview("/");
  expect(remove).toHaveBeenCalledTimes(2);
  expect(append).toHaveBeenCalledTimes(2);
});

it("retains campaign labels or external domains without arbitrary URLs or credentials", () => {
  expect(acquisition("?utm_source=mail&utm_medium=email&utm_campaign=winter+guide&email=a@b.com&token=secret", "https://example.org/"))
    .toBe("?utm_source=mail&utm_medium=email&utm_campaign=winter+guide");
  expect(acquisition("?utm_source=foo%40bar.com&utm_id=123456789", "https://www.google.com/search?q=private"))
    .toBe("?utm_source=google&utm_medium=organic");
  expect(acquisition("", "https://chatgpt.com/c/secret")).toBe("?utm_source=chatgpt.com&utm_medium=referral");
  for (const source of ["", "invalid", "https://soundferries.com/account", "http://127.0.0.1/"]) {
    expect(acquisition("", source)).toBe("");
  }
});
