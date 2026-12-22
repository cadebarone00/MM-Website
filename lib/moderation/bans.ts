/**
 * Bans (owner 2026-12-21, "Dev banning, lifetime or period of time"; Apple Guideline 1.2). Pure, unit-tested rules;
 * the database work is in moderationServer.ts (supabase/account_bans.sql).
 */

export type BanRow = { until: string | null; lifted_at: string | null };
/** The lengths HQ offers: days, or null = for good. */
export const BAN_LENGTHS: { days: number | null; label: string }[] = [
  { days: 1, label: "1 day" }, { days: 7, label: "7 days" }, { days: 30, label: "30 days" }, { days: null, label: "For good" },
];

/** A ban that's on right now: not lifted, and for good or not over yet. */
export const banIsOn = (row: BanRow, now: number) => !row.lifted_at && (row.until === null || Date.parse(row.until) > now);

/** When a ban of `days` ends (null = never). */
export const banUntil = (days: number | null, now: number) => (days === null ? null : new Date(now + days * 86_400_000).toISOString());

/** What a banned person sees when they try to post, or null when they're not banned. */
export function banProblem(rows: BanRow[], now: number): string | null {
  const on = rows.filter((r) => banIsOn(r, now));
  if (!on.length) return null;
  if (on.some((r) => r.until === null)) return "Your account has been removed from Balata for breaking the Community Guidelines.";
  const last = Math.max(...on.map((r) => Date.parse(r.until!)));
  return `Your account can't post until ${new Date(last).toLocaleDateString("en-US", { month: "long", day: "numeric", timeZone: "America/Chicago" })} for breaking the Community Guidelines.`;
}

/** The ban length HQ asked for, or "bad" when it isn't one we offer. */
export function parseBanDays(value: unknown): number | null | "bad" {
  if (value === null) return null;
  return BAN_LENGTHS.some((b) => b.days === value) ? value as number : "bad";
}

/** Supabase auth's ban_duration for a ban of `days` (Go duration; "for good" = 100 years). */
export const authBanDuration = (days: number | null) => `${(days ?? 36_500) * 24}h`;
