import { rowStatus, savedStatus, type RowStatus } from "./holeStatus.ts";
import type { QueuedOp } from "./scoringQueue.ts";
import { tripScoringFromJson, type TripRoundScoring } from "./tripScoring.ts";

/**
 * Scorekeeper on trips (owner 2026-12-30, docs/architecture/scoring-modes.md; supabase/golf_trip_scorekeeper.sql).
 * Pure rules for the app and the routes: how a round is scored, who a group's scorekeeper is, what the scorekeeper's
 * sheet shows and when the round can be submitted for the group.
 */
export type ScoringMode = "scorekeeper" | "individual" | "attesting";
export const SCORING_MODES: { id: ScoringMode; label: string; note: string }[] = [
  { id: "scorekeeper", label: "Scorekeeper", note: "One player in each group enters everyone's scores and submits the round." },
  { id: "individual", label: "Individual", note: "Everyone enters and submits their own card." },
  { id: "attesting", label: "Attesting", note: "Everyone enters their own card and keeps score for one other player. Both must match to submit." },
];
export const isScoringMode = (value: unknown): value is ScoringMode => value === "scorekeeper" || value === "individual" || value === "attesting";

/** How a round is scored when nobody has picked a mode: what the old attesting switch says. */
export const modeFromOldSwitch = (attestationRequired: boolean | undefined): ScoringMode => (attestationRequired === false ? "individual" : "attesting");

/** A round's mode and each playing group's scorekeeper (get_trip_scorekeeping). `scorekeeperId` is null outside Scorekeeper mode. */
export interface TripScorekeeping { mode: ScoringMode; groups: { groupId: string; scorekeeperId: string | null }[] }

/** get_trip_scorekeeping's answer, checked; null for anything unexpected. */
export function scorekeepingFromJson(value: unknown): TripScorekeeping | null {
  if (!value || typeof value !== "object") return null;
  const v = value as { mode?: unknown; groups?: unknown };
  if (!isScoringMode(v.mode) || !Array.isArray(v.groups)) return null;
  const groups: TripScorekeeping["groups"] = [];
  for (const g of v.groups as { groupId?: unknown; scorekeeperId?: unknown }[]) {
    if (!g || typeof g.groupId !== "string" || !(g.scorekeeperId === null || g.scorekeeperId === undefined || typeof g.scorekeeperId === "string")) return null;
    groups.push({ groupId: g.groupId, scorekeeperId: (g.scorekeeperId as string | undefined) ?? null });
  }
  return { mode: v.mode, groups };
}

/**
 * My place in a Scorekeeper round: my group, its scorekeeper, whether that is me, and the other players I keep.
 * null = the round isn't in Scorekeeper mode, or I'm not in a playing group.
 */
export function scorekeeperSeat(scoring: TripRoundScoring, keeping: TripScorekeeping | null, profileId: string) {
  if (keeping?.mode !== "scorekeeper") return null;
  const group = scoring.groups.find((g) => g.players.some((p) => p.profileId === profileId));
  if (!group) return null;
  const players = [...group.players].sort((a, b) => a.playOrder - b.playOrder);
  // The one the server says; a group it doesn't list yet (just made) falls back to the same rule: the first player.
  const keeperId = keeping.groups.find((g) => g.groupId === group.id)?.scorekeeperId ?? players[0]?.profileId ?? null;
  if (!keeperId) return null;
  return {
    groupId: group.id, keeperId, iKeep: keeperId === profileId,
    keeperName: players.find((p) => p.profileId === keeperId)?.displayName ?? "Your scorekeeper",
    others: players.filter((p) => p.profileId !== keeperId).map((p) => ({ profileId: p.profileId, displayName: p.displayName, submitted: p.submittedAt !== null })),
  };
}

/**
 * The other players' rows on the scorekeeper's sheet. Each player's saved score is THEIR own entry (the scorekeeper
 * function saves it that way); a number still on this phone (`ops`, kind "keeper") shows instead and is grey until the
 * server has it. Green = saved. Never red: nobody else enters these scores.
 */
export function scorekeeperRows(scoring: TripRoundScoring, others: { profileId: string }[], ops: QueuedOp[], connected: boolean) {
  const strokes: Record<string, (number | null)[]> = {}, rows: Record<string, RowStatus> = {}, versions: Record<string, number[]> = {};
  for (const { profileId } of others) {
    const saved = Array.from({ length: 18 }, () => null as number | null), version = Array.from({ length: 18 }, () => 0);
    for (const e of scoring.entries) if (e.scoredProfileId === profileId && e.enteredByProfileId === profileId) { saved[e.hole - 1] = e.strokes; version[e.hole - 1] = e.version; }
    const waiting = new Set<number>();
    for (const op of ops) {
      if (op.kind !== "keeper" || op.scoredProfileId !== profileId || op.status === "rejected") continue;
      saved[op.entry.hole - 1] = op.entry.strokes ?? null;
      waiting.add(op.entry.hole);
    }
    strokes[profileId] = saved;
    versions[profileId] = version;
    rows[profileId] = rowStatus(saved.map((s, h) => savedStatus(s, connected && !waiting.has(h + 1))), [0, 18]);
  }
  return { strokes, rows, versions, ready: others.every((p) => rows[p.profileId].done) };
}

export type ScorekeeperSubmit =
  | { status: "submitted" | "already-submitted"; scoring: TripRoundScoring | null }
  | { status: "rejected"; reason: "incomplete"; missing: { profileId: string; holes: number[] }[]; scoring: TripRoundScoring | null }
  | { status: "rejected"; reason: "stats" | "inconsistent"; holes: number[]; scoring: TripRoundScoring | null };

/** submit_scorekeeper_group's answer, checked; null for anything unexpected (never read as a success). */
export function scorekeeperSubmitFromJson(value: unknown): ScorekeeperSubmit | null {
  if (!value || typeof value !== "object") return null;
  const v = value as Record<string, unknown>;
  const scoring = v.scoring === null || v.scoring === undefined ? null : tripScoringFromJson(v.scoring);
  const holes = (list: unknown): list is number[] => Array.isArray(list) && list.every((h) => Number.isInteger(h) && h >= 1 && h <= 18);
  if (v.status === "submitted" || v.status === "already-submitted") return { status: v.status, scoring };
  if (v.status !== "rejected") return null;
  if (v.reason === "incomplete" && Array.isArray(v.missing) && v.missing.every((m) => m && typeof (m as { profileId?: unknown }).profileId === "string" && holes((m as { holes?: unknown }).holes)))
    return { status: "rejected", reason: "incomplete", missing: v.missing as { profileId: string; holes: number[] }[], scoring };
  if ((v.reason === "stats" || v.reason === "inconsistent") && holes(v.holes)) return { status: "rejected", reason: v.reason, holes: v.holes, scoring };
  return null;
}

/** A refusal in plain words. `nameOf` turns a profile id into the player's first name. */
export function scorekeeperRefusal(result: Extract<ScorekeeperSubmit, { status: "rejected" }>, nameOf: (profileId: string) => string): string {
  const list = (holes: number[]) => (holes.length === 1 ? `hole ${holes[0]}` : `holes ${holes.slice(0, -1).join(", ")} and ${holes[holes.length - 1]}`);
  if (result.reason === "incomplete") return `Every player needs a score on every hole. Missing: ${result.missing.map((m) => `${nameOf(m.profileId)} (${list(m.holes)})`).join("; ")}.`;
  if (result.reason === "stats") return `Finish your own stats on ${list(result.holes)} before submitting.`;
  return `Score & Putts are not possible on your ${list(result.holes)}. Putts must be lower than the score.`;
}
