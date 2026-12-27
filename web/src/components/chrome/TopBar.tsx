"use client";

import type { ModePreference } from "@/hooks/use-mode";
import { Clock } from "./Clock";
import { ModeSwitcher } from "./ModeSwitcher";
import { brand } from "@/components/chrome/Brand";
import styles from "./chrome.module.css";

export function TopBar({
  pref,
  onModeChange,
}: {
  pref: ModePreference;
  onModeChange: (p: ModePreference) => void;
}) {
  return (
    <header className={styles.topbar}>
      <h1 className={styles.wordmark}>{brand}</h1>
      <div className={styles.controls}>
        <div className={styles.desktopModes}><ModeSwitcher pref={pref} onChange={onModeChange} /></div>
        <button className={styles.palette} aria-label="Map appearance" popoverTarget="appearance">
          <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
            <circle cx="12" cy="12" r="9" /><path fill="currentColor" d="M12 3a9 9 0 0 0 0 18Z"/>
          </svg>
        </button>
        <div id="appearance" popover="auto" className={styles.appearance}>
          <ModeSwitcher pref={pref} onChange={(mode) => {
            onModeChange(mode);
            document.getElementById("appearance")?.hidePopover();
          }} />
        </div>
        <Clock />
      </div>
    </header>
  );
}
