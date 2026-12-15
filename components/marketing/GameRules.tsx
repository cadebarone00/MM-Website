import Link from "next/link";
import type { ReactNode } from "react";
import { GAME_CATEGORIES, GAME_PAGE_SUBHEADING, GAME_PARTS, GAMES_LIBRARY, gameFaqJsonLd, gamesInCategory, inlineParts, relatedGames, type GameRule, type RuleBlock } from "@/lib/website/gameRules";
import { GetTheApp, WebsiteShell } from "./WebsiteShell";
import styles from "./GameRules.module.css";

const SITE = "https://www.balatagolfapp.com";

/** Google labels as a script tag. `<` is escaped so text can never close the tag. */
function JsonLd({ data }: { data: unknown }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />;
}

/** Text with `**bold**` parts. */
function Rich({ text }: { text: string }) {
  return <>{inlineParts(text).map((p, i) => p.bold ? <strong key={i}>{p.text}</strong> : <span key={i}>{p.text}</span>)}</>;
}

function Block({ block }: { block: RuleBlock }) {
  if (block.kind === "label") return <h3 className={styles.label}>{block.text}</h3>;
  if (block.kind === "p") return <p className={styles.note}><Rich text={block.text} /></p>;
  if (block.kind === "list") return <ul className={styles.rules}>{block.items.map((item) => <li key={item}><Rich text={item} /></li>)}</ul>;
  return <div className={styles.tableWrap}>
    <table className={styles.table}>
      <thead><tr>{block.columns.map((c) => <th key={c} scope="col">{c}</th>)}</tr></thead>
      <tbody>{block.rows.map((row, i) => <tr key={i}>{row.map((cell, j) => <td key={j}><Rich text={cell} /></td>)}</tr>)}</tbody>
    </table>
  </div>;
}

/** The library list at /website/games (owner 2026-12-13), grouped like the owner's hub doc. */
export function GameRulesLibrary({ accountActions }: { accountActions?: ReactNode }) {
  return <WebsiteShell active="Games" accountActions={accountActions}>
    <section className={styles.intro}>
      <p className={styles.eyebrow}>GOLF RULES LIBRARY</p>
      <h1>{GAMES_LIBRARY.h1}</h1>
      <p className={styles.lead}>{GAMES_LIBRARY.intro}</p>
      <nav className={styles.jump} aria-label="Groups">{GAME_CATEGORIES.map((c) => <a key={c.id} href={`#${c.id}`}>{c.title}</a>)}</nav>
    </section>
    <div className={styles.body}>
      {GAME_CATEGORIES.map((c) => <section key={c.id} id={c.id} className={styles.group} aria-labelledby={`${c.id}-title`}>
        <h2 id={`${c.id}-title`}>{c.title}</h2>
        <ul className={styles.library}>{gamesInCategory(c.id).map((g) => <li key={g.slug}>
          <Link href={`/website/games/${g.slug}`}>
            <strong>{g.name}{g.players && <small>{g.players}</small>}</strong>
            <span>{g.oneLine}</span>
            <em aria-hidden="true">→</em>
          </Link>
        </li>)}</ul>
      </section>)}
      <p className={styles.more}>Player counts are the usual setup. Several games stretch to other group sizes.</p>
    </div>
    <GetTheApp copy="Keep score for any of them." />
  </WebsiteShell>;
}

/**
 * One game's rules article: Quick Summary, Rules / Scoring / Strategy, FAQ, related games. Shared by the games library pages and by
 * the public Balata Press page (owner 2026-12-15: same format), which passes its own `footer` instead of the related-games links.
 */
export function GameRuleArticle({ game, footer, hideIntro = false, parts, showFaq = true }: { game: GameRule; footer?: ReactNode; hideIntro?: boolean; parts?: readonly (typeof GAME_PARTS)[number]["key"][]; showFaq?: boolean }) {
  const related = relatedGames(game);
  return (
  <article>
    {!hideIntro && <section className={`${styles.intro} ${styles.gameIntro}`}>
      {/* Name big, same subheading on every game; one heading so search reads "<Game> Rules, Scoring, and Strategy". */}
      <h1 className={styles.gameTitle}>{game.name} <span className={styles.subheading}>{GAME_PAGE_SUBHEADING}</span></h1>
    </section>}
    <div className={styles.body}>
      {/* Quick Summary first, then the same three parts (owner 2026-12-13). */}
      <section id="summary" className={styles.firstBlock} aria-labelledby="summary-title">
        <h2 id="summary-title">Quick Summary</h2>
        <p className={styles.summary}>{game.summary}</p>
      </section>

      {/* Same three parts on every game (owner 2026-12-13): Rules, Scoring, Strategy. */}
      {GAME_PARTS.filter((part) => !parts || parts.includes(part.key)).map((part) => <section key={part.key} id={part.key} className={styles.block} aria-labelledby={`${part.key}-title`}>
        <h2 id={`${part.key}-title`}>{part.title}</h2>
        {game[part.key].map((b, j) => <Block key={j} block={b} />)}
      </section>)}

      {showFaq && <section className={styles.block} aria-labelledby="faq">
        <h2 id="faq">FAQ</h2>
        <div className={styles.faq}>{game.faq.map((f) => <details key={f.q} open><summary>{f.q}</summary><p>{f.a}</p></details>)}</div>
      </section>}

      {footer !== undefined ? footer : <>
        {related.length > 0 && <nav className={styles.related} aria-label="Related games">
          <p className={styles.relatedLabel}>RELATED</p>
          <ul>{related.map((r) => <li key={r.slug}><Link href={`/website/games/${r.slug}`}>{r.name}</Link></li>)}<li><Link href="/website/games">All golf games</Link></li></ul>
        </nav>}
        {related.length === 0 && <p className={styles.back}><Link href="/website/games">← All golf games</Link></p>}
      </>}
    </div>
  </article>
  );
}

/** One game's rules page, phone first: Quick Summary, Rules / Scoring / Strategy, FAQ, related games. */
export function GameRulePage({ game, accountActions }: { game: GameRule; accountActions?: ReactNode }) {
  const url = `${SITE}/website/games/${game.slug}`;
  const breadcrumbs = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Balata", item: `${SITE}/website` },
      { "@type": "ListItem", position: 2, name: "Golf games", item: `${SITE}/website/games` },
      { "@type": "ListItem", position: 3, name: game.name, item: url },
    ],
  };
  return <WebsiteShell active="Games" accountActions={accountActions}>
    <JsonLd data={gameFaqJsonLd(game)} />
    <JsonLd data={breadcrumbs} />
    <GameRuleArticle game={game} />
    <GetTheApp copy={game.cta} />
  </WebsiteShell>;
}
