import type { ScoreDraft, ScoreDraftResult } from "./durableScoreDrafts.ts";

export type LeagueScoreValue = { player: string; hole: number; strokes: number | null };
type VersionEntry = { player: string; hole: number; version: number; strokes: number | null };
type OperationReply = { ok: true; body: { result?: { status?: unknown; version?: unknown; strokes?: unknown } } } | { ok: false };
const uuid = (x: unknown): x is string => typeof x === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(x);
const stroke = (x: unknown): x is number | null => x === null || (typeof x === "number" && Number.isInteger(x) && x >= 1 && x <= 20);
export function isLeagueScoreValue(value: unknown): value is LeagueScoreValue {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const v = value as Record<string, unknown>;
  return uuid(v.player) && Number.isInteger(v.hole) && (v.hole as number) >= 1 && (v.hole as number) <= 18 && stroke(v.strokes);
}
export const leagueScoreKey = (value: Pick<LeagueScoreValue, "player" | "hole">) => `${value.player}:${value.hole}`;
/** Never treat a malformed or incomplete server snapshot as version zero. */
export function leagueVersionsFrom(value: unknown): Map<string, VersionEntry> | null {
  if (!Array.isArray(value)) return null;
  const versions = new Map<string, VersionEntry>();
  for (const item of value) {
    if (!isLeagueScoreValue(item) || !Number.isSafeInteger((item as VersionEntry).version) || (item as VersionEntry).version < 0) return null;
    const key = leagueScoreKey(item);
    if (versions.has(key)) return null;
    versions.set(key, item as VersionEntry);
  }
  return versions;
}
/** Only complete, matching server acknowledgements may remove or conflict a saved draft. */
export function leagueOperationResult(draft: ScoreDraft<LeagueScoreValue>, reply: OperationReply): ScoreDraftResult<LeagueScoreValue> | null {
  if (!reply.ok || !reply.body.result) return null;
  const result = reply.body.result;
  if (!Number.isSafeInteger(result.version) || (result.version as number) < 0) return null;
  if (result.status === "applied" || result.status === "duplicate") return { id: draft.id, status: result.status, serverVersion: result.version as number };
  if (result.status === "conflict" && stroke(result.strokes)) return { id: draft.id, status: "conflict", serverVersion: result.version as number, serverValue: { ...draft.value, strokes: result.strokes } };
  return null;
}
