import { formatHandicapIndex } from "@/lib/handicap/format";
import { roundStats } from "@/lib/profile/roundStats";
import { ownBallRounds } from "./playerRounds";
import type { ProfileHistoryRound } from "./playerRoundsRows";

/** The stats row under each player in the draft rooms (project_specs.md "Draft Room: real player stats"). null = nothing recorded. */
export type DraftPlayerStats = {
  handicap?: number | null;
  /** Average 18-hole score, and the same with every hole capped at double bogey (Profile → Stats "adjusted"). */
  average?: number | null; adjusted?: number | null;
  /** Putts per green (owner 2026-12-31). */
  ppg?: number | null;
  /** Fairways hit % and greens in regulation %. */
  fairwayPct?: number | null; girPct?: number | null;
  /** Birdies (or better) per 18 holes. */
  birdiesPerRound?: number | null;
};

/** A player's saved rounds as the row's numbers: the same math as Profile → Stats. Pure. */
export function draftStatsFrom(rounds: ProfileHistoryRound[], handicap: number | null): Required<DraftPlayerStats> {
  const stats = roundStats(rounds);
  const putts = ownBallRounds(rounds).flatMap((r) => r.holes).map((h) => h.putts).filter((p): p is number => typeof p === "number");
  return {
    handicap, average: stats?.average18 ?? null, adjusted: stats?.adjustedAverage18 ?? null,
    ppg: putts.length ? Math.round((putts.reduce((sum, p) => sum + p, 0) / putts.length) * 100) / 100 : null,
    fairwayPct: stats?.driving?.fairwayPct ?? null, girPct: stats?.approach?.girPct ?? null,
    birdiesPerRound: stats?.scoring ? Math.round((stats.scoring.birdies + stats.scoring.eagles) * 10) / 10 : null,
  };
}

const fixed = (value: number | null | undefined, digits: number) => value === null || value === undefined ? "—" : value.toFixed(digits);
const percent = (value: number | null | undefined) => value === null || value === undefined ? "—" : `${Math.round(value)}%`;

/** Label and value, in the row's order: Handicap, Average, Adjusted average, Putts Per Green, Fairways, Greens, Birdies Per Round. */
export const draftStatCells = (stats: DraftPlayerStats | null | undefined): [string, string][] => [
  ["HCP", formatHandicapIndex(stats?.handicap)], ["AVG", fixed(stats?.average, 1)], ["ADJ", fixed(stats?.adjusted, 1)], ["PPG", fixed(stats?.ppg, 2)],
  ["FWY%", percent(stats?.fairwayPct)], ["GIR%", percent(stats?.girPct)], ["BPR", fixed(stats?.birdiesPerRound, 1)],
];

/** What GET /api/golf-trips/<trip>/match-selection/stats answers: each accepted player's numbers by account. */
export type DraftStatsReply = { players?: Record<string, DraftPlayerStats> };
