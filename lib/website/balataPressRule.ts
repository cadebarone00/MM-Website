/**
 * Balata Press as a page in the golf games format (owner 2026-12-15: "build it exactly in the same format that we built the other
 * competition and game ones"): Quick Summary, then Rules (with Quick calls), Scoring (with an example), Strategy, FAQ.
 * The words come from lib/games/balataPressContent.ts (shared with the app) and the example is worked out by the real scoring
 * engine, so this page can never disagree with the game. Plain data, no web code.
 */
import { BALATA_PRESS, EXAMPLE_TOTAL_HOLES, pressOutcomes, workedExample } from "../games/balataPressContent";
import type { GameRule, RuleBlock } from "./gameRules";

export const BALATA_PRESS_SLUG = "balata-press";

const bold = (text: string, on: boolean) => (on ? `**${text}**` : text);

export function balataPressRule(): GameRule {
  const example = workedExample();
  const outcome = pressOutcomes(2);
  const cells = example.cells;

  const rules: RuleBlock[] = [
    { kind: "list", items: BALATA_PRESS.rules.map((r) => `**${r.title}** ${r.body}`) },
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
      `**Press, then win the next hole:** the margin. Win the first hole by ${outcome.margin} strokes and the press pays ${outcome.nextHoleWon}.`,
      `**Press, then tie the next hole:** ${outcome.nextHoleTied} points.`,
      `**Press, then lose the next hole:** the other side gets ${outcome.nextHoleLostGivesOpponent} point.`,
      "**Tie a hole:** 0 points for both sides.",
      "**Win the last hole:** 1 point.",
    ] },
    { kind: "label", text: `Example: ${EXAMPLE_TOTAL_HOLES} holes, 1 against 1` },
    { kind: "table", columns: ["Hole", "You", "Them", "Press", "Points"], rows: cells.map((c) => [
      String(c.hole),
      bold(String(c.you), c.you < c.them),
      bold(String(c.them), c.them < c.you),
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
