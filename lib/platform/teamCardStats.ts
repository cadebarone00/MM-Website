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
  const tally = new Map<string, { fairways: number; fairwaysHit: number; greens: number; greensHit: number; putts: number; putted: number }>();
  const row = (name: string) => { if (!tally.has(name)) tally.set(name, { fairways: 0, fairwaysHit: 0, greens: 0, greensHit: 0, putts: 0, putted: 0 }); return tally.get(name)!; };
  for (const board of boards) for (const entry of board) {
    const t = row(entry.golfer.name);
    for (const hole of entry.holeDetails ?? []) {
      if (hole.fairway && hole.par !== 3) { t.fairways++; if (hole.fairway === "center") t.fairwaysHit++; }
      if (hole.green) { t.greens++; if (hole.green === "center") t.greensHit++; }
    }
    for (const putts of entry.putts ?? entry.holeDetails?.map((hole) => hole.putts) ?? []) if (typeof putts === "number") { t.putts += putts; t.putted++; }
  }
  return new Map([...tally].map(([name, t]) => [name, { fwy: t.fairways ? (t.fairwaysHit / t.fairways) * 100 : null, gir: t.greens ? (t.greensHit / t.greens) * 100 : null,
    ppg: t.putted ? t.putts / t.putted : null, putts: t.putts, putted: t.putted }]));
}

/** A team's putts per green over the whole trip ("—" until a putt is recorded). No roster = the players on its side of the matches. */
export function teamPuttsPerGreen(match: GolfMatchPreview, side: 0 | 1, roster?: string[] | null): string {
  const names = roster?.length ? roster : match.matches.flatMap((pairing) => { const s = side ? pairing.right : pairing.left; return s ? normalizeCompetitor(s).golfers.map((g) => g.name) : []; });
  const stats = playerBoardStats(match);
  const rows = [...new Set(names)].flatMap((name) => stats.get(name) ?? []);
  const putted = rows.reduce((sum, r) => sum + r.putted, 0);
  return putted ? (rows.reduce((sum, r) => sum + r.putts, 0) / putted).toFixed(2) : "—";
}
