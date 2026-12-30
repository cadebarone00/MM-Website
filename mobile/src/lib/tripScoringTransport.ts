import { opResultsFromJson } from "@/lib/platform/tripScoring";
import type { SendBatch, SendResult } from "@/lib/platform/scoringSync";
import { nudgeMyLiveActivity } from "./liveActivityNudge.ts";

type Reply = { status: number; body: unknown };
type Request = (path: string, init: { method: "POST"; body: unknown }) => Promise<Reply>;

/** Send the shared queue's idempotent operations with the account that created them. */
export function tripScoringTransport(tripId: string, profileId: string, request: Request): SendBatch {
  return async batch => {
    if (batch.ops.some(op => op.profileId !== profileId || op.tripId !== tripId || op.groupId !== batch.groupId || op.scoredProfileId !== batch.scoredProfileId)) return { ok: false, reason: "wrong-account" };
    // A Scorekeeper round: the scorekeeper's scores for another player go to their own route (lib/platform/tripScorekeeping.ts).
    const keeper = batch.ops.every(op => op.kind === "keeper");
    // A shared ball (Alternate Shot, Scramble, Chapman): one side's score, on the same route (lib/platform/sharedBall.ts).
    const ball = batch.ops.every(op => op.kind === "ball");
    if ((!keeper && batch.ops.some(op => op.kind === "keeper")) || (!ball && batch.ops.some(op => op.kind === "ball"))) return { ok: false, reason: "error" };
    let reply: Reply;
    try {
      reply = await request(keeper || ball ? `/api/app/golf-trips/${encodeURIComponent(tripId)}/scorekeeping` : `/api/golf-trips/${encodeURIComponent(tripId)}/scoring`, { method: "POST", body: {
        ...(keeper ? { action: "scores" } : ball ? { action: "ball-scores", round: batch.ops[0].roundNumber } : {}),
        groupId: batch.groupId, scoredProfileId: batch.scoredProfileId, expectedProfileId: profileId,
        ops: batch.ops.map(op => ({ opId: op.opId, baseVersion: op.baseVersion, supersedes: op.supersedes, clientUpdatedAt: op.clientUpdatedAt, entry: op.entry, ...(op.correctionRequestId ? { correctionRequestId: op.correctionRequestId } : {}) })),
      } });
    } catch { return { ok: false, reason: "offline" }; }
    if (reply.status === 0) return { ok: false, reason: "offline" };
    if (reply.status === 401) return { ok: false, reason: "signed-out" };
    const body = reply.body && typeof reply.body === "object" ? reply.body as { ok?: unknown; reason?: unknown } : null;
    if (reply.status === 409 && body?.reason === "wrong-account") return { ok: false, reason: "wrong-account" };
    if (reply.status === 403 && body?.reason === "locked") return { ok: false, reason: "locked" };
    // The scorekeeper was changed, or that card is in: these scores can never apply. Kept on the phone, not resent.
    if ((keeper || ball) && reply.status === 403) return { ok: false, reason: "locked" };
    if (reply.status < 200 || reply.status >= 300 || body?.ok !== true) return { ok: false, reason: "error" };
    const parsed = opResultsFromJson(reply.body);
    if (!parsed || parsed.results.length !== batch.ops.length || new Set(parsed.results.map(result => result.opId)).size !== batch.ops.length || parsed.results.some(result => !batch.ops.some(op => op.opId === result.opId))) return { ok: false, reason: "error" };
    nudgeMyLiveActivity(); // the island shows the new score (Live Activity S3)
    return { ok: true, results: parsed.results, scoring: parsed.scoring } satisfies SendResult;
  };
}
