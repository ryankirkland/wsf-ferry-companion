import palette from "@/components/chrome/shoreline.module.css";
import { profileFor } from "./passengerProfile";
import type { Model } from "./passengerRoutes";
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
  model,
}: {
  scene: Ref<SVGSVGElement>;
  model: Model;
}) {
  const p = profileFor(model);
  const next = random(72);
  return (
    <svg
      className={styles.sound + " " + palette.shoreline}
      ref={scene}
      role="img"
      aria-label={
        "Illustrated sailing of MV " + model.name + " across Puget Sound"
      }
      viewBox="0 0 1200 700"
      preserveAspectRatio="xMidYMid slice"
    >
      <defs>
        <linearGradient id="sky" x2="0" y2="1">
          <stop stopColor="var(--sky)" />
          <stop offset=".78" stopColor="var(--horizon)" />
          <stop offset="1" stopColor="var(--glint)" />
        </linearGradient>
        <linearGradient id="inlet" x2="0" y2="1">
          <stop stopColor="var(--sea)" />
          <stop offset=".33" stopColor="var(--deep)" />
          <stop offset="1" stopColor="#0b3349" />
        </linearGradient>
        <radialGradient id="halo">
          <stop stopColor="var(--glint)" />
          <stop offset="1" stopColor="var(--glint)" stopOpacity="0" />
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
        {"design" in model ? (
          <g
            id="vessel"
            data-class={model.slug}
            transform={`scale(${model.lengthM / 37} 1)`}
          >
            <path fill="#173648" d="M-115 -18H118L108 0H-107Z" />
            <path
              fill="#05829d"
              d="M-114 -17Q-58 -28 4 -13T116 -19L112 -10Q65 -3 0 -10T-111 -7Z"
            />
            <path fill="#f2f1eb" d="M-113 -18V-25H-85V-48H61L109 -18Z" />
            <path fill="#253d4a" d="M-82 -42H59L74 -30H-82Z" />
            <path
              fill={model.design === "rich-passage" ? "#dce5e5" : "#eb562a"}
              d="M-3 -48V-65H48L62 -48Z"
            />
            <path fill="#153547" d="M2 -62H46L51 -55H2Z" />
            <path stroke="#244456" d="M19 -65V-84M10 -73H29M21 -78H27" />
          </g>
        ) : (
          <g
            id="vessel"
            data-class={model.slug}
            transform={`scale(${p.longitudinal} 1)`}
          >
            <path
              fill="#15303e"
              d="M-117 -10H117L105 -2Q99 2 82 2H-82Q-99 2 -105 -2Z"
            />
            <path fill="#086043" d="M-110 -14H110V-9H-110Z" />
            <path
              fill="#f9efdb"
              d="M-106 -14L-96 -32H-80L-74 -42H74L80 -32H96L106 -14Z"
            />
            <path fill="#146459" d="M-81 -42H81V-39H-81Z" />
            <path fill="url(#portholes)" d="M-74 -38H74V-33H-74Z" />
            {[p.lower, p.upper].map((run, i) =>
              run < 0 ? null : (
                <rect
                  key={i}
                  x={-(run + 0.4) * p.pitch * 2.34}
                  width={(run + 0.4) * p.pitch * 4.68}
                  y={-21 - i * 6}
                  height="4.5"
                  fill="url(#portholes)"
                />
              ),
            )}
            {p.roof > 0 && (
              <g transform={`scale(${model.slug === "super" ? 1 : 0.46} 1)`}>
                <path fill="#fff4de" d="M-63 -42V-50H63V-42Z" />
                <path fill="url(#portholes)" d="M-61 -48H61V-44H-61Z" />
              </g>
            )}
            <g transform={`translate(0 ${-p.roof * 2.8}) scale(${p.stack} 1)`}>
              <path fill="#fff4de" d="M-11 -42L-8 -54H8L11 -42Z" />
              <path fill="#162936" d="M-9 -52H9V-55H-9Z" />
              <circle cy="-48" r="2.7" fill="#0a6953" />
              {Array.from({ length: p.vents }, (_, i) => (
                <rect
                  key={i}
                  x={-8 + (16 * (i + 0.5)) / p.vents - 0.85}
                  y="-58"
                  width="1.7"
                  height="3"
                  fill="#182f39"
                />
              ))}
            </g>
            {[-1, 1].map((sign) => (
              <g key={sign} transform={`scale(${sign} 1)`}>
                <path fill="#fff4de" d="M61 -41V-52H78V-40Z" />
                <g transform={`translate(0 ${-2 * p.bridge})`}>
                  <path fill="#fff4de" d="M60 -47L58 -58H81L79 -47Z" />
                  <path
                    fill="#143846"
                    d="M60 -56H79V-51H61ZM56 -60H82V-57H56Z"
                  />
                  <path
                    stroke="#113546"
                    d="M53 -39L56 -74M49 -62H62M52 -68H60M55 -65L44 -41"
                  />
                  <circle cx="70" cy="-47" r="1.9" fill="#dd6639" />
                </g>
              </g>
            ))}
          </g>
        )}
      </defs>
      <path fill="url(#sky)" d="M0 0H1200V390H0Z" />
      <circle cx="689" cy="248" r="208" fill="url(#halo)" />
      <circle cx="689" cy="248" r="37" fill="var(--glint)" />
      <path
        fill="var(--ridge)"
        d="M0 335L311 260 430 309 520 265 566 218 587 216 602 237 631 259 642 277 744 319 967 263 1200 305V390H0Z"
      />
      <path
        fill="var(--glint)"
        d="M493 279L566 218 587 216 602 237 631 259 607 249 614 265 579 230 567 252 569 232 534 266 548 245Z"
      />
      <path fill="var(--far)" d={ridge(7, 316, 0)} />
      <path fill="var(--near)" d={ridge(0, 346, 7)} />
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
        <use href="#vessel" transform="scale(1 -.54)" opacity=".22" />
        <use href="#vessel" />
      </g>
    </svg>
  );
});
export function illustrate(
  svg: SVGSVGElement,
  seconds: number,
  time: number,
  duration = 3600,
) {
  const distance = seconds / duration;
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
