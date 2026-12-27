import { chimacumSketch } from "./ChimacumSketch";
import styles from "./LoadingFerry.module.css";

// Eight equal waves, two extra wavelengths beyond the right edge.
const waves = "M0 5 " + "q5 -4 10 0t10 0 ".repeat(10);

export function LoadingFerry() {
  return (
    <div className={styles.loader} role="img"
      aria-label="Talking to the Sound... Chimacum" data-testid="loading-ferry">
      <div className={styles.vessel}>{chimacumSketch}</div>
      <svg className={styles.wake} viewBox="0 0 160 16" aria-hidden="true">
        <path d={waves} />
        <path d={waves} />
      </svg>
      Chimacum
    </div>
  );
}
