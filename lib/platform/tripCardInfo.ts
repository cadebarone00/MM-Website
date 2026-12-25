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
  twoTeams: { names: [string, string]; points: [number, number]; record: { won: number; lost: number; halved: number }; chance: number | null; rightChance?: number | null;
    /** PROJECTED (owner 2026-12-21): each team's points when it's over, Predict's average (Predict on only). */ projected?: [number, number] | null } | null;
  /** Pairs / 3-Ball / 4-Ball: my team (teammates' last names), its place out of `of`, its points. */
  group: { names: string; place: number | null; of: number; points: number | null; chance: number | null } | null;
  /** My next match (or round): the label ("Next Match · R2 · Dunes Club · Fourball"), both sides, my chance. */
  next: { label: string; mine: string[]; theirs: string[]; chance: number | null; rightChance?: number | null;
    /** The match's format ("Fourball"), shown over it. */ format?: string | null;
    /** Not sent yet (the saved card on the server has neither): its tee time ("8:10 AM") and, while it's being played, its score ("2 UP"). */ teeTime?: string | null; score?: string | null;
    /** Not sent yet either: who is up while it's played (null = all square). */ leader?: "mine" | "theirs" | null } | null;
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
    twoTeams: { names: odds.teamNames, points: odds.points, record: odds.record, chance: odds.team[0], rightChance: odds.team[2] },
    next: next ? { label: ["Next Match", `R${next.round}`, next.course, next.format].filter(Boolean).join(" · "), format: next.format, mine: next.mine, theirs: next.theirs, chance: next.chances[0], rightChance: next.chances[2] } : null,
  };
}

const TEAM_FORMATS: CardTeamFormat[] = ["2 Teams", "Pairs", "3-Ball", "4-Ball"];
const text = (value: unknown) => (typeof value === "string" && value.trim() ? value.trim() : null);

/**
 * One trip's card, from its saved settings + (when there are any) its saved Predict odds from my side (owner
 * 2026-11-30). For a 2 Teams trip:
 * - no team names yet → nothing in twoTeams: the card says "Teams not picked yet";
 * - both team names typed → the names, 0 – 0 and a grey 50% line;
 * - players on teams + matches set (Predict's saved odds) → the real points, record and % (mine first);
 * - my next match only once I actually have one, else "Matches not set yet".
 * - no saved odds yet but Predict prices Team Winner (`predictTeam`, [team 0, tie, team 1]) → that % instead of grey.
 * Predict off → the same names / points, never a %.
 */
/** `predictProjected` = Predict's rounded average final points [team 0, team 1], for a trip with no saved card yet. */
export function cardInfoFor(settings: Record<string, unknown> | null, odds: TripCardOdds | undefined, predictTeam: [number, number, number] | null = null, predictProjected: [number, number] | null = null): TripCardInfo | undefined {
  if (!settings) return infoFromOdds(odds);
  const types = (settings.localCompetitionType ?? {}) as { individual?: unknown; team?: unknown };
  const individual = !!text(types.individual);
  const team = text(types.team);
  const competition: CardCompetition = individual && team ? "both" : team ? "team" : individual ? "individual" : "none";
  const teamFormat = team ? (TEAM_FORMATS.find((f) => f === team) ?? "2 Teams") : null;
  // Same rule as predictSettingsFrom (tripHome.ts): on unless the organizer switched it off.
  const predict = (settings.predictSettings as { on?: unknown } | undefined)?.on !== false;
  const view = odds && !("off" in odds) ? odds : null;
  const flip = view?.myTeam === 1;
  const colors = Array.isArray(settings.teamColors) ? [text(settings.teamColors[0]), text(settings.teamColors[1])] as [string | null, string | null] : null;
  const typed = Array.isArray(settings.teamNames) ? [text(settings.teamNames[0]), text(settings.teamNames[1])] : [null, null];

  let twoTeams: TripCardInfo["twoTeams"] = null;
  let next: TripCardInfo["next"] = null;
  if (teamFormat === "2 Teams") {
    if (view) {
      twoTeams = { names: view.teamNames, points: view.points, record: view.record, chance: predict ? view.team[0] : null, rightChance: predict ? view.team[2] : null, ...(predict && view.projected ? { projected: view.projected } : {}) };
      next = view.next ? { label: ["Next Match", `R${view.next.round}`, view.next.course, view.next.format].filter(Boolean).join(" · "), format: view.next.format,
        mine: view.next.mine, theirs: view.next.theirs, chance: predict ? view.next.chances[0] : null, rightChance: predict ? view.next.chances[2] : null } : null;
    } else if (typed[0] && typed[1]) {
      twoTeams = { names: [typed[0], typed[1]], points: [0, 0], record: { won: 0, lost: 0, halved: 0 }, chance: predict && predictTeam ? predictTeam[0] : null, rightChance: predict && predictTeam ? predictTeam[2] : null, ...(predict && predictProjected ? { projected: predictProjected } : {}) };
    }
  }
  return {
    competition, teamFormat, predict, format: view?.format ?? null,
    teamColors: colors && (flip ? [colors[1], colors[0]] : colors),
    individual: null, group: null, twoTeams, next,
  };
}
