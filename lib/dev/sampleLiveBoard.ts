import { pastTripState, pastYears } from "./pastLiveTrip";
import { watchRoundNumber, spectatorTrip, type WatchView } from "@/lib/platform/watchView";
import { watchedResults } from "@/lib/platform/watchRound";
import { watchTeamBoards } from "@/lib/platform/watchTeamBoards";

/** DEV ONLY: Balata Live's Board as each kind of trip, from a real past trip's scores (nothing is loaded or saved). */
export const BOARD_KINDS = ["both", "indi", "team", "pairs", "pairs-score", "counting", "strokes"] as const;
export type BoardKind = (typeof BOARD_KINDS)[number];
export const BOARD_STAGES = { before: [0, 600], live: [1, 610], later: [2, 840], done: [99, 1140] } as const;
export type BoardStage = keyof typeof BOARD_STAGES;

export function sampleLiveBoard(kind: BoardKind, stage: BoardStage, today: string, year = pastYears[0], name = "Desert Boys Trip"): WatchView {
  const [day, minute] = BOARD_STAGES[stage];
  const { savedTrip, setup, scored } = pastTripState({ year, day, minute }, today);
  const values = { ...setup.values } as Record<string, unknown>;
  const formats = values.compFormats as Record<string, Record<string, unknown>>;
  const places = savedTrip.members.map((_, i) => i);
  if (kind === "indi") Object.assign(values, { localCompetitionType: { individual: "Stroke Play", team: null } });
  if (kind === "team") Object.assign(values, { localCompetitionType: { individual: null, team: "2 Teams" }, teamTieBreaker: "retain" });
  if (kind === "strokes") Object.assign(values, { teamWinBy: "counting", teamWinCount: 4 });
  if (kind === "counting") Object.assign(values, { compFormats: Object.fromEntries(Object.entries(formats).map(([k, f]) => [k, { ...f, format: "Counting Scores", count: 4 }])), teeMatches: {} });
  if (kind.startsWith("pairs")) {
    const pairs = Array.from({ length: Math.floor(places.length / 2) }, (_, i) => [i * 2, i * 2 + 1]);
    const matches = Object.fromEntries(Array.from({ length: Math.floor(pairs.length / 2) }, (_, i) => [String(i), { a: pairs[i * 2], b: pairs[i * 2 + 1] }]));
    Object.assign(values, { localCompetitionType: { individual: "Stroke Play", team: "Pairs" }, submittedTeams: pairs, pairsMode: kind === "pairs" ? "match" : "score",
      compFormats: Object.fromEntries(Object.entries(formats).map(([k, f]) => [k, { ...f, format: "Fourball", nassau: false, pointsPerMatch: 1 }])), teeMatches: Object.fromEntries(Object.keys(formats).map((k) => [k, matches])) });
  }
  const shaped = { ...setup, values }, shown = watchRoundNumber(savedTrip.rounds, scored.map((s) => s.roundNumber));
  // Two of every three players get a drawn stand-in picture; the rest show initials.
  const face = (i: number) => `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40"><rect width="40" height="40" fill="hsl(${i * 47} 35% 42%)"/><circle cx="20" cy="15" r="8" fill="#f0d9c0"/><ellipse cx="20" cy="38" rx="14" ry="13" fill="#fbf8f1"/></svg>`)}`;
  const trip = { ...savedTrip, trip: { ...savedTrip.trip, name }, members: savedTrip.members.map((m, i) => ({ ...m, avatarUrl: i % 3 ? face(i) : null })) };
  return { kind: "trip", trip: { ...(kind === "team" || kind === "both" ? { teamWin: [61, 34] as [number, number] } : {}), ...spectatorTrip(trip, scored.find((s) => s.roundNumber === shown) ?? null, shaped, "watch-WBOARD", watchedResults(trip, shaped, scored, shown, {}), watchTeamBoards(trip, shaped, scored)) } };
}
