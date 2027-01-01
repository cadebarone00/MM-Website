import { puttsFit } from "./stats/hole.ts";
import { tripScoringFromJson, type TripRoundScoring } from "./tripScoring";

/**
 * Permanent submission (Player & Attest Step 5). The server decides (supabase/golf_trip_scoring_submission.sql →
 * submit_trip_scorecard); these are the same rules in TypeScript, so the phone can explain a refusal before asking and
 * the rules are tested. A card can be submitted when:
 *   * the signed-in golfer is submitting their OWN card;
 *   * every hole 1–18 has their strokes, putts, fairway and green (trip courses have no pars yet, so every hole asks
 *     for a fairway, exactly as the Scoring sheet does);
 *   * their attester's strokes match theirs on every hole;
 *   * on a card reopened for a correction, the attester has entered every corrected hole again ("unattested" until then;
 *     the server also checks each is a new attestation for that correction);
 *   * nothing changed since the phone last loaded the card (cardVersion), and nothing is still waiting to sync.
 * Once submitted, the card is locked: the database refuses any change to it, including late offline writes.
 */

const HOLES = Array.from({ length: 18 }, (_, i) => i + 1);

export type SubmissionCheck =
  | { ok: true; alreadySubmitted?: true }
  | { ok: false; reason: "not-yours" | "no-attester" }
  | { ok: false; reason: "incomplete" | "inconsistent" | "mismatch" | "unattested"; holes: number[] };

/** `correctionHoles`: the holes of my approved correction while my card is reopened (their old attestation was cleared). */
/** `statsOn` false = the round has stats switched off (roundStatsOn): the card needs a score on every hole, nothing else. */
export function submissionCheck(scoring: TripRoundScoring, actorId: string, golferId: string, correctionHoles: number[] = [], statsOn = true): SubmissionCheck {
  if (actorId !== golferId) return { ok: false, reason: "not-yours" };
  const me = scoring.groups.flatMap((g) => g.players).find((p) => p.profileId === golferId);
  if (!me) return { ok: false, reason: "not-yours" };
  if (me.submittedAt) return { ok: true, alreadySubmitted: true };
  if (scoring.attestationRequired !== false && !me.attesterProfileId) return { ok: false, reason: "no-attester" };
  const row = (by: string, hole: number) => scoring.entries.find((e) => e.scoredProfileId === golferId && e.enteredByProfileId === by && e.hole === hole);
  // No fairway on a par 3 (the round's confirmed pars say which holes are); with no pars, every hole asks for one.
  const par3 = (h: number) => scoring.pars?.pars?.[h - 1] === 3;
  const incomplete = HOLES.filter((h) => { const e = row(golferId, h); return !e || e.strokes === null || (statsOn && (e.putts === null || (e.fairway === null && !par3(h)) || e.green === null)); });
  if (incomplete.length) return { ok: false, reason: "incomplete", holes: incomplete };
  // Putts must be lower than the score (the one rule, lib/platform/stats/hole.ts puttsFit; owner 2026-12-30).
  const inconsistent = HOLES.filter((h) => { const e = row(golferId, h); return e !== undefined && e.putts !== null && e.strokes !== null && !puttsFit(e.strokes, e.putts); });
  if (inconsistent.length) return { ok: false, reason: "inconsistent", holes: inconsistent };
  if (scoring.attestationRequired === false) return { ok: true };
  const unattested = correctionHoles.filter((h) => (row(me.attesterProfileId as string, h)?.strokes ?? null) === null);
  if (unattested.length) return { ok: false, reason: "unattested", holes: unattested };
  const mismatch = HOLES.filter((h) => row(me.attesterProfileId as string, h)?.strokes !== row(golferId, h)?.strokes);
  if (mismatch.length) return { ok: false, reason: "mismatch", holes: mismatch };
  return { ok: true };
}

/** The card's version: the sum of my own rows' and my attester's rows' versions (any change to either moves it). */
export function cardVersion(scoring: TripRoundScoring, golferId: string): number {
  const attester = scoring.groups.flatMap((g) => g.players).find((p) => p.profileId === golferId)?.attesterProfileId;
  return scoring.entries.filter((e) => e.scoredProfileId === golferId && (e.enteredByProfileId === golferId || (scoring.attestationRequired !== false && e.enteredByProfileId === attester)))
    .reduce((sum, e) => sum + e.version, 0);
}

export const submitBodyFrom = (groupId: string, golferProfileId: string, version: number) =>
  ({ groupId, golferProfileId, expectedProfileId: golferProfileId, cardVersion: version });

export type SubmitResult =
  | { status: "submitted" | "already-submitted"; submittedAt: string; scoring: TripRoundScoring | null }
  | { status: "rejected"; reason: "incomplete" | "inconsistent" | "mismatch" | "attest-mismatch" | "unattested" | "stale" | "no-attester"; holes: number[]; scoring: TripRoundScoring | null };

/** submit_trip_scorecard's answer, checked; null for anything unexpected. */
export function submitResultFromJson(value: unknown): SubmitResult | null {
  if (!value || typeof value !== "object") return null;
  const v = value as Record<string, unknown>;
  const scoring = v.scoring === null || v.scoring === undefined ? null : tripScoringFromJson(v.scoring);
  if ((v.status === "submitted" || v.status === "already-submitted") && typeof v.submittedAt === "string") return { status: v.status, submittedAt: v.submittedAt, scoring };
  if (v.status === "rejected" && ["incomplete", "inconsistent", "mismatch", "attest-mismatch", "unattested", "stale", "no-attester"].includes(String(v.reason)) && Array.isArray(v.holes) && v.holes.every((h) => Number.isInteger(h)))
    return { status: "rejected", reason: v.reason as "incomplete", holes: v.holes as number[], scoring };
  return null;
}

/** A refusal in plain words for the Card. */
export function submitRefusal(result: Extract<SubmitResult, { status: "rejected" }>): string {
  if (result.reason === "incomplete") return `Finish hole ${result.holes.join(", ")} before submitting.`;
  if (result.reason === "inconsistent") return `Score & Putts are not possible on hole ${result.holes.join(", ")}. Putts must be lower than the score.`;
  if (result.reason === "mismatch") return `Your attester's score doesn't match yours on hole ${result.holes.join(", ")}.`;
  // Both green (owner 2026-12-30, supabase/golf_trip_submit_both_green.sql): the card I keep must match my player's own.
  if (result.reason === "attest-mismatch") return `The scores you kept for your player don't match their card on hole ${result.holes.join(", ")}. Check with them and fix whichever is wrong.`;
  if (result.reason === "unattested") return `Your attester hasn't re-attested hole ${result.holes.join(", ")} for this correction yet. They need to enter ${result.holes.length === 1 ? "it" : "them"} again before you can resubmit.`;
  if (result.reason === "stale") return "Scores changed while you were submitting. Check the card and submit again.";
  return "This card has no attester, so it can't be submitted.";
}
