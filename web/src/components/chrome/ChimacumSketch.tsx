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

export const chimacumSketch = (
  <svg className={styles.sketch} viewBox="0 0 548 130" fill="none" aria-hidden="true">
    <g className={styles.hull}>{strokes(hull)}</g>
    <g className={styles.decks}>{strokes(decks)}</g>
    <g className={styles.bridge}>
      {strokes(bridge)}
      <g transform="translate(548 0) scale(-1 1)">{strokes(bridge)}</g>
      <circle cx="274" cy="37" r="4" />
    </g>
    <g className={styles.windows}>
      <path d="M85 60H120M428 60H463" strokeDasharray="5 2" />
      <path d="M87 83H461M78 98H147M179 98H374M401 98H470M101 110H146M179 110H370M400 110H447" strokeDasharray="8 2" />
    </g>
  </svg>
);
