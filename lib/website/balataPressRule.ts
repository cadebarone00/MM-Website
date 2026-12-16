/**
 * Balata Press as a page in the golf games format (owner 2026-12-15: "build it exactly in the same format that we built the other
 * competition and game ones"): Quick Summary, then Rules (with Quick calls), Scoring (with an example), Strategy, FAQ.
 * The words come from lib/games/balataPressContent.ts (shared with the app) and the example is worked out by the real scoring
 * engine, so this page can never disagree with the game. Plain data, no web code.
 */
import { BALATA_PRESS, EXAMPLE_HOLES_2V2, EXAMPLE_TOTAL_HOLES, PRESS_FORMATS, pressOutcomes, workedExample, type PressFormat } from "../games/balataPressContent";
import { scorePressMatch } from "../games/pressMatch";
import type { GameRule, RuleBlock } from "./gameRules";

export const BALATA_PRESS_SLUG = "balata-press";

const bold = (text: string, on: boolean) => (on ? `**${text}**` : text);

/** One row of the 2 against 2 example, read off the real scoring engine. Scores show "best / other", the counting score bold. */
type Cell = { hole: number; you: string; them: string; press: boolean; points: number; pointsTo: "you" | "them" | null };
function example2v2(): { cells: Cell[]; youPoints: number; themPoints: number } {
  const result = scorePressMatch(EXAMPLE_HOLES_2V2, EXAMPLE_HOLES_2V2.length);
  const pair = (scores: readonly number[], won: boolean) => {
    const sorted = [...scores].sort((x, y) => x - y);
    return `${bold(String(sorted[0]), won)} / ${sorted[1]}`;
  };
  const cells = result.holes.map((h, i): Cell => {
    const pts = h.points ?? 0;
    const to = pts === 0 || h.winner === null ? null : (pts < 0 ? (h.winner === "a" ? "b" : "a") : h.winner);
    return { hole: i + 1, you: pair(EXAMPLE_HOLES_2V2[i].a, h.winner === "a"), them: pair(EXAMPLE_HOLES_2V2[i].b, h.winner === "b"), press: h.pressed, points: Math.abs(pts), pointsTo: to === "a" ? "you" : to === "b" ? "them" : null };
  });
  return { cells, youPoints: result.a, themPoints: result.b };
}

/**
 * The page in the games format. No format = the shared text that covers both (used for the page's metadata and tests).
 * "1v1" / "2v2" = the page's bottom switch: the format's own "who plays" and "margin" rules, and that format's worked example.
 */
export function balataPressRule(format?: PressFormat): GameRule {
  const one = workedExample();
  const two = format === "2v2" ? example2v2() : null;
  const example = two ?? { youPoints: one.youPoints, themPoints: one.themPoints, cells: one.cells.map((c): Cell => ({ ...c, you: bold(String(c.you), c.you < c.them), them: bold(String(c.them), c.them < c.you) })) };
  const outcome = pressOutcomes(2);
  const cells = example.cells;
  const fmt = format ? PRESS_FORMATS[format] : null;
  const ruleText = BALATA_PRESS.rules.map((r) => {
    if (fmt && r.title.startsWith("Play 1 against 1 or 2 against 2")) return fmt.playRule;
    if (fmt && r.title === "A press is worth the margin.") return { title: r.title, body: fmt.marginBody };
    return r;
  });

  const rules: RuleBlock[] = [
    { kind: "list", items: ruleText.map((r) => `**${r.title}** ${r.body}`) },
    { kind: "label", text: "Quick calls" },
    { kind: "list", items: [...BALATA_PRESS.quickCalls] },
  ];

  // A press paid by the next hole, a press settled by a tie, and the totals: all read straight off the engine's answer.
  const paid = cells.find((c, i) => c.press && c.points > 0 && cells[i + 1]);
  const tied = cells.find((c) => c.press && c.points === 0);
  const narrative = [
    `Final score: You ${example.youPoints}, Them ${example.themPoints}.`,
    paid ? `On hole ${paid.hole}, ${paid.pointsTo === "you" ? "you" : "they"} pressed and won the next hole too, so the press paid ${paid.points}.` : "",
    tied ? `On hole ${tied.hole}, the press was settled by a tied hole and paid nothing.` : "",
  ].filter(Boolean).join(" ");

  const scoring: RuleBlock[] = [
    { kind: "list", items: [
      "**Win a hole and bank it:** 1 point.",
      `**Press, then win the next hole:** the margin. Won the first hole by ${outcome.margin} strokes? That press pays ${outcome.nextHoleWon}.`,
      `**Press, then tie the next hole:** ${outcome.nextHoleTied} points.`,
      `**Press, then lose the next hole:** the other side gets ${outcome.nextHoleLostGivesOpponent} point for the last hole plus the point for winning the hole: ${outcome.nextHoleLostGivesOpponent + 1} total points.`,
      "**The winner may then press that hole’s point for the margin.**",
      "**Tie a hole:** 0 points for both sides.",
      "**Win the last hole:** 1 point.",
    ] },
    { kind: "label", text: `Example: ${EXAMPLE_TOTAL_HOLES} holes, ${(fmt ?? PRESS_FORMATS["1v1"]).long}` },
    { kind: "table", columns: ["Hole", "You", "Them", "Press", "Points"], rows: cells.map((c) => [
      String(c.hole),
      c.you,
      c.them,
      c.press ? "Press" : "-",
      c.points > 0 ? `${c.pointsTo === "you" ? "You" : "Them"} ${c.points}` : "0",
    ]) },
    { kind: "p", text: narrative },
  ];

  return {
    slug: BALATA_PRESS_SLUG,
    name: BALATA_PRESS.name,
    category: "scoring",
    oneLine: BALATA_PRESS.tagline,
    seoTitle: BALATA_PRESS.guideTitle,
    seoDescription: BALATA_PRESS.guideDescription,
    summary: BALATA_PRESS.summary,
    rules,
    scoring,
    strategy: [{ kind: "list", items: [...BALATA_PRESS.strategy] }],
    faq: BALATA_PRESS.faq.map((f) => ({ q: f.q, a: f.a })),
    related: [],
    cta: BALATA_PRESS.cta,
  };
}
