import { pastTripResults, type ImportedTrip } from "./pastTripModel.ts";
import type { TripResults } from "./tripResults/index.ts";

/**
 * Trip Archive → how a finished trip ended (owner 2026-12-20): any team competition shows the two teams and the final
 * score; an individual-only trip shows its champion. Worked out by the server (tripFinalServer.ts), drawn by the app.
 */
export type TripFinal =
  /** `score` null = only the winner was remembered. `byStrokes`: the score is strokes to par (lower wins).
   *  `tieBroken` (owner 2027-01-02): the scores finished level and the tie breaker gave it to `winner`: "retained" = the
   *  team that retains kept it, "picked" = the organizer picked the winner at End Trip Comp. */
  | { kind: "team"; names: [string, string]; score: [number, number] | null; winner: 0 | 1 | "tied"; byStrokes?: true; colors: [string | null, string | null] | null; tieBroken?: "retained" | "picked" }
  | { kind: "individual"; champion: string; tieBroken?: "picked" };

const text = (value: unknown) => (typeof value === "string" && value.trim() ? value.trim() : null);
/** The champion, or everyone tied for first. */
const champions = (names: (string | null | undefined)[]): TripFinal | null => {
  const found = names.filter((n): n is string => !!n);
  return found.length ? { kind: "individual", champion: found.join(" & ") } : null;
};
const better = (a: number, b: number, low: boolean): 0 | 1 | "tied" => a === b ? "tied" : (a < b) === low ? 0 : 1;

/** An imported trip's ending; null = no result saved. */
export function importedTripFinal(trip: ImportedTrip): TripFinal | null {
  const r = pastTripResults(trip);
  if (trip.kind !== "individual" && r.teamWinner !== null) {
    return { kind: "team", names: trip.teamNames ?? ["Team A", "Team B"], score: r.teamTotals, winner: r.teamWinner,
      ...(r.byStrokes ? { byStrokes: true as const } : {}), colors: trip.teamColors ?? null };
  }
  const first = r.champion ? [r.champion] : r.players.filter((p) => p.place === 1).map((p) => p.player);
  return champions(first.map((id) => trip.players.find((p) => p.id === id)?.name));
}

/**
 * The tie breaker (owner 2027-01-02). Golf context: when the two teams finish on the same score:
 * - Retain: the team the organizer picked to retain (saved by its place, so a renamed team keeps it) gets the cup. It is
 *   still a tie on the scores (Predict's "Tie" pays), the cup just stays with them.
 * - Manual (also the older Playoff / Scorecard / Finish tied choices): at End Trip Comp the organizer picks the winner
 *   (they settle it any way they like), or says "It's a tie, nobody won".
 * The individual: Manual only. The organizer picks one of the players tied for first, or "tie" = co-champions.
 */
export function teamTieResult(values: Record<string, unknown>): { winner: 0 | 1; how: "retained" | "picked" } | "tie" | "ask" {
  if (values.teamTieBreaker === "retain" && (values.teamRetains === 0 || values.teamRetains === 1)) return { winner: values.teamRetains, how: "retained" };
  if (values.teamTieWinner === 0 || values.teamTieWinner === 1) return { winner: values.teamTieWinner, how: "picked" };
  return values.teamTieWinner === "tie" ? "tie" : "ask";
}

/** What End Trip Comp must still ask the organizer: a team tie with nobody picked, and / or players tied for first. */
export function tieQuestions(values: Record<string, unknown>, results: TripResults, nameOf: (id: string) => string | undefined): {
  team: [string, string] | null; players: { id: string; name: string }[] } {
  const raw = builtTripFinal({ ...values, teamTieBreaker: "manual", teamTieWinner: null, indiTieWinner: null }, results, nameOf, false);
  const team = raw?.kind === "team" && raw.winner === "tied" && teamTieResult(values) === "ask" ? raw.names : null;
  const first = results.individual.filter((row) => row.position === "T1");
  const picked = values.indiTieWinner;
  const players = first.length > 1 && picked !== "tie" && !first.some((row) => row.id === picked) ? first.map((row) => ({ id: row.id, name: nameOf(row.id) ?? "A golfer" })) : [];
  return { team, players };
}

