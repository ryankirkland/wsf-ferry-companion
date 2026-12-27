import {
  ANALYTICS_OPTOUT_KEY, CONSENT_SEEN_KEY, GOOGLE_CONSENT_KEY, readStorage, writeStorage,
} from "@/lib/storage";

let sessionOptOut = false;
let dismissed = false;

export function optedOut() {
  return sessionOptOut || readStorage(ANALYTICS_OPTOUT_KEY) === "1";
}

export function needsChoice(google: boolean) {
  return !dismissed && !optedOut() &&
    (google ? !readStorage(GOOGLE_CONSENT_KEY) : readStorage(CONSENT_SEEN_KEY) !== "1");
}

export function chooseAnalytics(choice: "off" | "local" | "google") {
  dismissed = true;
  if (choice === "off") {
    sessionOptOut = true;
    writeStorage(ANALYTICS_OPTOUT_KEY, "1");
  }
  if (choice !== "local") writeStorage(GOOGLE_CONSENT_KEY, choice === "google" ? "1" : "0");
  writeStorage(CONSENT_SEEN_KEY, "1");
  window.dispatchEvent(new Event("analytics-choice"));
}

export function subscribeChoice(sync: () => void) {
  window.addEventListener("storage", sync);
  window.addEventListener("analytics-choice", sync);
  return () => {
    window.removeEventListener("storage", sync);
    window.removeEventListener("analytics-choice", sync);
  };
}
