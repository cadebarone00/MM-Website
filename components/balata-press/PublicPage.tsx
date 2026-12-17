import Image from "next/image";
import type { ReactNode } from "react";
import { BALATA_PRESS, PRESS_FORMATS } from "@/lib/games/balataPressContent";
import { balataPressRule } from "@/lib/website/balataPressRule";
import { inlineParts, type RuleBlock } from "@/lib/website/gameRules";
import { NotifyMe } from "@/components/marketing/NotifyMe";
import { PressFormatSwitch } from "./PressFormatSwitch";
import { PublicShell } from "./PublicShell";
import styles from "./PublicTeaser.module.css";

const SITE = "https://www.balatagolfapp.com";
const jsonLd = (data: unknown) => JSON.stringify(data).replace(/</g, "\\u003c");

/** Text with **bold** parts. */
function Rich({ text }: { text: string }) {
  return <>{inlineParts(text).map((p, i) => p.bold ? <strong key={i}>{p.text}</strong> : <span key={i}>{p.text}</span>)}</>;
}

/** Plain paragraphs, a small label, or a table, like the rest of the page (no bullets: one short paragraph per point). */
function Blocks({ blocks }: { blocks: RuleBlock[] }): ReactNode {
  return blocks.map((b, i) => {
    if (b.kind === "label") return <h3 key={i}>{b.text}</h3>;
    if (b.kind === "p") return <p key={i} className={styles.note}><Rich text={b.text} /></p>;
    if (b.kind === "list") return b.items.map((item) => <p key={item}><Rich text={item} /></p>);
    return <div key={i} className={styles.tableWrap}><table>
      <thead><tr>{b.columns.map((c) => <th key={c} scope="col">{c}</th>)}</tr></thead>
      <tbody>{b.rows.map((row, r) => <tr key={r}>{row.map((cell, j) => <td key={j}><Rich text={cell} /></td>)}</tr>)}</tbody>
    </table></div>;
  });
}

/** The two sections the bottom switch changes: the rules and the scoring example for one format. */
function RulesAndScoring({ format }: { format: "1v1" | "2v2" }) {
  const r = balataPressRule(format);
  return <>
    <h2>How do the rules work?</h2>
    <Blocks blocks={r.rules} />

    <h2>How does scoring work?</h2>
    <Blocks blocks={r.scoring} />
  </>;
}

const words = (blocks: RuleBlock[]) => blocks.reduce((n, b) => n + (b.kind === "list" ? b.items.join(" ") : b.kind === "p" || b.kind === "label" ? b.text : b.rows.flat().join(" ")).split(/\s+/).length, 0);

/**
 * The Balata Press teaser, shown at "/" and at "/balata-press" (the permanent address; "/" points search engines to it).
 * An editorial rules guide, phone first (owner 2026-12-16): logo left + "Golf is better together." right, then a green band (Balata Press /
 * gold "Rules and Scoring" / Presented by + Balata logo / the app line with Learn more to its right / By Cade Barone | read time / photo), then the guide in plain question sections (what it is, how the rules
 * work, how scoring works with an example table), then the waiting list and footer.
 */
export function PublicPage() {
  const rule = balataPressRule();
  const readMinutes = Math.max(1, Math.round((words(rule.rules) + words(rule.scoring) + rule.summary.split(/\s+/).length) / 200));
  const structured = [
    { "@context": "https://schema.org", "@type": "Organization", name: "Balata", url: `${SITE}/`, logo: `${SITE}/brand/balata.png` },
    { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [
      { "@type": "ListItem", position: 1, name: "Balata", item: `${SITE}/` },
      { "@type": "ListItem", position: 2, name: "Balata Press", item: `${SITE}/balata-press` },
    ] },
  ];
  return <PublicShell tagline={BALATA_PRESS.brandLine}>
    {structured.map((d, i) => <script key={i} type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(d) }} />)}
    <section className={styles.hero} aria-labelledby="press-title">
      <div className={styles.heroInner}>
        <h1 id="press-title" className={styles.title}>{BALATA_PRESS.name}</h1>
        <p className={styles.label}>{BALATA_PRESS.subtitle}</p>
        <p className={styles.byline}><span>By {BALATA_PRESS.author}</span><i aria-hidden="true" /><span>{readMinutes} minute read</span></p>
        <p className={styles.presented}><span>{BALATA_PRESS.presentedBy}</span><span className={styles.presentedLogo} role="img" aria-label="Balata" /></p>
        <p className={styles.appLine}>{BALATA_PRESS.appLine} <a className={styles.button} href="/about">Learn more<span aria-hidden="true">&rarr;</span></a></p>
        {process.env.NEXT_PUBLIC_WAITLIST_OPEN !== "off" && <div className={styles.heroWaitlist}>
          <p className={styles.heroWaitlistLabel}>Join the waitlist</p>
          <NotifyMe placement="hero" />
        </div>}
      </div>
      <figure className={styles.photo}>
        <div className={styles.frame}><Image src="/marketing/balata-press-foursome.jpg" alt="Four golfers standing together on a fairway at sunrise, with palm trees, a fountain and a mountain behind them" fill priority sizes="(min-width: 700px) 760px, 100vw" /></div>
      </figure>
    </section>

    <article id="the-game" className={styles.article}>
      <div className={styles.column}>
        <h2>What is Balata Press?</h2>
        <p className={styles.lead}>{rule.summary}</p>

        <PressFormatSwitch
          labels={{ "1v1": PRESS_FORMATS["1v1"].label, "2v2": PRESS_FORMATS["2v2"].label }}
          one={<RulesAndScoring format="1v1" />}
          two={<RulesAndScoring format="2v2" />}
        />
      </div>
    </article>
  </PublicShell>;
}
