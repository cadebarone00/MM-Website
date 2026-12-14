import styles from "./LiveLoading.module.css";

/** Balata Live's loading screen (owner 2026-12-14): the Balata logo, right in the middle, while a board or TV mode loads. */
export function LiveLoading() {
  return <div className={styles.loading} role="status" aria-label="Loading"><span className={styles.logo} aria-hidden="true" /></div>;
}
