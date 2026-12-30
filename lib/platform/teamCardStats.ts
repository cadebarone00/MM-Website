import { normalizeCompetitor, type GolfMatchPreview } from "./golfTripPreviewFixture";
import type { TripRoundScoring } from "./tripScoring";
import { statsFor, wholePercent } from "./stats/count";
import { cardFromHoles, cardsFromTripRound } from "./stats/readers";
import type { StatCard } from "./stats/types";

/**
 * Each team's fairways and greens hit for the Team Points card (owner 2026-12-17: real numbers, not placeholders).
 * Counts every hole a team member scored for themselves across the given rounds, the same way Trip Stats does:
 * fairways on par 4s and 5s only, a hit = "center". "—" until the team has a tracked hole.
 */
export function teamCardStats(rounds: TripRoundScoring[], rosters: [string[], string[]]): [{ fairwayPct: string; greenPct: string }, { fairwayPct: string; greenPct: string }] {
  // A VIEW only (Stats truth, owner 2026-12-30): the Team Points card is a live screen, so cards in progress count.
  const cards = rounds.flatMap((round) => cardsFromTripRound("trip", round, { date: null, ownBall: true }));
  const pct = (part: { hit: number; holes: number } | null) => part ? `${wholePercent(part.hit, part.holes)}%` : "—";
  const side = (roster: string[]) => {
    const stats = statsFor(cards.filter((card) => roster.includes(card.who)), { includeInProgress: true });
    return { fairwayPct: pct(stats.fairways), greenPct: pct(stats.greens) };
  };
  return [side(rosters[0]), side(rosters[1])];
}

/**
 * The team board's pop-up selector (owner 2026-12-24): each player's whole-trip fairways hit %, greens in regulation %
 * and finished matches, by name. Every round's own card is counted once (the round being played + the earlier rounds'
 * snapshots); hit = "center", fairways skip par 3s. null = nothing recorded yet. Pure.
 */
export function playerBoardStats(match: GolfMatchPreview): Map<string, { fwy: number | null; gir: number | null; games: number }> {
  const boards = (match.roundStandings ?? []).filter((r) => r.standingsRound === undefined || r.standingsRound === r.round).map((r) => r.leaderboard);
  if (!match.roundStandings?.some((r) => r.round === match.round)) boards.push(match.leaderboard);
  // Each player's cards (one per round) go to the Stats truth; this view only keeps the two shares and counts games.
  const cardsOf = new Map<string, StatCard[]>(), games = new Map<string, number>();
  boards.forEach((board, b) => board.forEach((entry) => {
    const name = entry.golfer.name;
    cardsOf.set(name, [...(cardsOf.get(name) ?? []), ...(entry.holeDetails?.length ? [cardFromHoles(`${b}:${name}`, name, entry.holeDetails, false)] : [])]);
  }));
  for (const pairing of match.matches) {
    if (!pairing.result) continue;
    for (const side of [pairing.left, pairing.right]) if (side) for (const golfer of normalizeCompetitor(side).golfers) games.set(golfer.name, (games.get(golfer.name) ?? 0) + 1);
  }
  return new Map([...new Set([...cardsOf.keys(), ...games.keys()])].map((name) => {
    const stats = statsFor(cardsOf.get(name) ?? [], { includeInProgress: true });
    return [name, { fwy: stats.fairways ? (stats.fairways.hit / stats.fairways.holes) * 100 : null, gir: stats.greens ? (stats.greens.hit / stats.greens.holes) * 100 : null, games: games.get(name) ?? 0 }];
  }));
}

/** Points per game: a team's points ÷ the matches already finished ("—" before any finish). */
export function pointsPerGame(points: number, finished: number): string {
  return finished ? (points / finished).toFixed(2) : "—";
}
