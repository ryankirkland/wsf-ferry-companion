import { optedOut } from "./choice";
import { acquisition } from "./acquisition";
import { GOOGLE_CONSENT_KEY, readStorage } from "@/lib/storage";
import { ROUTES } from "@/lib/trip/routes";
import { origin } from "@/lib/site-metadata";

const id = process.env.NEXT_PUBLIC_GA_ID ?? "";
export const googleConfigured = /^G-[A-Z0-9]{10}$/.test(id);

function allowed() {
  return googleConfigured && !optedOut() && readStorage(GOOGLE_CONSENT_KEY) === "1";
}

type Tag = (...args: unknown[]) => void;
type Params = Record<string, string | number>;
type Action =
  | ["search", { search_term: string }]
  | ["select_content", { content_type: "vessel" | "navigation"; content_id: string }]
  | ["select_rider_mode", { rider_mode: "walk" | "drive" }]
  | ["view_fares", { rider_mode: "walk" | "drive" }]
  | ["change_date", { day_type: "today" | "future" }]
  | ["alert_subscribe" | "alert_attempt", { ferry_route: string }]
  | ["scroll", { percent_scrolled: number }]
  | ["click", { link_domain: string; outbound: string }];

function publicPath(path: string) {
  const pair = path.match(/^\/trip\/([a-z-]+)\/$/)?.[1];
  return ["/", "/trip/", "/stats/", "/crossing/", "/alerts/", "/ambient/"].includes(path)
    || !!(pair && Object.hasOwn(ROUTES, pair));
}

// Keep one document alive across public SPA navigations so queued clicks,
// engagement and session attribution survive a route change.
let frame: HTMLIFrameElement | undefined;
let path = "";
let tag: Tag | undefined;
let pending: [string, Params][] = [];
let firstView = true;

function event(name: string, params: Params) {
  const route = path.split("/")[2];
  const values = {
    page_location: origin + path,
    page_title: document.title,
    ...(route && { ferry_route: route }),
    ...params,
  };
  // A blocked or broken third-party script must never interrupt a rider action.
  send(name, values);
}

function send(name: string, values: Params) {
  if (tag) {
    try { tag("event", name, values); } catch { /* Drop the event. */ }
  } else if (pending.length < 50) pending.push([name, values]);
}

export function googleEvent(...[name, params]: Action) {
  if (frame && allowed()) event(name, params);
}

export function googlePageview(pathname: string) {
  const next = pathname.replace(/\/?$/, "/");
  if (!allowed() || location.origin !== origin || !publicPath(next)) {
    frame?.remove();
    frame = tag = undefined;
    path = "";
    pending = [];
    return;
  }
  if (next === path) return;
  const previous = path;
  path = next;
  if (frame) {
    event("page_view", { page_referrer: origin + previous });
    return;
  }

  const landing = next + (firstView ? acquisition(location.search, document.referrer) : "");
  firstView = false;
  const title = document.title;
  const doc = document.createElement("iframe");
  frame = doc;
  doc.hidden = true;
  doc.title = "Analytics";
  doc.referrerPolicy = "no-referrer";
  doc.src = "/measurement.html";
  doc.onload = () => {
    const view = doc.contentWindow as (Window & { gtag?: Tag }) | null;
    if (!view || !doc.contentDocument || doc !== frame || !allowed()) return;
    if (view.location.pathname !== "/measurement.html" || !view.gtag) return;
    view.history.replaceState(null, "", landing);
    view.document.title = title;
    view.gtag("config", id, { allow_google_signals: false, allow_ad_personalization_signals: false });
    const script = view.document.createElement("script");
    // Until load, gtag is only a stub that pushes into an unbounded array.
    script.onerror = () => {
      if (doc !== frame) return;
      pending = [];
      tag = () => {};
    };
    script.onload = () => {
      if (doc !== frame || !allowed() || !view.gtag) return;
      tag = view.gtag;
      const queued = pending;
      pending = [];
      for (const [name, params] of queued) send(name, params);
    };
    script.referrerPolicy = "no-referrer";
    script.src = "https://www.googletagmanager.com/gtag/js?id=" + id;
    view.document.head.append(script);
  };
  document.body.append(doc);
}
