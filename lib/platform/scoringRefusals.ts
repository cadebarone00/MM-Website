/**
 * Score refusals that can never succeed on a retry (review 2026-12-31). The phone keeps such a change, marks it as not
 * gone in, and stops resending it. Without this the same change is resent every few seconds for ever, and because
 * something is always "still saving" the player can never press Submit Round or Hand Over.
 *
 * The messages are the database functions' own words:
 *  - a card that is already submitted (`save_hole_score_ops`, `save_trip_ball_ops`);
 *  - a shared-ball side whose score someone else now enters (`save_trip_ball_ops`, after Hand Over or a new scorekeeper);
 *  - an own-card score sent for a group that shares one ball (`guard_trip_shared_ball`).
 */
const LOCKED_MESSAGES = new Set([
  "That card is already submitted.",
  "Someone else is keeping your side's score now.",
  "Your side shares one score this round. Update the app to keep score.",
]);

export const lockedRefusal = (error: { code?: string; message?: string }): boolean =>
  error.code === "42501" && LOCKED_MESSAGES.has(error.message ?? "");
