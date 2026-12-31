import palette from "@/components/chrome/shoreline.module.css";
import { useId } from "react";
import { chimacumSketch } from "./ChimacumSketch";
import styles from "./welcome.module.css";

// A continuous shoreline behind the picker. The wide composition crops to
// the central mountain and ferry on phones.
const firs = Array.from({ length: 94 }, (_, i) => {
  const x = i * 6;
  const h = 6 + (i * 43 % 17);
  const y = 200 - (560 - x) * .18 + Math.sin(x / 51) * 7;
  return `M${x} ${y - h}l-5 ${h + 19}h10Z`;
}).join("");

export function WelcomeSound({ compact = false }: { compact?: boolean }) {
  const id = useId();
  return (
    <div className={styles.sound + " " + palette.shoreline} data-compact={compact} aria-hidden="true">
      <svg viewBox="0 0 1200 320" preserveAspectRatio="xMidYMid slice" className={styles.landscape}>
        <defs>
          <linearGradient id={id + "-sky"} x2="0" y2="1">
            <stop stopColor="var(--sky)" />
            <stop offset=".65" stopColor="var(--horizon)" />
          </linearGradient>
          <linearGradient id={id + "-water"} x2="0" y2="1">
            <stop stopColor="var(--sea)" />
            <stop offset="1" stopColor="var(--deep)" />
          </linearGradient>
          <g id={id + "-pines"}>
            <path d="M0 105L560 202V217H0Z" />
            <path d={firs} />
          </g>
        </defs>
        <path fill={`url(#${id}-sky)`} d="M0 0h1200v320H0z" />
        <g className={styles.stars} fill="#e5f5ff">
          <path d="M521 66a28 28 0 1 0 17 43 25 25 0 0 1-17-43Z" />
          <path stroke="#e5f5ff" strokeLinecap="round" strokeWidth="3"
            d="M370 67h.1M456 101h.1M540 32h.1M615 64h.1M719 47h.1M775 91h.1M853 41h.1" />
          <path d="m472 43 2 7 6 2-6 2-2 7-2-7-6-2 6-2zM689 58l1 5 5 1-5 1-1 5-1-5-5-1 5-1z" />
        </g>
        <circle className={styles.daylight + " " + styles.sun} cx="509" cy="105" r="36" fill="#fff4ca" />
        <path className={styles.daylight} fill="#fff7df" opacity=".46" d="M310 103h173q-24-4-51-4l-27-3-32 4zm412 25h147l-35-6-37 3-24-2zM495 62h91l-26-3-17 1-8-2z" />
        <path fill="var(--ridge)" d="M0 153l108-47 144 64 101-29 57 24 57-16 52 12 61-28 18-13 11-2 25-21 13-2 12-8 19 3 14 12 12 3 24 21 23 9 41 26 104-33 61 22 87-55 156 37v98H0z" />
        <path fill="var(--glint)" opacity=".92" d="M553 146l27-13 18-13 11-2 25-21 13-2 12-8 19 3 14 12 12 3 24 21 23 9-40-7-22-17 9 14-29-16 13 17-26-21-12 16 4-15-22 23 5-14-20 18 3-10-14 9-9-1z" />
        <path fill="var(--far)" d="M0 125Q232 107 373 170L449 160 507 169 585 148 670 176 735 154 798 168 883 142 962 164 1200 120V223H0Z" />
        <g fill="var(--near)">
          <use href={"#" + id + "-pines"} />
          <use href={"#" + id + "-pines"} transform="translate(1200 38) scale(-.93 .81)" />
        </g>
        <path fill={`url(#${id}-water)`} d="M0 204h1200v116H0z" />
        <g fill="none" stroke="var(--glint)" strokeLinecap="round">
          <path opacity=".6" d="M463 207h80m-63 4h41m-26 5h42m-77 7h57m-38 8h26m-27 10h58m-36 14h32m-55 10h40" />
          <path opacity=".42" d="M232 214h176m-73 16h79m42 14h-75m221-35h62m72 9h118m-35 6h142m-248 25h143m-89 15h114m-286 10h85m-309-11h114m22 21h47m-327-6h137m415 12h181" />
        </g>
        <path className={styles.daylight} fill="none" stroke="var(--near)" strokeWidth="2" strokeLinecap="round" d="M553 94q7-1 12 5 2-7 10-8m-3-17q4-1 8 3 2-5 7-6m-56 14q4 0 7 3 2-4 7-5" />
      </svg>
      <div className={styles.ferry}>{chimacumSketch}</div>
    </div>
  );
}
