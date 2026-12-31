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
    <div className={styles.sound} data-compact={compact} aria-hidden="true">
      <svg viewBox="0 0 1200 320" preserveAspectRatio="xMidYMid slice" className={styles.landscape}>
        <defs>
          <linearGradient id={id + "-sky"} x2="0" y2="1">
            <stop stopColor="var(--sky)" />
            <stop offset=".65" stopColor="var(--horizon)" />
          </linearGradient>
          <linearGradient id={id + "-water"} x2="0" y2="1">
            <stop stopColor="var(--sea)" />
            <stop offset="1" stopColor="var(--water)" />
          </linearGradient>
          <g id={id + "-pines"}>
            <path d="M0 105L560 202V217H0Z" />
            <path d={firs} />
          </g>
        </defs>
        <path fill={`url(#${id}-sky)`} d="M0 0h1200v320H0z" />
        <circle cx="509" cy="111" r="37" fill="#fff1c8" />
        <path fill="#fff7df" opacity=".46" d="M310 103h173q-24-4-51-4l-27-3-32 4zm412 25h147l-35-6-37 3-24-2zM495 62h91l-26-3-17 1-8-2z" />
        <path fill="var(--ridge)" d="M0 153l108-47 144 64 101-29 57 24 57-16 52 12 61-28 18-13 11-2 25-21 13-2 12-8 19 3 14 12 12 3 24 21 23 9 41 26 104-33 61 22 87-55 156 37v98H0z" />
        <path fill="#fff7ed" opacity=".92" d="M553 146l27-13 18-13 11-2 25-21 13-2 12-8 19 3 14 12 12 3 24 21 23 9-40-7-22-17 9 14-29-16 13 17-26-21-12 16 4-15-22 23 5-14-20 18 3-10-14 9-9-1z" />
        <path fill="var(--far)" d="M0 125Q232 107 373 170L449 160 507 169 585 148 670 176 735 154 798 168 883 142 962 164 1200 120V223H0Z" />
        <g fill="var(--near)">
          <use href={"#" + id + "-pines"} />
          <use href={"#" + id + "-pines"} transform="translate(1200 38) scale(-.93 .81)" />
        </g>
        <path fill={`url(#${id}-water)`} d="M0 204h1200v116H0z" />
        <g fill="none" stroke="#fff5d7" strokeLinecap="round">
          <path opacity=".6" d="M463 207h80m-63 4h41m-26 5h42m-77 7h57m-38 8h26m-27 10h58m-36 14h32m-55 10h40" />
          <path opacity=".42" d="M232 214h176m-73 16h79m42 14h-75m221-35h62m72 9h118m-35 6h142m-248 25h143m-89 15h114m-286 10h85m-309-11h114m22 21h47m-327-6h137m415 12h181" />
        </g>
        <path fill="none" stroke="var(--near)" strokeWidth="2" strokeLinecap="round" d="M553 94q7-1 12 5 2-7 10-8m-3-17q4-1 8 3 2-5 7-6m-56 14q4 0 7 3 2-4 7-5" />
      </svg>
      <div className={styles.ferry}>{chimacumSketch}</div>
    </div>
  );
}
