import Image from "next/image";
import { ArrowDown } from "lucide-react";
import { WebsiteDownloads } from "./WebsiteDownloads";
import { NotifyMe } from "./NotifyMe";
import { HeroPhones } from "./HeroPhones";
import styles from "./MarketingWebsite.module.css";

const heroCopy = {
  description: "The Fantasy Style golf app that runs your golf trips, tourneys, and leagues",
  availability: "Your next golf tradition starts here. App coming soon.",
};

/** Adapts V1 VideoHero's full-width image/overlay composition, without season logic. */
export function WebsiteHero() {
  return <section className={styles.hero} aria-labelledby="hero-title">
    <Image src="/marketing/course-hero.jpg" alt="A golf course beside a lake, with mountains beyond the fairway" fill priority sizes="100vw" className={styles.heroImage} />
    <div className={styles.heroOverlay} />
    <div className={styles.heroBlend} aria-hidden="true" />
    <div className={styles.heroCopy}>
      <h1 id="hero-title"><span className={styles.heroLogo} role="img" aria-label="Balata" /></h1>
      <p className={styles.intro}>{heroCopy.description}</p>
      <NotifyMe placement="hero" />
      <p className={styles.appNote}>{heroCopy.availability}</p>
      <WebsiteDownloads />
      <a href="#features" className={styles.explore}>Discover what’s ahead <ArrowDown size={16} aria-hidden="true" /></a>
    </div>
    <div className={styles.heroProduct}><HeroPhones /></div>
  </section>;
}