/** A trip built in the app: its ending from the results engine (the Golf tab's numbers); null = nothing scored.
 *  `breakTies` false = the scores as they are (what End Trip Comp asks about). */
export function builtTripFinal(values: Record<string, unknown>, results: TripResults, nameOf: (id: string) => string | undefined, breakTies = true): TripFinal | null {
  const types = values.localCompetitionType as { individual?: unknown; team?: unknown } | undefined;
  const team = results.team;
  // No competition type saved (older trips): two picked teams count as a team competition, like the Golf tab.
  if (team && (!types || text(types.team))) {
    const byStrokes = team.by !== "points";
    const pair = byStrokes ? team.strokes : team.won;
    if (pair && pair[0] !== null && pair[1] !== null && (byStrokes || pair[0] + pair[1] > 0)) {
      const score: [number, number] = [pair[0], pair[1]];
      const names = Array.isArray(values.teamNames) ? values.teamNames : [];
      const colors = Array.isArray(values.teamColors) ? values.teamColors : null;
      const level = better(score[0], score[1], byStrokes);
      const broken = level === "tied" && breakTies ? teamTieResult(values) : null;
      return { kind: "team", names: [text(names[0]) ?? "Team A", text(names[1]) ?? "Team B"], score, winner: broken && typeof broken === "object" ? broken.winner : level,
        ...(byStrokes ? { byStrokes: true as const } : {}), colors: colors && [text(colors[0]), text(colors[1])],
        ...(broken && typeof broken === "object" ? { tieBroken: broken.how } : {}) };
    }
  }
  const first = results.individual.filter((row) => row.position === "1" || row.position === "T1");
  const picked = breakTies && first.length > 1 ? first.find((row) => row.id === values.indiTieWinner) : undefined;
  if (picked) { const name = nameOf(picked.id); if (name) return { kind: "individual", champion: name, tieBroken: "picked" }; }
  return champions(first.map((row) => nameOf(row.id)));
}

/** "12½" for points, "+5" / "E" / "-3" for strokes to par. */
export function finalScoreText(n: number, byStrokes = false): string {
  if (byStrokes) return n === 0 ? "E" : n > 0 ? `+${n}` : String(n);
  return n % 1 === 0.5 ? `${Math.floor(n) || ""}½` : String(Math.round(n * 100) / 100);
}

const teamKey = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim().replace(/^(the|team) /, "");

/**
 * The teams' record across a series (owner 2026-12-20: "like 2-1"), the team ahead first; ties are a third number. Teams
 * match by name, not side. Newest trip first in: its two teams are the ones shown, and only years those two played count.
 */
export function seriesTeamRecord(finals: (TripFinal | undefined)[]): { names: [string, string]; record: string } | null {
  const trips = finals.filter((f): f is Extract<TripFinal, { kind: "team" }> => f?.kind === "team");
  if (!trips.length) return null;
  const names = trips[0].names, [a, b] = names.map(teamKey);
  if (a === b) return null;
  let left = 0, right = 0, tied = 0;
  for (const trip of trips) {
    const keys = trip.names.map(teamKey);
    if (!keys.includes(a) || !keys.includes(b)) continue;
    // A retained cup is still a tie on the scores (owner 2027-01-02); a tie the organizer settled is a win.
    if (trip.winner === "tied" || trip.tieBroken === "retained") tied++;
    else if (keys[trip.winner] === a) left++;
    else right++;
  }
  const ahead = left >= right;
  return { names: ahead ? names : [names[1], names[0]], record: `${Math.max(left, right)}-${Math.min(left, right)}${tied ? `-${tied}` : ""}` };
}
