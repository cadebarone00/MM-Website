import type { ProfileHistoryRound } from "./profileTypes.ts";

/** After-round recap (project_specs.md "After-round recap"): rounds older than this never pop up. */
export const RECAP_MAX_DAYS = 3;

const dayKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

/** Played within the last few local calendar days (today counts). */
export function recentEnough(datePlayed: string, now: Date): boolean {
  const oldest = new Date(now);
  oldest.setDate(oldest.getDate() - (RECAP_MAX_DAYS - 1));
  const day = datePlayed.slice(0, 10);
  return day >= dayKey(oldest) && day <= dayKey(now);
}

/**
 * The round the Play tab's recap catches up on: a Play or League round someone else submitted for this player
 * (the submitter already saw theirs), recent, not seen on this phone. Newest first as the profile lists them.
 */
export function catchUpRound(rounds: ProfileHistoryRound[], now: Date, seen: string[]): ProfileHistoryRound | undefined {
  return rounds.find((round) => (round.source === "personal" || round.source === "league") && recentEnough(round.datePlayed, now) && !seen.includes(round.id));
}

/** Seen round ids, newest last, capped so the list never grows without end. */
export function withSeen(seen: string[], id: string, cap = 60): string[] {
  return [...seen.filter((s) => s !== id), id].slice(-cap);
}

export function parseSeen(raw: string | null): string[] {
  try {
    const value: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(value) ? value.filter((v): v is string => typeof v === "string") : [];
  } catch { return []; }
}

/** The ids the four kinds of round are saved under on the profile (supabase/player_rounds.sql, rounds_everywhere.sql). */
export const recapIds = {
  personal: (profileId: string, sharedRoundId: string) => `personal:${profileId}:${sharedRoundId}`,
  trip: (tripId: string, tripRoundId: string) => `trip:${tripId}:${tripRoundId}`,
  league: (leagueId: string) => `league:${leagueId}`,
  tourney: (tourneyId: string, round: number) => `tourney:${tourneyId}:${round}`,
};

/** A saved Play round's shared round id (personal:<profile>:<round>), or a league round's league id. */
export function sourceOf(id: string): { kind: "personal"; roundId: string } | { kind: "league"; leagueId: string } | null {
  const parts = id.split(":");
  if (parts[0] === "personal" && parts.length >= 3) return { kind: "personal", roundId: parts.slice(2).join(":") };
  if (parts[0] === "league" && parts.length === 2) return { kind: "league", leagueId: parts[1] };
  return null;
}
