import type { PlayerRound } from "./playerRounds";
import { oneDecimal, realEighteen as cardIsRealEighteen, statsFor, wholePercent } from "./stats/count";
import { cardFromSavedRound } from "./stats/readers";

/**
 * Trip stats rows for the Stats tab and the player sheet: per-player totals across the trip's rounds, plus a trip-wide row.
 * A VIEW only (Stats truth, owner 2026-12-30): every number comes from `statsFor` (lib/platform/stats/count.ts); this file
 * picks which numbers the rows show and rounds them. It counts nothing itself.
 */
export interface TripStatsRow { profileId: string; rounds: number; /** null = no full 18-hole round yet. */ scoringAvg: number | null; puttsAvg: number | null; fairwayPct: number | null; greenPct: number | null }
export type TripStatsTotals = Omit<TripStatsRow, "profileId">;

/** A real 18-hole round (owner 2026-12-14: no 9-hole rounds, no par-3 courses; a total-only 18 counts). The truth's rule. */
export function realEighteen(round: Pick<PlayerRound, "holesPlayed" | "holes">): boolean {
  return cardIsRealEighteen(cardFromSavedRound({ id: "", source: "trip", datePlayed: "", total: 1, ...round }, ""));
}

function summarize(rounds: PlayerRound[]): TripStatsTotals {
  const stats = statsFor(rounds.map((round) => cardFromSavedRound(round, round.profileId)));
  return {
    rounds: stats.cards,
    scoringAvg: oneDecimal(stats.scoringAvg),
    puttsAvg: oneDecimal(stats.putts?.perRound ?? null),
    fairwayPct: stats.fairways ? wholePercent(stats.fairways.hit, stats.fairways.holes) : null,
    greenPct: stats.greens ? wholePercent(stats.greens.hit, stats.greens.holes) : null,
  };
}

/**
 * One round's line under a player on the Stats table, and the "to par" beside any saved round: strokes to par, the
 * round's putts (null unless every hole has putts), fairways and greens as whole percents. The screens show these; they
 * never work them out (Stats truth, owner 2026-12-30).
 */
export interface RoundLine { toPar: number | null; putts: number | null; fairwayPct: number | null; greenPct: number | null }
export function roundLine(round: Pick<PlayerRound, "holes" | "holesPlayed">): RoundLine {
  const card = cardFromSavedRound({ id: "", source: "trip", datePlayed: "", total: 1, ...round }, "");
  const stats = statsFor([card]);
  const everyPutt = stats.putts && stats.putts.holes === stats.holes;
  return {
    toPar: stats.holes ? stats.toPar : null,
    putts: everyPutt ? stats.putts!.total : null,
    fairwayPct: stats.fairways ? wholePercent(stats.fairways.hit, stats.fairways.holes) : null,
    greenPct: stats.greens ? wholePercent(stats.greens.hit, stats.greens.holes) : null,
  };
}

/**
 * A player's numbers for a set of their saved rounds (the trip player sheet): rounds, scoring average, low round, putts
 * per round, fairways and greens. All from the Stats truth.
 */
export function roundsSummary(rounds: Pick<PlayerRound, "holes" | "holesPlayed" | "total" | "source">[]): TripStatsTotals & { low: number | null } {
  const stats = statsFor(rounds.map((round, i) => cardFromSavedRound({ id: String(i), datePlayed: "", ...round }, "")));
  return { rounds: stats.cards, scoringAvg: oneDecimal(stats.scoringAvg), low: stats.low18, puttsAvg: oneDecimal(stats.putts?.perRound ?? null),
    fairwayPct: stats.fairways ? wholePercent(stats.fairways.hit, stats.fairways.holes) : null, greenPct: stats.greens ? wholePercent(stats.greens.hit, stats.greens.holes) : null };
}

/** Rounds removed from a player's profile still count here: the trip keeps them (decision 15). */
export function tripStats(rounds: PlayerRound[], tripId: string): { players: TripStatsRow[]; trip: TripStatsTotals | null } {
  const tripRounds = rounds.filter((round) => round.source === "trip" && round.tripId === tripId);
  if (!tripRounds.length) return { players: [], trip: null };
  const byPlayer = new Map<string, PlayerRound[]>();
  for (const round of tripRounds) byPlayer.set(round.profileId, [...(byPlayer.get(round.profileId) ?? []), round]);
  const players = [...byPlayer].map(([profileId, list]) => ({ profileId, ...summarize(list) })).sort((a, b) => (a.scoringAvg ?? Infinity) - (b.scoringAvg ?? Infinity));
  return { players, trip: summarize(tripRounds) };
}
