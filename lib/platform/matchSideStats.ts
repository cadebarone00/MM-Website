import type { GolfLeaderboardEntry } from "./golfTripPreviewFixture.ts";
import { statsFor } from "./stats/count.ts";
import { cardFromHoles } from "./stats/readers.ts";

/**
 * The match box's bottom row (project_specs.md "Match box bottom row = FWY / GIR / PPG", owner 2026-12-16): one side's
 * fairways hit %, greens in regulation % and putts per hole. A side with 2+ players = each player's number on its own,
 * then averaged; players with nothing recorded are left out. "" = nothing recorded yet.
 * A VIEW only (Stats truth, owner 2026-12-30): every player's numbers come from `statsFor`; a live round's card is
 * counted while it is still in progress. This file picks three numbers and words them.
 */
export type MatchSideStats = { fwy: string; gir: string; ppg: string };

type PlayerNumbers = { fwy: number | null; gir: number | null; ppg: number | null };

/** One player's round from their leaderboard row. The row's own putts column, when it has one, is the same card's putts. */
export function playerRoundNumbers(entry: Pick<GolfLeaderboardEntry, "putts" | "holeDetails">): PlayerNumbers {
  const holes = (entry.holeDetails ?? []).map((h) => ({ ...h, putts: entry.putts ? entry.putts[h.number - 1] ?? null : h.putts }));
  const stats = statsFor([cardFromHoles("row", "player", holes, false)], { includeInProgress: true });
  return {
    fwy: stats.fairways ? (stats.fairways.hit / stats.fairways.holes) * 100 : null,
    gir: stats.greens ? (stats.greens.hit / stats.greens.holes) * 100 : null,
    ppg: stats.putts?.perHole ?? null,
  };
}

const average = (values: (number | null)[]) => {
  const known = values.filter((v): v is number => v !== null);
  return known.length ? known.reduce((sum, v) => sum + v, 0) / known.length : null;
};

/** One side of a match: its players' names, looked up on that round's leaderboard. */
export function matchSideStats(names: string[], leaderboard: GolfLeaderboardEntry[]): MatchSideStats {
  const players = names.flatMap((name) => {
    const entry = leaderboard.find((row) => row.golfer.name === name);
    return entry ? [playerRoundNumbers(entry)] : [];
  });
  const fwy = average(players.map((p) => p.fwy)), gir = average(players.map((p) => p.gir)), ppg = average(players.map((p) => p.ppg));
  return {
    fwy: fwy === null ? "" : `${Math.round(fwy)}%`,
    gir: gir === null ? "" : `${Math.round(gir)}%`,
    ppg: ppg === null ? "" : ppg.toFixed(2),
  };
}
