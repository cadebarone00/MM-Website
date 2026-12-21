/**
 * Checks Claude's daily write-up before anything is saved (design sections 2 and 4). Wrong day, too many items,
 * drafts over an agent's cap, HTML, long dashes or dot separators are all refused with a reason Claude can fix.
 */
import { DAILY_DRAFT_CAP, TOP_FIVE_MAX, type AgentKey } from "./limits.ts";

export type Why = "launch" | "money_in" | "money_saved" | "growth" | "risk";
export type Writeup = {
  date: string;
  opening: string;
  topFive: { text: string; why: Why; minutes: number | null; owner: "cade" | "cam" | null }[];
  sections: { agent: AgentKey; bullets: string[] }[];
  drafts: { agent: AgentKey; kind: string; title: string; body: string }[];
  writerMinutes: number | null;
};

const AGENTS = Object.keys(DAILY_DRAFT_CAP) as AgentKey[];
const WHYS: Why[] = ["launch", "money_in", "money_saved", "growth", "risk"];
const MAX_CHARS = 2000;
const BANNED = /[—·<>]/;

type Result = { ok: true; writeup: Writeup } | { ok: false; reason: string };
const fail = (reason: string): Result => ({ ok: false, reason });
const isObj = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const numOrNull = (v: unknown) => v === null || v === undefined || (typeof v === "number" && Number.isFinite(v) && v >= 0);

function badText(v: unknown, where: string, required = true): string | null {
  if (typeof v !== "string" || (required && !v.trim())) return `${where} must be text.`;
  if (v.length > MAX_CHARS) return `${where} is over ${MAX_CHARS} characters.`;
  if (BANNED.test(v)) return `${where} has a long dash, a dot separator or an angle bracket. Use plain sentences.`;
  return null;
}

export function validateWriteup(raw: unknown, expectedDate: string): Result {
  if (!isObj(raw)) return fail("The write-up must be a JSON object.");
  if (raw.date !== expectedDate) return fail(`The date must be ${expectedDate}.`);
  const opening = badText(raw.opening, "opening");
  if (opening) return fail(opening);
  if (!Array.isArray(raw.topFive) || raw.topFive.length > TOP_FIVE_MAX) return fail(`topFive must be a list of at most ${TOP_FIVE_MAX} items.`);
  for (const [i, item] of raw.topFive.entries()) {
    if (!isObj(item)) return fail(`topFive ${i + 1} must be an object.`);
    const t = badText(item.text, `topFive ${i + 1}`);
    if (t) return fail(t);
    if (!WHYS.includes(item.why as Why)) return fail(`topFive ${i + 1} needs why: ${WHYS.join(", ")}.`);
    if (!numOrNull(item.minutes)) return fail(`topFive ${i + 1} minutes must be a number or null.`);
    if (!(item.owner === null || item.owner === undefined || item.owner === "cade" || item.owner === "cam")) return fail(`topFive ${i + 1} owner must be cade, cam or null.`);
  }
  if (!Array.isArray(raw.sections)) return fail("sections must be a list.");
  for (const s of raw.sections) {
    if (!isObj(s) || !AGENTS.includes(s.agent as AgentKey) || !Array.isArray(s.bullets)) return fail("Each section needs a known agent and a bullets list.");
    for (const b of s.bullets) { const t = badText(b, `${String(s.agent)} bullet`); if (t) return fail(t); }
  }
  const drafts = raw.drafts ?? [];
  if (!Array.isArray(drafts)) return fail("drafts must be a list.");
  const counts: Partial<Record<AgentKey, number>> = {};
  for (const d of drafts) {
    if (!isObj(d) || !AGENTS.includes(d.agent as AgentKey)) return fail("Each draft needs a known agent.");
    const agent = d.agent as AgentKey;
    counts[agent] = (counts[agent] ?? 0) + 1;
    if (counts[agent]! > DAILY_DRAFT_CAP[agent]) return fail(`Too many ${agent} drafts today. The limit is ${DAILY_DRAFT_CAP[agent]}.`);
    for (const [key, value] of [["kind", d.kind], ["title", d.title], ["body", d.body]] as const) {
      const t = badText(value, `${agent} draft ${key}`);
      if (t) return fail(t);
    }
  }
  if (!numOrNull(raw.writerMinutes)) return fail("writerMinutes must be a number or null.");
  return { ok: true, writeup: { ...(raw as unknown as Writeup), drafts: drafts as Writeup["drafts"], writerMinutes: (raw.writerMinutes as number | undefined) ?? null } };
}
