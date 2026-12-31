import styles from "./LoadingFerry.module.css";

// Match the proportions of the Olympic-class plate, including the
// double-ended wheelhouses, tiered passenger decks and center funnel.
const hull = [
  "M1 119H547L543 129H5Z",
  "M25 117L30 112L38 86H78L84 76H464L470 86H510L518 112L523 117",
  "M30 113H518",
];
const decks = [
  "M38 89H510",
  "M78 87L97 69H451L470 87",
  "M88 69L84 57H464L460 69",
  "M121 57L117 49H147L150 57",
  "M398 57L401 49H431L427 57",
  "M208 57L212 49H336L340 57",
  "M243 49L249 28H299L306 49Z",
  "M245 44H304",
];
const bridge = [
  "M80 54L86 47H117L122 54Z",
  "M85 54L81 70H118L123 57",
  "M116 49L124 31H134L131 49",
  "M107 32H134L137 21H116",
  "M129 30V2",
  "M122 16H139",
  "M88 47V40",
];
const strokes = (lines: string[]) => lines.map((d) => <path key={d} d={d} pathLength="1" />);

const windows = (
  <>
    <path d="M86 61H119M429 61H462" strokeDasharray="5 2" />
    <path d="M95 83H453M79 98H147M175 98H373M401 98H469M99 110H147M175 110H373M401 110H449" strokeDasharray="8 2" />
  </>
);

// Both stages share one coordinate system. Opaque paint covers the pencil
// strokes without resizing the vessel or swapping in a raster image.
const wheelhouse = (
  <>
    <path fill="#e2ebeb" d="M81 71L85 54H116L124 31H134L131 49H147L150 57H123L118 71Z" />
    <path fill="#008765" d={bridge[0]} />
    <path stroke="#9caeb6" strokeWidth="2" d="M115 22H137M107 32H134M129 30V2M122 16H139M88 47V40" />
    <path fill="#e95443" d="M129 11L117 14V19L129 16Z" />
    <path stroke="#008765" strokeWidth="3" d="M83 69H120" />
  </>
);

export const chimacumSketch = (
  <svg viewBox="0 0 548 130" fill="none" aria-hidden="true">
    <g className={styles.sketch}>
      <g className={styles.hull}>{strokes(hull)}</g>
      <g className={styles.decks}>{strokes(decks)}</g>
      <g className={styles.bridge}>
        {strokes(bridge)}
        <g transform="translate(548 0) scale(-1 1)">{strokes(bridge)}</g>
        <circle cx="274" cy="37" r="4" />
      </g>
      <g className={styles.windows}>{windows}</g>
    </g>
    <g className={styles.paint}>
      <path fill="#fcfdf9" d={hull[1]} />
      <path fill="#f3f7f5" d={decks[1]} />
      <path fill="#cad7d9" d="M88 70L84 57H464L460 70Z" />
      <path fill="#f3f7f5" d={decks[5]} />
      <path fill="#fcfdf9" d={decks[6]} />
      <path stroke="#364957" strokeWidth="4" d="M249 29H299" />
      <circle cx="274" cy="37" r="4" fill="#008765" />
      {wheelhouse}
      <g transform="translate(548 0) scale(-1 1)">{wheelhouse}</g>
      <path className={styles.trim} d="M25 116H523M38 88H84M464 88H510M108 74H440M245 46H304" />
      <path stroke="#a5bbc2" strokeWidth="2" d="M84 89H464M91 104H457M150 63H398" />
      <g className={styles.frames}>{windows}</g>
      <g className={styles.glass}>{windows}</g>
      <path fill="#e95443" d="M97 112H126L121 117H103Z" />
      <path fill="#243c48" d={hull[0]} />
    </g>
  </svg>
);
