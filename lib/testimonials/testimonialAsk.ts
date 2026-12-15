import { LIMITS } from "./testimonials.ts";

/**
 * When to ask a golfer for a testimonial (project_specs.md "Feature: Testimonial collector", Part 2). Pure rules; the
 * server gathers the facts. The app shows the "Share a Review!" slide-up the next time it opens after a milestone.
 */
export const MILESTONE_IDS = ["fifthRound", "firstTrip", "firstTourney", "firstLeague", "thirtyDays"] as const;
export type MilestoneId = (typeof MILESTONE_IDS)[number];
export const isMilestone = (value: unknown): value is MilestoneId => typeof value === "string" && (MILESTONE_IDS as readonly string[]).includes(value);

/** The lock-screen push for each milestone (owner-approved in the simulator 2026-12-14). Tapping it opens the app, where the slide-up shows. */
export const PUSH_WORDS: Record<MilestoneId, { title: string; body: string }> = {
  fifthRound: { title: "Five rounds on Balata", body: "How's it going? Share a sentence about your experience." },
  firstTrip: { title: "Your trip is done", body: "How did Balata do for your group? Share a sentence." },
  firstTourney: { title: "Your tourney is final", body: "How did Balata work for the tournament? Share a sentence." },
  firstLeague: { title: "League season complete", body: "How did Balata work for your league? Share a sentence." },
  thirtyDays: { title: "A month with Balata", body: "What do you think so far? Share a sentence." },
};

/** pending = the push went out and the slide-up hasn't shown yet (the next app open shows it). */
export type AskOutcome = "pending" | "shown" | "submitted" | "dismissed";
export type AskRow = { milestone: MilestoneId; askedAt: string; outcome: AskOutcome };
export type AskFacts = {
  /** Rounds they played themselves (not imported history). */
  rounds: number;
  /** Golf Trips they're on that are over. */
  finishedTrips: number;
  endedTourneys: number;
  endedLeagues: number;
  joinedAt: string;
  now: Date;
};

export const ASK_GAP_DAYS = 90;
export const THIRTY_DAYS = 30;
const DAY = 86_400_000;

/** Which milestone to ask about right now, or null. First match wins in this order: trip, tourney, league, 5th round, 30 days. */
export function decideAsk(facts: AskFacts, history: readonly AskRow[]): MilestoneId | null {
  if (history.some((a) => a.outcome === "submitted")) return null; // already shared one
  if (history.filter((a) => a.outcome === "dismissed").length >= 2) return null; // said "not now" twice: leave them alone
  const last = Math.max(0, ...history.map((a) => Date.parse(a.askedAt) || 0));
  if (last && facts.now.getTime() - last < ASK_GAP_DAYS * DAY) return null; // at most one ask per 90 days
  const met: Record<MilestoneId, boolean> = {
    firstTrip: facts.finishedTrips >= 1,
    firstTourney: facts.endedTourneys >= 1,
    firstLeague: facts.endedLeagues >= 1,
    fifthRound: facts.rounds >= 5,
    thirtyDays: facts.rounds >= 3 && facts.now.getTime() - Date.parse(facts.joinedAt) >= THIRTY_DAYS * DAY,
  };
  const asked = new Set(history.map((a) => a.milestone));
  const order: MilestoneId[] = ["firstTrip", "firstTourney", "firstLeague", "fifthRound", "thirtyDays"];
  return order.find((m) => met[m] && !asked.has(m)) ?? null;
}

/** What the app sends when someone writes a review. */
export type AppSubmission = { milestone: MilestoneId; quote: string; name: string; anonymous: boolean; rating: number | null };
type Parsed<T> = { ok: true; value: T } | { ok: false; error: string };

export function submissionFromBody(body: Record<string, unknown> | null): Parsed<AppSubmission> {
  if (!body) return { ok: false, error: "Nothing was sent." };
  if (!isMilestone(body.milestone)) return { ok: false, error: "Unknown milestone." };
  const quote = typeof body.quote === "string" ? body.quote.trim() : "";
  if (quote.length < LIMITS.quoteMin) return { ok: false, error: `Write at least ${LIMITS.quoteMin} characters.` };
  if (quote.length > LIMITS.quoteMax) return { ok: false, error: `Keep it under ${LIMITS.quoteMax} characters.` };
  if (body.permission !== true) return { ok: false, error: "Tick the box so we can share it." };
  const anonymous = body.anonymous === true;
  const name = typeof body.name === "string" ? body.name.trim() : "";
  if (name.length > LIMITS.name) return { ok: false, error: "That name is too long." };
  if (!anonymous && !name) return { ok: false, error: "Add the name to show." };
  const rating = body.rating == null ? null : Number(body.rating);
  if (rating !== null && !(Number.isInteger(rating) && rating >= 1 && rating <= 5)) return { ok: false, error: "Rating must be 1 to 5." };
  return { ok: true, value: { milestone: body.milestone, quote, name, anonymous, rating } };
}
