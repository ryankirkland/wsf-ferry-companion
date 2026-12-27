import { optedOut } from "./choice";
import { GOOGLE_CONSENT_KEY, readStorage } from "@/lib/storage";
import { PAIRS } from "@/lib/trip/pairs";
import { origin } from "@/lib/site-metadata";

const id = process.env.NEXT_PUBLIC_GA_ID ?? "";
export const googleConfigured = /^G-[A-Z0-9]{10}$/.test(id);

export function googleAllowed() {
  return googleConfigured && !optedOut()
    && readStorage(GOOGLE_CONSENT_KEY) === "1";
}

declare global {
  interface Window {
    dataLayer?: IArguments[];
    [key: `ga-disable-${string}`]: boolean;
  }
}

// gtag consumes the arguments object, including commands queued before load.
function tag(...args: unknown[]) {
  const layer = (window.dataLayer ??= []);
  // eslint-disable-next-line prefer-rest-params
  if (args.length) layer.push(arguments);
}

let loaded = false;
let lastPath = "";

export function googlePageview(pathname: string) {
  const path = pathname.replace(/\/?$/, "/");
  const pair = path.match(/^\/trip\/([a-z-]+)\/$/)?.[1];
  const eligible = googleAllowed() && location.origin === origin &&
    (["/", "/trip/", "/stats/", "/crossing/"].includes(path) || (pair && Object.hasOwn(PAIRS, pair)));
  if (!eligible) {
    lastPath = "";
    if (loaded) window[`ga-disable-${id}`] = true;
    return;
  }
  if (lastPath === path) return;
  window[`ga-disable-${id}`] = false;
  const referrer = document.referrer ? new URL(document.referrer).origin : "";
  if (!loaded) {
    tag("consent", "default", {
      analytics_storage: "granted", ad_storage: "denied",
      ad_user_data: "denied", ad_personalization: "denied",
    });
    tag("js", new Date());
    tag("config", id, {
      send_page_view: false,
      allow_google_signals: false,
      allow_ad_personalization_signals: false,
      page_location: origin + path,
      page_referrer: referrer,
    });
    const script = document.createElement("script");
    script.async = true;
    script.referrerPolicy = "no-referrer";
    script.src = "https://www.googletagmanager.com/gtag/js?id=" + id;
    document.head.append(script);
    loaded = true;
  }
  tag("event", "page_view", {
    page_location: origin + path,
    page_referrer: lastPath ? origin + lastPath : referrer,
  });
  lastPath = path;
}
