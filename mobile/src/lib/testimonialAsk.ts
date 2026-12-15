/**
 * Testimonial ask (spec: project_specs.md "Testimonial collector", 2026-12-14): the milestones that trigger the ask and
 * the words for each. Plain data + pure helpers so the simulator, the real ask card and the push all use the same words.
 */
export type TestimonialMilestone = "fifthRound" | "firstTrip" | "firstTourney" | "firstLeague" | "thirtyDays";

export type MilestoneCopy = {
  id: TestimonialMilestone;
  /** Short name for the simulator's controls. */
  label: string;
  /** What just happened (shown in the sim so it's clear when the ask fires). */
  trigger: string;
  /** White headline at the top of the Share a Review! slide-up. */
  headline: string;
  /** The gold line under the headline. */
  gold: string;
  /** Lock-screen push (only if their notifications are on). */
  pushTitle: string;
  pushBody: string;
};

export const MILESTONES: readonly MilestoneCopy[] = [
  { id: "fifthRound", headline: "Congrats on 5 Rounds!", gold: "Share a Review", label: "5th round", trigger: "Finishes their 5th round", pushTitle: "Five rounds on Balata", pushBody: "How's it going? Share a sentence about your experience." },
  { id: "firstTrip", headline: "Have an Awesome Trip?", gold: "Share a Review!", label: "First trip", trigger: "Their first Golf Trip finishes", pushTitle: "Your trip is done", pushBody: "How did Balata do for your group? Share a sentence." },
  { id: "firstTourney", headline: "First Tourney Complete!", gold: "Share a Review", label: "First tourney", trigger: "Their first Tourney finishes", pushTitle: "Your tourney is final", pushBody: "How did Balata work for the tournament? Share a sentence." },
  { id: "firstLeague", headline: "First League Complete!", gold: "Share a Review", label: "First league", trigger: "Their first League season finishes", pushTitle: "League season complete", pushBody: "How did Balata work for your league? Share a sentence." },
  { id: "thirtyDays", headline: "Enjoying the app?", gold: "Share a Review!", label: "30 days", trigger: "30 days after sign-up, with 3+ rounds", pushTitle: "A month with Balata", pushBody: "What do you think so far? Share a sentence." },
] as const;

export const milestoneCopy = (id: TestimonialMilestone): MilestoneCopy => MILESTONES.find((m) => m.id === id) ?? MILESTONES[0]!;

export const QUOTE_MIN = 10;
export const QUOTE_MAX = 500;
export const PERMISSION_TEXT = "Balata may show this on its website and in marketing.";

/** Why the Send button is greyed out, or null when the form can be sent. */
export function testimonialProblem({ quote, name, anonymous, permission }: { quote: string; name: string; anonymous: boolean; permission: boolean }): string | null {
  const length = quote.trim().length;
  if (length < QUOTE_MIN) return `Write at least ${QUOTE_MIN} characters.`;
  if (length > QUOTE_MAX) return `Keep it under ${QUOTE_MAX} characters.`;
  if (!anonymous && !name.trim()) return "Add the name to show.";
  if (!permission) return "Tick the box so we can share it.";
  return null;
}
