import { memo, type Ref } from "react";
import { random } from "./gpu";
import styles from "./stage.module.css";

// A printable first frame, with only a handful of moving groups after hydration.
function ridge(seed: number, y: number, trees: number) {
  const next = random(seed);
  let d = "M-200 410";
  for (let x = -200; x <= 1400; x += trees ? 3 : 12) {
    const base = Math.round(
      y +
        12 * Math.sin(x * 0.012 + seed) +
        8 * Math.sin(x * 0.024) +
        next() * 4,
    );
    d += "L" + x + " " + base;
    if (trees) d += "l2 -" + Math.floor(3 + next() * trees) + " 2 12";
  }
  return d + "V410Z";
}
export const Sound = memo(function Sound({
  scene,
}: {
  scene: Ref<SVGSVGElement>;
}) {
  const next = random(72);
  return (
    <svg
      className={styles.sound}
      ref={scene}
      role="img"
      aria-label="Illustrated sailing of MV Kitsap across Puget Sound"
      viewBox="0 0 1200 700"
      preserveAspectRatio="xMidYMid slice"
    >
      <defs>
        <linearGradient id="dawn" x2="0" y2="1">
          <stop stopColor="#456585" />
          <stop offset=".58" stopColor="#e3ada0" />
          <stop offset="1" stopColor="#ffdfaf" />
        </linearGradient>
        <linearGradient id="inlet" x2="0" y2="1">
          <stop stopColor="#a5b9bf" />
          <stop offset=".33" stopColor="#4c8396" />
          <stop offset="1" stopColor="#0b3349" />
        </linearGradient>
        <radialGradient id="halo">
          <stop stopColor="#ffdf95" />
          <stop offset="1" stopColor="#ffca87" stopOpacity="0" />
        </radialGradient>
        <pattern
          id="portholes"
          width="8"
          height="8"
          patternUnits="userSpaceOnUse"
        >
          <rect width="6" height="7" rx="1" fill="#244459" />
        </pattern>
        <pattern
          id="rippling"
          width="600"
          height="142"
          patternUnits="userSpaceOnUse"
        >
          {Array.from({ length: 65 }, (_, i) => (
            <path
              key={i}
              d={`M${Math.floor(next() * 560)} ${Math.floor(next() * 142)}l${Math.floor(next() * 37) + 2} -1`}
              stroke={i % 2 ? "#fde5c5" : "#0c3952"}
              strokeOpacity=".31"
            />
          ))}
        </pattern>
        <g id="kitsap">
          <path
            fill="#15303e"
            d="M-117 -14H117L105 -2Q99 2 82 2H-82Q-99 2 -105 -2Z"
          />
          <path
            fill="#f9efdb"
            d="M-113 -15H-91L-84 -36H84L91 -15H113V-12H-113Z"
          />
          <path fill="#146459" d="M-87 -29H87V-25H-87ZM-81 -38H81V-35H-81Z" />
          <path
            fill="url(#portholes)"
            d="M-80 -34H80V-29H-80ZM-72 -24H72V-17H-72Z"
          />
          <path
            fill="#244158"
            d="M-88 -15L-84 -24H-77V-15ZM88 -15L84 -24H77V-15Z"
          />
          {[-1, 1].map((sign) => (
            <g key={sign} transform={`scale(${sign} 1)`}>
              <path fill="#fff4de" d="M36 -37V-45H49L47 -54H70L68 -46V-37Z" />
              <path
                fill="#143846"
                d="M50 -52H68V-47H51ZM47 -56H71V-54H47ZM17 -38L18 -57H26L28 -38Z"
              />
              <path
                stroke="#113546"
                d="M38 -38V-71M32 -61H44M35 -66H41M38 -64L27 -39"
              />
              <path stroke="#ebaa50" strokeWidth="2" d="M18 -51H26" />
              <circle cy="-20" cx="64" r="2.5" fill="#dd6639" />
            </g>
          ))}
        </g>
      </defs>
      <path fill="url(#dawn)" d="M0 0H1200V390H0Z" />
      <circle cx="689" cy="248" r="208" fill="url(#halo)" />
      <circle cx="689" cy="248" r="37" fill="#fff3ca" />
      <path
        fill="#918491"
        d="M0 335L311 260 430 309 520 265 566 218 587 216 602 237 631 259 642 277 744 319 967 263 1200 305V390H0Z"
      />
      <path
        fill="#f9d8bb"
        d="M493 279L566 218 587 216 602 237 631 259 607 249 614 265 579 230 567 252 569 232 534 266 548 245Z"
      />
      <path fill="#676e83" d={ridge(7, 316, 0)} />
      <path fill="#40596b" d={ridge(0, 346, 7)} />
      <g data-bank="">
        <path fill="#1d4050" d={ridge(9, 374, 17)} />
      </g>
      <path fill="url(#inlet)" d="M0 386H1200V700H0Z" />
      <g data-water="">
        <path fill="url(#rippling)" d="M-600 386H1200V700H-600Z" />
      </g>
      <g data-ship="" transform="translate(600 433)">
        <path
          fill="#fff4da"
          opacity=".68"
          d="M115 -3L90 2 -390 10 -180 1 -443 -3 -98 -3 92 -1Z"
        />
        <use href="#kitsap" transform="scale(1 -.54)" opacity=".22" />
        <use href="#kitsap" />
      </g>
    </svg>
  );
});
export function illustrate(svg: SVGSVGElement, seconds: number, time: number) {
  const distance = seconds / 3600;
  svg
    .querySelector("[data-bank]")
    ?.setAttribute("transform", `translate(${-180 * distance} 0)`);
  svg
    .querySelector("[data-water]")
    ?.setAttribute("transform", `translate(${600 - ((time * 13) % 600)} 0)`);
  svg
    .querySelector("[data-ship]")
    ?.setAttribute(
      "transform",
      `translate(${577 + 46 * distance} ${433 + 1.2 * Math.sin(time * 1.5)}) rotate(${0.42 * Math.sin(time)})`,
    );
}
