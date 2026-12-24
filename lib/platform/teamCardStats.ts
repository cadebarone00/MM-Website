import { normalizeCompetitor, type GolfMatchPreview } from "./golfTripPreviewFixture";
import type { TripRoundScoring } from "./tripScoring";

/**
 * Each team's fairways and greens hit for the Team Points card (owner 2026-12-17: real numbers, not placeholders).
 * Counts every hole a team member scored for themselves across the given rounds, the same way Trip Stats does:
 * fairways on par 4s and 5s only, a hit = "center". "—" until the team has a tracked hole.
 */
export function teamCardStats(rounds: TripRoundScoring[], rosters: [string[], string[]]): [{ fairwayPct: string; greenPct: string }, { fairwayPct: string; greenPct: string }] {
  const pct = (hit: number, of: number) => of ? `${Math.round((hit / of) * 100)}%` : "—";
  const side = (roster: string[]) => {
    const team = new Set(roster);
    let fairways = 0, fairwaysHit = 0, greens = 0, greensHit = 0;
    for (const round of rounds) for (const entry of round.entries) {
      if (!team.has(entry.scoredProfileId) || entry.enteredByProfileId !== entry.scoredProfileId) continue;
      const par = round.pars?.pars?.[entry.hole - 1];
      if (entry.fairway && par !== 3) { fairways++; if (entry.fairway === "center") fairwaysHit++; }
      if (entry.green) { greens++; if (entry.green === "center") greensHit++; }
    }
    return { fairwayPct: pct(fairwaysHit, fairways), greenPct: pct(greensHit, greens) };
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
  const tally = new Map<string, { fairways: number; fairwaysHit: number; greens: number; greensHit: number; games: number }>();
  const row = (name: string) => { if (!tally.has(name)) tally.set(name, { fairways: 0, fairwaysHit: 0, greens: 0, greensHit: 0, games: 0 }); return tally.get(name)!; };
  for (const board of boards) for (const entry of board) for (const hole of entry.holeDetails ?? []) {
    const t = row(entry.golfer.name);
    if (hole.fairway && hole.par !== 3) { t.fairways++; if (hole.fairway === "center") t.fairwaysHit++; }
    if (hole.green) { t.greens++; if (hole.green === "center") t.greensHit++; }
  }
  for (const pairing of match.matches) {
    if (!pairing.result) continue;
    for (const side of [pairing.left, pairing.right]) if (side) for (const golfer of normalizeCompetitor(side).golfers) row(golfer.name).games++;
  }
  return new Map([...tally].map(([name, t]) => [name, { fwy: t.fairways ? (t.fairwaysHit / t.fairways) * 100 : null, gir: t.greens ? (t.greensHit / t.greens) * 100 : null, games: t.games }]));
}

/** Points per game: a team's points ÷ the matches already finished ("—" before any finish). */
export function pointsPerGame(points: number, finished: number): string {
  return finished ? (points / finished).toFixed(2) : "—";
}
