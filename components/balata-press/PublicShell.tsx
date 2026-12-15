import type { ReactNode } from "react";
import { NotifyMe } from "@/components/marketing/NotifyMe";
import { WebsiteBrand } from "@/components/marketing/WebsiteBrand";
import marketing from "@/components/marketing/MarketingWebsite.module.css";
import styles from "./PublicTeaser.module.css";

const SUPPORT_EMAIL = "balatagolfapp@gmail.com";

/**
 * The frame for the only public page (owner 2026-12-15, phone layout): the Balata logo top middle, the page, then ONE bottom band:
 * logo, waiting-list sign-up, "Golf is better together.", and the footer line (c 2026 Balata + the email). No menu, no tabs,
 * no sign-in link: the way in is typing /login. The email box only works once the waiting list is switched on
 * (NEXT_PUBLIC_WAITLIST_OPEN=on and WAITLIST_OPEN=on); until then it says it opens soon.
 */
export function PublicShell({ children, tagline }: { children: ReactNode; tagline: string }) {
  const waitlist = process.env.NEXT_PUBLIC_WAITLIST_OPEN === "on";
  return <div className={marketing.website} id="top">
    <a className={marketing.skip} href="#main">Skip to content</a>
    <header className={`${marketing.header} ${styles.logoBar}`} style={{ justifyContent: "center" }}>
      <WebsiteBrand href="/" />
    </header>
    <main id="main">{children}</main>
    <footer className={styles.signup} aria-labelledby="signup-title">
      <div className={styles.inner}>
        <WebsiteBrand href="/" />
        <h2 id="signup-title">Join the waitlist</h2>
        <p className={styles.lead}>Be the first to hear when Balata is ready, and learn more about the app.</p>
        {waitlist
          ? <div className={styles.form}><NotifyMe /></div>
          : <p className={styles.soon}>The waitlist opens soon.</p>}
        <p className={styles.tag}>{tagline}</p>
        <p className={styles.legal}>
          <span>&copy; {new Date().getFullYear()} Balata</span>
          <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>
        </p>
      </div>
    </footer>
  </div>;
}
