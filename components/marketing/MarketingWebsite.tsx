import type { ReactNode } from "react";
import { WebsiteDownloads } from "./WebsiteDownloads";
import { FeaturePhone } from "./FeaturePhone";
import { ImmersiveIntegrations } from "./ImmersiveIntegrations";
import { CompeteSection } from "./WebsiteTabs";
import { WebsiteHero } from "./WebsiteHero";
import { SectionHeading, WebsiteShell } from "./WebsiteShell";
import styles from "./MarketingWebsite.module.css";

const features = [
  { title: "Play", copy: "Start a round and bring your group together, whether your playing partners have the app or are joining as guests. Choose a game, keep score, and follow the round as it unfolds. Your rounds stay together with your golf history." },
  { title: "Trips", copy: "Bring the details of your golf trip into one place. Add your rounds and itinerary, invite your group, and keep travel plans close at hand. For trips with a competition, organize teams and matches and follow the scores together." },
  { title: "Tourneys", copy: "Create a tournament or join one with a code. Bring players and rounds together, keep up with scores and standings, and return to tournament results after the final round." },
  { title: "Leagues", copy: "Create a league or join your group with a code. Find your live, upcoming, and past leagues in one place, and follow the competition and standings throughout the season." },
] as const;

export function MarketingWebsite({ accountActions }: { accountActions?: ReactNode }) {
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
      <section id="our-story" className={`${styles.section} ${styles.story}`}><div className={styles.storyMark} aria-hidden="true"><span className={styles.storyWord}>Balata</span><p>MORE THAN<br />A ROUND.</p></div><div><p className={styles.eyebrow}>OUR STORY</p><h2>Some things start<br />with a tee time.</h2><p>We believe the best part of golf is who you share it with. The early starts. The friendly pressure. The stories that get a little better every year.</p><p>The story behind Balata is coming soon. This is where we’ll share how it all began, and where we’re headed next.</p><span className={styles.storySign}>Here’s to the next round.</span></div></section>
      <section id="support" className={styles.section}><SectionHeading label="SUPPORT" title="Here for the next round." copy="Support details will be available when Balata launches." /></section>
      <section id="download" className={styles.download}><p className={styles.eyebrow}>THE NEXT CHAPTER IS COMING</p><h2>Keep your crew close.<br /><em>Your next round closer.</em></h2><p>Balata is coming to iOS and Android.<br />We’ll meet you at the first tee.</p><WebsiteDownloads /></section>
  </WebsiteShell>;
}
