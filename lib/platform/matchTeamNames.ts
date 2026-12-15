import { normalizeCompetitor, type GolfMatchPreview } from "./golfTripPreviewFixture.ts";

/**
 * The two team names for a round's match screens (the Golf tab's match list and the match slide-up, also opened from
 * Home's My Day): the matches' own side names when every match of the round is the same two sides, else the
 * competition's two team names. Pairs matches are named after their players, so they fall to the team names.
 */
export function roundTeamNames(match: GolfMatchPreview, round: number): [string, string] {
  const sides = match.matches.filter((p) => (p.round ?? match.round) === round)
    .map((p) => [normalizeCompetitor(p.left).name, p.right ? normalizeCompetitor(p.right).name : undefined] as const);
  const same = sides.length > 0 && !!sides[0][0] && !!sides[0][1] && sides.every(([left, right]) => left === sides[0][0] && right === sides[0][1]);
  return same ? [sides[0][0]!, sides[0][1]!] : [match.sides[0]?.name ?? "Team A", match.sides[1]?.name ?? "Team B"];
}
