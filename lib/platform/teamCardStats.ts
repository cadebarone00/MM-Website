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

/** Points per game: a team's points ÷ the matches already finished ("—" before any finish). */
export function pointsPerGame(points: number, finished: number): string {
  return finished ? (points / finished).toFixed(2) : "—";
}
