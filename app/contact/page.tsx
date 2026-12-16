import type { Metadata } from "next";
import { WebsiteBrand } from "@/components/marketing/WebsiteBrand";
import marketing from "@/components/marketing/MarketingWebsite.module.css";
import styles from "@/components/balata-press/PublicTeaser.module.css";

export const metadata: Metadata = {
  title: "Contact Balata",
  description: "Contact the Balata team.",
  alternates: { canonical: "/contact" },
  openGraph: { title: "Contact Balata", description: "Contact the Balata team.", url: "/contact", siteName: "Balata", type: "website", images: [{ url: "/og-balata.png", width: 1200, height: 630, alt: "Balata" }] },
};
export default function ContactPage() {
  return <div className={marketing.website}>
    <a className={marketing.skip} href="#main">Skip to content</a>
    <header className={`${marketing.header} ${styles.logoBar}`} style={{ justifyContent: "center" }}><WebsiteBrand href="/" /></header>
    <main id="main" className={styles.article}><article className={styles.column}>
      <p className={styles.label}>CONTACT</p><h1>Get in touch.</h1>
      <p className={styles.lead}>Questions about Balata or Balata Press? Send us a note.</p>
      <p><a href="mailto:balatagolfapp@gmail.com">balatagolfapp@gmail.com</a></p>
    </article></main>
    <footer className={styles.signup}><div className={styles.inner}><WebsiteBrand href="/" /><p className={styles.tag}>Golf is better together.</p><p className={styles.legal}><span>© {new Date().getFullYear()} Balata</span><a href="mailto:balatagolfapp@gmail.com">balatagolfapp@gmail.com</a></p></div></footer>
  </div>;
}
