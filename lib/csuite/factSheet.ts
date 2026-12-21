/**
 * The one-page fact sheet Claude's scheduled task reads each morning (design section 4). Short on purpose: numbers,
 * what's new, what's waiting, and the rules. Claude writes from this and never invents numbers.
 */
import { DAILY_DRAFT_CAP, TOP_FIVE_MAX, type AgentKey } from "./limits.ts";

export type { AgentKey };
export type AgentReport = { agent: AgentKey; label: string; score: number | null; max: number; ran: boolean; facts: Record<string, unknown> };
export type QueueRef = { id: string; agent: AgentKey; title: string };
export type FactSheet = {
  date: string;
  reports: AgentReport[];
  waiting: QueueRef[];
  sentBack: (QueueRef & { note: string | null })[];
  caps: { topFive: number; draftsPerAgent: Record<AgentKey, number> };
  rules: string[];
};

export const WRITING_RULES = [
  "Write like a person talking to Cade and Cam: full sentences with context. Bullets are fine, each one a real sentence.",
  "Never use long dashes or dot separators, and never write clipped fragments like 'Why: X. Owner: Y.'",
  "Never invent numbers. Use only the numbers in this fact sheet.",
  "Rank the top 5 like this: Apple and launch blockers first, then money in, then money saved, then everything else.",
  "Drafts are only suggestions. Nothing is posted, sent or spent until Cade or Cam approves it.",
  "Items that were sent back come with a note. Use the note to do better next time.",
  "No HTML. Plain text only.",
];

export function buildFactSheet(input: { date: string; reports: AgentReport[]; waiting: QueueRef[]; sentBack: (QueueRef & { note: string | null })[] }): FactSheet {
  return { ...input, caps: { topFive: TOP_FIVE_MAX, draftsPerAgent: DAILY_DRAFT_CAP }, rules: WRITING_RULES };
}
