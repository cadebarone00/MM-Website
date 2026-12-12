import styles from "./MarketingWebsite.module.css";

/**
 * The Balata logo (owner 2026-11-28: the Balata logo everywhere instead of "The Maroon", no tagline under it). Uses the supplied ivory artwork on the dark header and footer.
 */
export function WebsiteBrand({ href = "#top" }: { href?: string }) {
  return <a className={styles.brand} href={href} aria-label="Balata home">
    <span className={styles.balataLogo} role="img" aria-label="Balata" />
  </a>;
}
