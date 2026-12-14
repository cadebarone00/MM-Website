/**
 * The public golf games rules library (owner 2026-12-13): one entry per game, shown at /website/games/<slug>.
 * The words live in gameRulesContent.ts (the owner's own); this file is the shape + helpers. Plain data, no web code.
 */
import { GAME_RULE_CONTENT } from "./gameRulesContent";

export type GameQA = { q: string; a: string };

/** A piece of a page part. Text may use `**bold**`; a label is a small heading inside a part ("Quick calls"). */
export type RuleBlock =
  | { kind: "list"; items: string[] }
  | { kind: "table"; columns: string[]; rows: string[][] }
  | { kind: "p"; text: string }
  | { kind: "label"; text: string };

/** Every game page has the same three parts, in this order (owner 2026-12-13). */
export const GAME_PARTS = [
  { key: "rules", title: "Rules" },
  { key: "scoring", title: "Scoring" },
  { key: "strategy", title: "Strategy" },
] as const;

export type GameCategory = "team" | "scoring" | "betting" | "side";

export type GameRule = {
  slug: string;
  name: string;
  /** Other names a list on the site may use for this game (e.g. "Sixes (Round Robin)"). */
  aliases?: string[];
  category: GameCategory;
  /** Usual group size, betting games only. */
  players?: string;
  /** The library list's one-line summary. */
  oneLine: string;
  /** Browser tab + Google result title (at most 60 characters). */
  seoTitle: string;
  /** Google result description (at most 160 characters). */
  seoDescription: string;
  /** Two sentences, first thing in the cream area of the page (owner 2026-12-13). */
  summary: string;
  /** How it works, then "Quick calls". */
  rules: RuleBlock[];
  /** Points, handicaps and the example scorecard. */
  scoring: RuleBlock[];
  /** Tips. */
  strategy: RuleBlock[];
  faq: GameQA[];
  /** Slugs of related games, linked at the bottom. */
  related: string[];
  cta: string;
};

export const GAME_CATEGORIES: { id: GameCategory; title: string }[] = [
  { id: "team", title: "Team formats" },
  { id: "scoring", title: "Scoring formats" },
  { id: "betting", title: "Betting games" },
  { id: "side", title: "Side games and contests" },
];

/** Every game page's subheading, under the game's name (owner 2026-12-13: "that's all these are"). */
export const GAME_PAGE_SUBHEADING = "Rules, Scoring, and Strategy";

/** The library page's own words (from the owner's hub doc). */
export const GAMES_LIBRARY = {
  h1: "Golf Games and Formats",
  intro: "Every golf game and format your group needs, explained in about a minute each. Pick one for your next round, trip or league.",
  seoTitle: "Golf Games and Formats: Rules for Every Game | Balata",
  seoDescription: "Quick rules for every golf game and format: scramble, skins, Nassau, Wolf, Stableford, Vegas and more. Each one explained in about a minute.",
};

export const GAME_RULES: GameRule[] = GAME_RULE_CONTENT;

/** The game for a page address, or null when there is none. */
export function getGameRule(slug: string): GameRule | null {
  return GAME_RULES.find((g) => g.slug === slug) ?? null;
}

/** The games in one library group, in page order. */
export function gamesInCategory(category: GameCategory): GameRule[] {
  return GAME_RULES.filter((g) => g.category === category);
}

/** A game's related pages that exist. */
export function relatedGames(game: GameRule): GameRule[] {
  return game.related.map(getGameRule).filter((g): g is GameRule => g !== null && g.slug !== game.slug);
}

/** The rules page address for a game name as a list on the site writes it (name or alias, any case), or null. */
export function gameRuleHref(name: string): string | null {
  const key = name.trim().toLowerCase();
  if (!key) return null;
  const game = GAME_RULES.find((g) => g.name.toLowerCase() === key || g.aliases?.some((a) => a.toLowerCase() === key));
  return game ? `/website/games/${game.slug}` : null;
}

/** Splits `**bold**` text into plain and bold parts, for rendering. */
export function inlineParts(text: string): { text: string; bold: boolean }[] {
  return text.split(/(\*\*[^*]+\*\*)/).filter(Boolean).map((part) =>
    part.startsWith("**") && part.endsWith("**") && part.length > 4 ? { text: part.slice(2, -2), bold: true } : { text: part, bold: false });
}

/** Text with the bold markers removed (for Google's labels). */
export function plainText(text: string): string {
  return inlineParts(text).map((p) => p.text).join("");
}

/** Google's FAQ label for a game page. */
export function gameFaqJsonLd(game: GameRule) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: game.faq.map((item) => ({
      "@type": "Question",
      name: plainText(item.q),
      acceptedAnswer: { "@type": "Answer", text: plainText(item.a) },
    })),
  };
}
