import type { GolfLeaderboardEntry } from "./golfTripPreviewFixture.ts";

/**
 * The match box's bottom row (project_specs.md "Match box bottom row = FWY / GIR / PPG", owner 2026-12-16): one side's
 * fairways hit %, greens in regulation % and putts per green. A side with 2+ players = each player's number on its own,
 * then averaged; players with nothing recorded are left out. "" = nothing recorded yet. Pure.
 */
export type MatchSideStats = { fwy: string; gir: string; ppg: string };

type PlayerNumbers = { fwy: number | null; gir: number | null; ppg: number | null };

/** One player's round from their leaderboard row: hit = "center", fairways skip par 3s, PPG = putts ÷ holes with putts. */
export function playerRoundNumbers(entry: Pick<GolfLeaderboardEntry, "putts" | "holeDetails">): PlayerNumbers {
  const holes = entry.holeDetails ?? [];
  const fairways = holes.filter((h) => h.par !== 3 && h.fairway !== null);
  const greens = holes.filter((h) => h.green !== null);
  const putts = (entry.putts ?? holes.map((h) => h.putts)).filter((p): p is number => typeof p === "number");
  return {
    fwy: fairways.length ? (fairways.filter((h) => h.fairway === "center").length / fairways.length) * 100 : null,
    gir: greens.length ? (greens.filter((h) => h.green === "center").length / greens.length) * 100 : null,
    ppg: putts.length ? putts.reduce((sum, p) => sum + p, 0) / putts.length : null,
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
