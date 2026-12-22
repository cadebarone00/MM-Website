import type { Metadata } from "next";
import { PublicShell } from "@/components/balata-press/PublicShell";
import teaser from "@/components/balata-press/PublicTeaser.module.css";
import { parseLegal, type Inline, type LegalBlock } from "@/lib/legal/legalMarkdown";
import styles from "./LegalPage.module.css";

/**
 * The public legal pages (/terms, /privacy, /guidelines; owner 2026-12-21, App Store blocker A1). Same frame as
 * /about: the Balata logo bar, a green title band, then the cream reading column. The words come from docs/legal/*.md
 * through lib/legal/legalDocs.ts (node scripts/sync-legal-docs.mjs), the same copy the phone app reads.
 */
export function legalMetadata(title: string, description: string, path: string): Metadata {
  return {
    title: { absolute: `${title} | Balata` },
    description,
    alternates: { canonical: path },
    openGraph: { title: `${title} | Balata`, description, url: path, siteName: "Balata", type: "website", images: [{ url: "/og-balata.png", width: 1200, height: 630, alt: "Balata" }] },
  };
}

export function LegalPage({ title, text }: { title: string; text: string }) {
  const blocks = parseLegal(text, { links: true });
  // The document's own "# Balata Golf App — …" heading is replaced by the page title in the green band.
  const body = blocks[0]?.kind === "heading" && blocks[0].level === 1 ? blocks.slice(1) : blocks;
  return <PublicShell tagline="Golf is better together.">
    <section className={teaser.hero} aria-labelledby="legal-title">
      <div className={teaser.heroInner}>
        <p className={teaser.label}>Balata</p>
        <h1 id="legal-title" className={teaser.title}>{title}</h1>
      </div>
    </section>
    <article className={`${teaser.article} ${styles.legal}`}>
      <div className={teaser.column}>{body.map((block, i) => <Block key={i} block={block} />)}</div>
    </article>
  </PublicShell>;
}

function Block({ block }: { block: LegalBlock }) {
  switch (block.kind) {
    case "heading": return block.level === 3 ? <h3><Words parts={block.text} /></h3> : <h2><Words parts={block.text} /></h2>;
    case "paragraph": return <p><Words parts={block.text} /></p>;
    case "item": return <p className={styles.item}><span className={styles.marker} aria-hidden="true">{block.marker}</span><span><Words parts={block.text} /></span></p>;
    case "quote": return <blockquote className={styles.quote}><Words parts={block.text} /></blockquote>;
    case "rule": return null; // sections already start with a heading and its line
    case "table": return <div className={styles.table}>
      {block.rows.map((row, r) => <div key={r} className={styles.tableRow}>
        {row.map((cell, c) => c === 0
          ? <p key={c} className={styles.cellFirst}><Words parts={cell} /></p>
          : <p key={c}><span className={styles.cellLabel}>{block.header[c]?.map((p) => p.text).join("")}</span><Words parts={cell} /></p>)}
      </div>)}
    </div>;
  }
}

function Words({ parts }: { parts: Inline[] }) {
  return <>{parts.map((part, i) => {
    const words = part.bold ? <strong>{part.text}</strong> : part.text;
    return part.href ? <a key={i} href={part.href}>{words}</a> : <span key={i}>{words}</span>;
  })}</>;
}
