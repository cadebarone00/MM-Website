import type { HighlightConfig } from "../highlights/types.ts";
import { fillBlanks } from "./catalog.ts";

/**
 * Round alerts reuse the trip Highlights wording (owner 2026-12-24): birdie streaks, eagles, albatrosses, holes in one
 * and the new-PR finish say exactly what trip members see. Only Approved wording; a version with a blank we can't fill
 * is skipped. Editing the wording in the Highlights Admin changes these too.
 */
export const HIGHLIGHT_RULE = {
  birdieStreak: "HL-001", eagle: "HL-002", albatross: "HL-003", holeInOne: "HL-004", followedRoundPr: "HL-009",
} as const;
export type HighlightWordKind = keyof typeof HIGHLIGHT_RULE;

export function highlightWords(config: HighlightConfig, kind: string, values: Record<string, string>, random: () => number = Math.random): { title: string; body: string } | null {
  const ruleId = (HIGHLIGHT_RULE as Record<string, string>)[kind];
  const rule = ruleId ? config.rules.find((r) => r.id === ruleId && r.status === "Approved") : null;
  if (!rule) return null;
  const open = rule.conditionals.filter((c) => c.status === "Approved");
  // A streak: its own tier, or the highest one below it for a longer run (3 is the first).
  const streak = kind === "birdieStreak" ? Number(values.Streak) : null;
  const tiers = open.filter((c) => typeof c.tier === "number" && streak !== null && c.tier <= streak).sort((a, b) => (b.tier as number) - (a.tier as number));
  const conditional = streak !== null ? tiers[0] : open[0];
  if (!conditional) return null;
  const choices = conditional.variations.filter((v) => v.status === "Approved")
    .map((v) => ({ title: fillBlanks(v.headline, values), body: fillBlanks(v.body, values) }))
    .filter((w) => !/\{[^}]*\}/.test(w.title + w.body));
  return choices.length ? choices[Math.min(choices.length - 1, Math.floor(random() * choices.length))] : null;
}
