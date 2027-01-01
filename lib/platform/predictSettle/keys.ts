/**
 * A Predict pool's key says what it is about (lib/platform/predictPools.ts builds them): "roundScore:0:Cam:72.5" is Cam's
 * score in round index 0, over or under 72.5; "lowRoundToday:r1" is who shoots the low round in round index 1.
 * This reads the keys the settler covers so far. Anything else is null (not covered yet), including the "@net" / "@gross"
 * versions of a bet.
 */
export type PoolKey =
  | { kind: "playerLine"; bet: "roundScore" | "frontNine" | "backNine"; round: number; id: string; line: number }
  | { kind: "roundField"; bet: "lowRoundToday" | "highRoundToday"; round: number }
  | null;

const LINE_BETS = ["roundScore", "frontNine", "backNine"] as const;
const FIELD_BETS = ["lowRoundToday", "highRoundToday"] as const;
const whole = (text: string): number | null => (/^\d+$/.test(text) ? Number(text) : null);
const number = (text: string): number | null => (/^-?\d+(\.\d+)?$/.test(text) ? Number(text) : null);

export function parsePoolKey(key: string): PoolKey {
  const parts = key.split(":"), bet = parts[0];
  if ((LINE_BETS as readonly string[]).includes(bet)) {
    // bet : round : player id (may itself hold a ":") : line
    if (parts.length < 4) return null;
    const round = whole(parts[1]), line = number(parts[parts.length - 1]), id = parts.slice(2, -1).join(":");
    return round === null || line === null || !id ? null : { kind: "playerLine", bet: bet as (typeof LINE_BETS)[number], round, id, line };
  }
  if ((FIELD_BETS as readonly string[]).includes(bet)) {
    // bet : r<round>   (":d2" / ":s3" Day and Session versions are not covered yet)
    const round = parts.length === 2 && parts[1].startsWith("r") ? whole(parts[1].slice(1)) : null;
    return round === null ? null : { kind: "roundField", bet: bet as (typeof FIELD_BETS)[number], round };
  }
  return null;
}
