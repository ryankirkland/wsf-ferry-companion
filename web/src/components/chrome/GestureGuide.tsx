import styles from "./gesture.module.css";

// The contact point is the same for both hands. Mirror only the artwork
// so the two fingertips can meet without the palms crossing.
function Finger() {
  return (
    <svg viewBox="0 0 100 100" fill="none" aria-hidden="true">
      <circle cx="50" cy="18" r="16" fill="var(--accent)" fillOpacity=".45" stroke="white" strokeWidth="2" />
      <circle cx="50" cy="18" r="11" fill="var(--accent)" />
      <g stroke="#143b40" strokeWidth="2.7" strokeLinejoin="round" strokeLinecap="round">
        <path fill="#fffdf6" d="M47 86c-2-9-11-17-15-25l-8-16c-2.5-6 4-10 9-5l11 13V19a6 6 0 0 1 12 0v19a6 6 0 0 1 12 0v4a5.8 5.8 0 0 1 11.6 0v5a5.5 5.5 0 0 1 11 0v14c0 10-6 17-6 25Z" />
        <path d="M56 38v10m12-6v8m11.6-3v6" />
        <rect x="44" y="83" width="43" height="12" rx="4" fill="var(--accent)" />
      </g>
    </svg>
  );
}

export function GestureGuide({ action }: { action: "drag" | "in" | "out" }) {
  return (
    <div className={styles.guide} data-gesture={action} aria-hidden="true">
      <Finger />
      {action !== "drag" && <Finger />}
    </div>
  );
}
