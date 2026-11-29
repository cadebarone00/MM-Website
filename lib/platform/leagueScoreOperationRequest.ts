export type LeagueScoreOperation = { player: string; hole: number; strokes: number | null; baseVersion: number; operationId: string };
const uuid = (value: unknown): value is string => typeof value === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
export const isLeagueScoreUuid = uuid;
export function leagueScoreOperationFrom(value: unknown): LeagueScoreOperation | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const v = value as Record<string, unknown>;
  if (!uuid(v.player) || !uuid(v.operationId) || !Number.isInteger(v.hole) || (v.hole as number) < 1 || (v.hole as number) > 18 || !Number.isSafeInteger(v.baseVersion) || (v.baseVersion as number) < 0) return null;
  if (!(v.strokes === null || (Number.isInteger(v.strokes) && (v.strokes as number) >= 1 && (v.strokes as number) <= 20))) return null;
  return { player: v.player, operationId: v.operationId, hole: v.hole as number, strokes: v.strokes as number | null, baseVersion: v.baseVersion as number };
}
