"use client";

import { googleConfigured } from "@/lib/analytics/google";
import { useSyncExternalStore } from "react";
import { chooseAnalytics, needsChoice, optedOut, subscribeChoice } from "@/lib/analytics/choice";
import styles from "./consent-banner.module.css";

export function ConsentBanner() {
  const visible = useSyncExternalStore(subscribeChoice, needsChoice, () => false);
  if (!googleConfigured || !visible) return null;

  return (
    <div className={styles.banner} role="status" data-testid="consent-banner">
      <p className={styles.copy}>
        Allow Google Analytics cookies to measure referrals, page views and actions? No ads.
      </p>
      <div className={styles.actions}>
        <button type="button" className={styles.optOut} onClick={() => chooseAnalytics("off")}>
          Opt out
        </button>
        <button type="button" className={styles.gotIt} onClick={() => chooseAnalytics("google")}>
          Allow Google
        </button>
      </div>
    </div>
  );
}

export function AnalyticsSettings() {
  const disabled = useSyncExternalStore(subscribeChoice, optedOut, () => false);
  if (!googleConfigured) return null;
  return (
    <>
      With permission, Google Analytics uses cookies to measure referrals, page views and actions
      such as searches and alert signups.{" "}
      <a href="https://policies.google.com/technologies/partner-sites">How Google uses data</a>.{" "}
      {disabled ? "Analytics off on this browser." : (
        <button type="button" className={styles.optOut} onClick={() => chooseAnalytics("off")}>
          Turn off Google Analytics
        </button>
      )}
    </>
  );
}
