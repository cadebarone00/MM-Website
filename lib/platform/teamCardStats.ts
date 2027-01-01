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

export type PlayerBoardStats = { fwy: number | null; gir: number | null; /** Putts per green. */ ppg: number | null; putts: number; putted: number };

/**
 * The team board's pop-up selector (owner 2026-12-24): each player's whole-trip fairways hit %, greens in regulation %
 * and putts per green (PPG, owner 2026-12-31: putts ÷ holes with putts, everywhere), by name. Every round's own card is
 * counted once (the round being played + the earlier rounds' snapshots); hit = "center", fairways skip par 3s. null =
 * nothing recorded yet. Pure.
 */
export function playerBoardStats(match: GolfMatchPreview): Map<string, PlayerBoardStats> {
  const boards = (match.roundStandings ?? []).filter((r) => r.standingsRound === undefined || r.standingsRound === r.round).map((r) => r.leaderboard);
  if (!match.roundStandings?.some((r) => r.round === match.round)) boards.push(match.leaderboard);
  // Each player's cards (one per round) go to the Stats truth for the two shares; putts per green counts every hole with putts.
  const cardsOf = new Map<string, StatCard[]>(), putting = new Map<string, { putts: number; putted: number }>();
  boards.forEach((board, b) => board.forEach((entry) => {
    const name = entry.golfer.name, tally = putting.get(name) ?? { putts: 0, putted: 0 };
    cardsOf.set(name, [...(cardsOf.get(name) ?? []), ...(entry.holeDetails?.length ? [cardFromHoles(`${b}:${name}`, name, entry.holeDetails, false)] : [])]);
    for (const putts of entry.putts ?? entry.holeDetails?.map((hole) => hole.putts) ?? []) if (typeof putts === "number") { tally.putts += putts; tally.putted++; }
    putting.set(name, tally);
  }));
  return new Map([...cardsOf].map(([name, cards]) => {
    const stats = statsFor(cards, { includeInProgress: true }), { putts, putted } = putting.get(name)!;
    return [name, { fwy: stats.fairways ? (stats.fairways.hit / stats.fairways.holes) * 100 : null, gir: stats.greens ? (stats.greens.hit / stats.greens.holes) * 100 : null, ppg: putted ? putts / putted : null, putts, putted }];
  }));
}

/** A team's putts per green over the whole trip ("—" until a putt is recorded). No roster = the players on its side of the matches. */
export function teamPuttsPerGreen(match: GolfMatchPreview, side: 0 | 1, roster?: string[] | null): string {
  const names = roster?.length ? roster : match.matches.flatMap((pairing) => { const s = side ? pairing.right : pairing.left; return s ? normalizeCompetitor(s).golfers.map((g) => g.name) : []; });
  const stats = playerBoardStats(match);
  const rows = [...new Set(names)].flatMap((name) => stats.get(name) ?? []);
  const putted = rows.reduce((sum, r) => sum + r.putted, 0);
  return putted ? (rows.reduce((sum, r) => sum + r.putts, 0) / putted).toFixed(2) : "—";
}
