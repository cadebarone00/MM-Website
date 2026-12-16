import type { Metadata } from "next";
import { FeatureTabs } from "@/components/balata-press/FeatureTabs";
import { PublicShell } from "@/components/balata-press/PublicShell";
import styles from "@/components/balata-press/PublicTeaser.module.css";
import { ABOUT } from "@/lib/website/aboutContent";

// The About Balata page (owner 2026-12-16): the site's "learn more" page, same top as the Balata Press page (logo left, tagline right),
// then the story by the founder and what the app does. Words live in lib/website/aboutContent.ts.
const SITE = "https://www.balatagolfapp.com";

export const metadata: Metadata = {
  title: { absolute: ABOUT.seoTitle },
  description: ABOUT.seoDescription,
  alternates: { canonical: "/about" },
  openGraph: { title: ABOUT.seoTitle, description: ABOUT.seoDescription, url: "/about", siteName: "Balata", type: "article", images: [{ url: "/og-balata.png", width: 1200, height: 630, alt: "Balata" }] },
  twitter: { card: "summary_large_image", title: ABOUT.seoTitle, description: ABOUT.seoDescription, images: ["/og-balata.png"] },
};

const allText = [...ABOUT.story, ...ABOUT.categories.flatMap((c) => c.items), ...ABOUT.next].join(" ");
const readMinutes = Math.max(1, Math.round(allText.split(/\s+/).length / 200));

export default function AboutPage() {
  const jsonLd = JSON.stringify({
    "@context": "https://schema.org", "@type": "Article", headline: ABOUT.title, url: `${SITE}/about`,
    author: { "@type": "Person", name: ABOUT.author }, publisher: { "@type": "Organization", name: "Balata", url: `${SITE}/` },
  }).replace(/</g, "\\u003c");
  return <PublicShell tagline="Golf is better together.">
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} />
    <section className={styles.hero} aria-labelledby="about-title">
      <div className={styles.heroInner}>
        <h1 id="about-title" className={styles.title}>{ABOUT.title}</h1>
        <p className={styles.label}>{ABOUT.label}</p>
        <p className={styles.byline}><span>By {ABOUT.author}</span><i aria-hidden="true" /><span>{readMinutes} minute read</span></p>
      </div>
    </section>

    <article className={styles.article}>
      <div className={styles.column}>
        <h2>{ABOUT.featuresTitle}</h2>
        <FeatureTabs categories={ABOUT.categories} />

        <h2>{ABOUT.storyTitle}</h2>
        {ABOUT.story.map((p, i) => <p key={i} className={i === 0 ? styles.lead : undefined}>{p}</p>)}

        <h2>{ABOUT.nextTitle}</h2>
        <ul className={styles.nextList}>{ABOUT.next.map((item) => <li key={item}>{item}</li>)}</ul>

        <p className={styles.lead}>{ABOUT.closing}</p>
      </div>
    </article>
  </PublicShell>;
}
