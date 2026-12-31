import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import styles from "./controls.module.css";

// A native popover handles light dismissal and Escape without unmounting
// the progress input or interrupting the live sailing subscription.
export function ControlDrawer({ children, unavailable }: { children: ReactNode; unavailable: boolean }) {
  const path = usePathname();
  return (
    <>
      <button
        className={styles.trigger}
        data-guide={unavailable ? "noScene" : "scene"}
        aria-label="Open crossing controls"
        title="Crossing controls"
        popoverTarget="crossing-controls"
      >
        <svg
          aria-hidden="true"
          width="22"
          height="22"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
        >
          <path d="M3 6h3m5 0h10M3 12h10m5 0h3M3 18h5m5 0h8" />
          <circle cx="8.5" cy="6" r="2.5" />
          <circle cx="15.5" cy="12" r="2.5" />
          <circle cx="10.5" cy="18" r="2.5" />
        </svg>
      </button>
      <section
        id="crossing-controls"
        className={styles.drawer}
        aria-label="Crossing controls"
        popover="auto"
        onToggle={event => {
          const drawer = event.currentTarget;
          if (drawer.matches(":popover-open")) {
            drawer.querySelector('[data-guide="deck"]')?.scrollIntoView({ block: "center" });
          }
        }}
      >
        <header>
          <h2>Crossing controls</h2>
          <button
            aria-label="Close crossing controls"
            popoverTarget="crossing-controls"
            popoverTargetAction="hide"
          >
            <svg aria-hidden="true" width="20" height="20" viewBox="0 0 20 20">
              <path
                d="m4 4 12 12M16 4 4 16"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
              />
            </svg>
          </button>
        </header>
        {children}
        <a href={"/feedback/?from=" + encodeURIComponent(path)}>Send feedback</a>
      </section>
    </>
  );
}
