import Image from "next/image";
import type { ReactNode } from "react";
import { BALATA_PRESS } from "@/lib/games/balataPressContent";
import { balataPressRule } from "@/lib/website/balataPressRule";
import { inlineParts, type RuleBlock } from "@/lib/website/gameRules";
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

const words = (blocks: RuleBlock[]) => blocks.reduce((n, b) => n + (b.kind === "list" ? b.items.join(" ") : b.kind === "p" || b.kind === "label" ? b.text : b.rows.flat().join(" ")).split(/\s+/).length, 0);

/**
 * The only public page (owner 2026-12-15), shown at "/" and at "/balata-press" (the permanent address; "/" points search engines to it).
 * An editorial rules guide, phone first: logo, then a green band (Golf is better together / gold label + rule / Balata Press / the app line /
 * Coming in January 2027 | read time / Learn more / photo with caption), then the guide in plain question sections (what it is, how the rules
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
        <p className={styles.brandLine}>{BALATA_PRESS.brandLine}</p>
        <p className={styles.label}>{BALATA_PRESS.goldLine}</p>
        <span className={styles.rule} aria-hidden="true" />
        <h1 id="press-title" className={styles.title}>{BALATA_PRESS.name}</h1>
        <p className={styles.appLine}>{BALATA_PRESS.appLine}</p>
        <p className={styles.byline}>{BALATA_PRESS.comingLine}<i aria-hidden="true" /><span>{readMinutes} min read</span></p>
        <a className={styles.button} href="#the-game">Learn more</a>
      </div>
      <figure className={styles.photo}>
        <div className={styles.frame}><Image src="/marketing/course-hero.jpg" alt="A golf course beside a lake, with palm trees and mountains beyond the fairway" fill priority sizes="(min-width: 700px) 760px, 100vw" /></div>
        <figcaption className={styles.caption}>{BALATA_PRESS.photoCaption}</figcaption>
      </figure>
    </section>

    <article id="the-game" className={styles.article}>
      <div className={styles.column}>
        <h2>What is Balata Press?</h2>
        <p className={styles.lead}>{rule.summary}</p>

        <h2>How do the rules work?</h2>
        <Blocks blocks={rule.rules} />

        <h2>How does scoring work?</h2>
        <Blocks blocks={rule.scoring} />
      </div>
    </article>
  </PublicShell>;
}
