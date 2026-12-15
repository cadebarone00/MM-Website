import type { ReactNode } from "react";
import { FeaturePhone } from "./FeaturePhone";
import { ImmersiveIntegrations } from "./ImmersiveIntegrations";
import { CompeteSection } from "./CompeteFlow";
import { InviteEnvelope } from "./InviteEnvelope";
import { Testimonials, type WebsiteTestimonial } from "./Testimonials";
import { WebsiteHero } from "./WebsiteHero";
import { WebsiteShell } from "./WebsiteShell";
import styles from "./MarketingWebsite.module.css";

const features = [
  { title: "Play", copy: "Start a round and bring your group together, whether your playing partners have the app or are joining as guests. Choose a game, keep score, and follow the round as it unfolds. Your rounds stay together with your golf history." },
  { title: "Trips", copy: "Bring the details of your golf trip into one place. Add your rounds and itinerary, invite your group, and keep travel plans close at hand. For trips with a competition, organize teams and matches and follow the scores together." },
  { title: "Tourneys", copy: "Create a tournament or join one with a code. Bring players and rounds together, keep up with scores and standings, and return to tournament results after the final round." },
  { title: "Leagues", copy: "Create a league or join your group with a code. Find your live, upcoming, and past leagues in one place, and follow the competition and standings throughout the season." },
] as const;

/** `testimonials`: approved quotes. The page passes an empty list until there are enough, and the section then stays hidden. */
export function MarketingWebsite({ accountActions, testimonials = [] }: { accountActions?: ReactNode; testimonials?: readonly WebsiteTestimonial[] }) {
  return <WebsiteShell active="Home" accountActions={accountActions}>
      <WebsiteHero />
      <div className={styles.heroToFeatures}>
        <section id="features" className={`${styles.section} ${styles.featuresSection}`} aria-label="Features"><div className={styles.featureFlow}>{features.map(({ title, copy }, i) => <div className={`${styles.flowRow} ${i % 2 ? styles.flowFlip : ""}`} key={title}>
          {/* One overlapping zigzag (owner 2026-12-12): phones alternate sides and overlap the row above; each feature's words sit level with the middle of its own phone. */}
          <div className={styles.pairPhone}><FeaturePhone feature={title} /></div>
          <div className={styles.featureCopy}><h3>{title}</h3><p>{copy}</p></div>
        </div>)}</div></section>
      </div>
      <ImmersiveIntegrations />
      <CompeteSection />
      <InviteEnvelope />
      {testimonials.length > 0 && <Testimonials items={testimonials} />}
  </WebsiteShell>;
}
