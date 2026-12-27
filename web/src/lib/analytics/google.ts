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

// The stream can automatically read the document URL even when given an
// explicit page_location. Give it a fresh, query-free document per view.
// This is same-origin, not a security sandbox for untrusted scripts.
let current: HTMLIFrameElement | undefined;

export function googlePageview(pathname: string) {
  const path = pathname.replace(/\/?$/, "/");
  const pair = path.match(/^\/trip\/([a-z-]+)\/$/)?.[1];
  const eligible = googleAllowed() && location.origin === origin &&
    (["/", "/trip/", "/stats/", "/crossing/"].includes(path) || (pair && Object.hasOwn(PAIRS, pair)));
  if (eligible && current?.dataset.path === path) return;
  current?.remove();
  current = undefined;
  if (!eligible) return;

  const frame = document.createElement("iframe");
  current = frame;
  frame.hidden = true;
  frame.title = "Analytics";
  frame.dataset.path = path;
  frame.referrerPolicy = "no-referrer";
  frame.src = "/measurement.html";
  frame.onload = () => {
    const view = frame.contentWindow;
    if (!view || !frame.contentDocument || frame !== current || !googleAllowed()) return;
    if (view.location.pathname !== "/measurement.html") return;
    view.history.replaceState(null, "", path);
    view.document.title = document.title;
    const tagWindow = view as Window & { gtag?: (...args: unknown[]) => void };
    if (!tagWindow.gtag) return;
    tagWindow.gtag("config", id, {
      allow_google_signals: false,
      allow_ad_personalization_signals: false,
    });
    const script = view.document.createElement("script");
    script.referrerPolicy = "no-referrer";
    script.src = "https://www.googletagmanager.com/gtag/js?id=" + id;
    view.document.head.append(script);
  };
  document.body.append(frame);
}
