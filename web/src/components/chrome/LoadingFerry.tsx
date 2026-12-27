import styles from "./LoadingFerry.module.css";

// Same transparent WSDOT Olympic-class profile used for Chimacum on the
// map. Keep its name visible even if the asset is slow or unavailable.
export function LoadingFerry() {
  return (
    <div className={styles.loader} role="img" aria-label="Talking to the Sound... Chimacum" data-testid="loading-ferry">
      <div className={styles.vessel} />
      <div className={styles.wake} />
      Chimacum
    </div>
  );
}
