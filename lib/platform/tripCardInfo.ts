import type { TripCardOdds } from "./tripCard";

/**
 * My Trips card → what's really happening on one trip, from MY side (project_specs.md "My Trips cards show what's
 * really happening on each trip"). The card picks its layout from this. Chances are only filled in when the trip has
 * Predict on; everything else (team names as typed, points, records, places, next match) shows either way.
 * A missing piece = not set yet (no teams picked, no matches, no scores): the card says so instead of making names up.
 */
export type CardCompetition = "none" | "individual" | "team" | "both";
export type CardTeamFormat = "2 Teams" | "Pairs" | "3-Ball" | "4-Ball";

export interface TripCardInfo {
  competition: CardCompetition;
  /** Team / Both only. */
  teamFormat: CardTeamFormat | null;
  predict: boolean;
  /** The trip's Team Colors (Settings → Competition) in card order (mine first), for the win bar; null = the default colors. */
  teamColors: [string | null, string | null] | null;
  /** The format shown after the destination ("Fourball", "Stroke Play"…). */
  format: string | null;
  /** Individual / Both: my place (null = no scores yet) out of `of`, the leader, my chance to win the trip. */
  individual: { place: number | null; of: number; leader: { name: string; score: string } | null; chance: number | null } | null;
  /** 2 Teams, mine first (team 1 first when I'm not on a team): names as typed, points banked, finished-match record. */
  twoTeams: { names: [string, string]; points: [number, number]; record: { won: number; lost: number; halved: number }; chance: number | null } | null;
  /** Pairs / 3-Ball / 4-Ball: my team (teammates' last names), its place out of `of`, its points. */
  group: { names: string; place: number | null; of: number; points: number | null; chance: number | null } | null;
  /** My next match (or round): the caps label ("NEXT MATCH · R2 · Dunes Club · Fourball"), both sides, my chance. */
  next: { label: string; mine: string[]; theirs: string[]; chance: number | null } | null;
}

/**
 * Bridge until the server sends TripCardInfo for every trip (Step 2): today's saved odds only exist for Predict-on
 * 2-team trips. Anything else (no odds yet, Predict off) = undefined, so the card shows just its top two lines.
 */
export function infoFromOdds(odds: TripCardOdds | undefined): TripCardInfo | undefined {
  if (!odds || "off" in odds) return undefined;
  const next = odds.next;
  return {
    competition: "team", teamFormat: "2 Teams", predict: true, teamColors: null, format: odds.format, individual: null, group: null,
    twoTeams: { names: odds.teamNames, points: odds.points, record: odds.record, chance: odds.team[0] },
    next: next ? { label: ["NEXT MATCH", `R${next.round}`, next.course, next.format].filter(Boolean).join(" · ").toUpperCase(), mine: next.mine, theirs: next.theirs, chance: next.chances[0] } : null,
  };
}
