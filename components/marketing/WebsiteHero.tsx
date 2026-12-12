import Image from "next/image";
import { ArrowDown } from "lucide-react";
import { WebsiteDownloads } from "./WebsiteDownloads";
import { NotifyMe } from "./NotifyMe";
import { TripHomePreview } from "./TripHomePreview";
import styles from "./MarketingWebsite.module.css";

const heroCopy = {
  description: "Fantasy style leaderboard for your golf trips, tourneys, and leagues.",
  availability: "Your next golf tradition starts here. App coming soon.",
};

/** Adapts V1 VideoHero's full-width image/overlay composition, without season logic. */
export function WebsiteHero() {
  return <section className={styles.hero} aria-labelledby="hero-title">
    <Image src="/marketing/course-hero.jpg" alt="A golf course beside a lake, with mountains beyond the fairway" fill priority sizes="100vw" className={styles.heroImage} />
    <div className={styles.heroOverlay} />
    <div className={styles.heroCopy}>
      <h1 id="hero-title"><span className={styles.heroLogo} role="img" aria-label="Balata" /></h1>
      <p className={styles.intro}>{heroCopy.description}</p>
      <NotifyMe placement="hero" />
      <p className={styles.appNote}>{heroCopy.availability}</p>
      <WebsiteDownloads />
      <a href="#features" className={styles.explore}>Discover what’s ahead <ArrowDown size={16} aria-hidden="true" /></a>
    </div>
    <figure className={styles.heroProduct}>
      <div className={styles.heroPhone}>
        <TripHomePreview />
      </div>
      <figcaption className={styles.heroProductCaption}>TRIP HOME · DESIGN CONCEPT</figcaption>
    </figure>
  </section>;
}
