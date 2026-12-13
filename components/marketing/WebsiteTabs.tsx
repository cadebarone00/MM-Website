import Link from "next/link";
import type { ReactNode } from "react";
import { COMPETE_COMPETITION, COMPETE_GAMES, FAQ, FEATURES, TUTORIALS } from "./websiteContent";
import { GetTheApp, PageIntro, SectionHeading, WebsiteShell } from "./WebsiteShell";
import styles from "./MarketingWebsite.module.css";

/** Features: each part of the app, what it does. */
export function WebsiteFeatures({ accountActions }: { accountActions?: ReactNode }) {
  return <WebsiteShell active="Features" accountActions={accountActions}>
    <PageIntro label="FEATURES" title={<>Everything your crew needs.<br /><em>All in one app.</em></>} copy="Plan the trip, play the round, follow it live and keep it for good." />
    <section className={styles.section}>
      <div className={styles.featureList}>{FEATURES.map((f, i) => <article key={f.id} id={f.id} className={styles.featureRow}>
        <span className={styles.stepNumber}>0{i + 1}</span>
        <div><h2>{f.title}</h2><p className={styles.lead}>{f.lead}</p></div>
        <ul className={styles.checkList}>{f.points.map((point) => <li key={point}>{point}</li>)}</ul>
      </article>)}</div>
    </section>
    <GetTheApp />
  </WebsiteShell>;
}

/** Tutorials: how to do each thing in the app, step by step. */
export function WebsiteTutorials({ accountActions }: { accountActions?: ReactNode }) {
  return <WebsiteShell active="Tutorials" accountActions={accountActions}>
    <PageIntro label="TUTORIALS" title={<>Learn it once.<br /><em>Use it every trip.</em></>} copy="Short, step-by-step guides for the things you'll do in Balata." />
    <section className={styles.section}>
      <nav className={styles.chipNav} aria-label="Tutorials">{TUTORIALS.map((t) => <a key={t.id} href={`#${t.id}`}>{t.title}</a>)}</nav>
      <div className={styles.tutorialGrid}>{TUTORIALS.map((t) => <article key={t.id} id={t.id} className={styles.tutorial}>
        <p className={styles.eyebrow}>{t.time} · IN THE APP</p>
        <h2>{t.title}</h2>
        <ol>{t.steps.map((step) => <li key={step}>{step}</li>)}</ol>
      </article>)}</div>
    </section>
    <GetTheApp copy="Try it on your next round." />
  </WebsiteShell>;
}

/** Compete: a full-width green strip under Features (owner 2026-12-12). Gold headers, Competition on the left, Games on the right, bullets under each. */
export function CompeteSection() {
  const columns = [["Competition", COMPETE_COMPETITION], ["Games", COMPETE_GAMES]] as const;
  return <section id="compete" className={styles.competeStrip} aria-labelledby="compete-title">
    <div className={styles.competeInner}>
      <p className={styles.competeEyebrow} id="compete-title">COMPETE</p>
      <div className={styles.competeCols}>
        {columns.map(([title, items]) => <div key={title} className={styles.competeCol}>
          <h3><span>{title}</span><small>{items.length}</small></h3>
          <ul className={styles.competeList}>{items.map((item) => <li key={item}>{item}</li>)}</ul>
        </div>)}
      </div>
    </div>
  </section>;
}

/** Help: questions and answers, contact, legal. */
export function WebsiteHelp({ accountActions }: { accountActions?: ReactNode }) {
  return <WebsiteShell active="FAQs" accountActions={accountActions}>
    <PageIntro label="FAQs" title={<>Frequently asked<br /><em>questions.</em></>} copy="Answers to the questions we hear most." />
    <section className={styles.section}>
      <SectionHeading label="FREQUENTLY ASKED" title="Questions & answers" />
      <div className={styles.faq}>{FAQ.map((f) => <details key={f.q}><summary>{f.q}</summary><p>{f.a}</p></details>)}</div>
    </section>
    <section className={styles.how}>
      <SectionHeading label="STILL STUCK?" title="Get in touch" />
      <div className={styles.steps}>
        <article><h3>Contact us</h3><p>Questions, feedback or a problem with your account.</p><p><Link className={styles.textLink} href="/contact">Send us a message →</Link></p></article>
        <article><h3>Terms of Service</h3><p>Coming soon.</p></article>
        <article><h3>Privacy Policy</h3><p>Coming soon.</p></article>
      </div>
    </section>
  </WebsiteShell>;
}
