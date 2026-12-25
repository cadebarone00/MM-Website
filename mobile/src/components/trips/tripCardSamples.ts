import type { GolfTripSummary } from "../../../../lib/platform/golfTripCreate.ts";
import type { CardCompetition, CardTeamFormat, TripCardInfo } from "../../../../lib/platform/tripCardInfo.ts";
import type { TripPhase } from "../../lib/tripCardLayout.ts";

/**
 * Pretend trips for Profile → Building blocks → Trip cards: one card for any mix of the switches (competition, team
 * format, Predict, trip state, info ready or not set yet), so every layout can be checked on the phone.
 */
export type TripCardMix = { competition: CardCompetition; teamFormat: CardTeamFormat; predict: boolean; phase: TripPhase; ready: boolean;
  /** My match on a 2 Teams card (owner 2026-12-24): a pair or singles, and how far along it is. Left out = a pair, not started. */
  matchSides?: "pair" | "singles"; matchState?: MatchState };
/** "vs": nothing but the names yet (what real trips show today). "tee": with its tee time. "live": being played, with its score. */
export type MatchState = "vs" | "tee" | "live" | "liveThem" | "liveTied";
export const MATCH_SIDES: ["pair" | "singles", string][] = [["pair", "Pair"], ["singles", "Singles"]];
export const MATCH_STATES: [MatchState, string][] = [["vs", "Names only"], ["tee", "Tee time"], ["live", "Live, I'm up"], ["liveThem", "Live, they're up"], ["liveTied", "Live, tied"]];

export const COMPETITIONS: [CardCompetition, string][] = [["none", "None"], ["individual", "Individual"], ["team", "Team"], ["both", "Both"]];
export const TEAM_FORMATS: CardTeamFormat[] = ["2 Teams", "Pairs", "3-Ball", "4-Ball"];
export const PHASES: [TripPhase, string][] = [["live", "Live"], ["upcoming", "Upcoming"], ["past", "Past"]];

const GROUP_NAMES: Record<Exclude<CardTeamFormat, "2 Teams">, { mine: string[]; theirs: string[]; of: number }> = {
  Pairs: { mine: ["Cade Barone", "Cam Latto"], theirs: ["Mike Chen", "Jake Parker"], of: 6 },
  "3-Ball": { mine: ["Cade Barone", "Cam Latto", "Pete Peabody"], theirs: [], of: 4 },
  "4-Ball": { mine: ["Cade Barone", "Cam Latto", "Pete Peabody", "Collin Ross"], theirs: [], of: 3 },
};
const lastNames = (names: string[]) => names.map((n) => n.split(/\s+/).pop()).join(" / ");

export function sampleTripCard(mix: TripCardMix): { trip: GolfTripSummary; info: TripCardInfo } {
  const { competition, predict, phase, ready } = mix;
  const team = competition === "team" || competition === "both";
  const teamFormat = team ? mix.teamFormat : null;
  const started = phase !== "upcoming";
  const past = phase === "past";
  const trip: GolfTripSummary = {
    id: "sample", name: "Balata Masters 2027", destination: "Kiawah Island, SC", startDate: "2027-04-22", endDate: "2027-04-25",
    status: "active", expectedTravelerCount: 12, memberCount: past || started ? 12 : 9, role: "member",
  };
  const chance = (p: number) => (predict ? (past ? (p > 0.5 ? 1 : 0) : p) : null);
  const format = competition === "none" ? null : teamFormat === "2 Teams" || teamFormat === "Pairs" ? "Fourball" : competition === "individual" ? "Stroke Play" : teamFormat ? "Best Ball" : null;

  const individual = competition === "individual" || competition === "both"
    ? { place: ready && started ? 3 : null, of: 12, leader: ready && started ? { name: "Collin R.", score: "−4" } : null, chance: ready ? chance(0.18) : null } : null;

  const twoTeams = teamFormat === "2 Teams" && ready
    ? { names: ["Maroon", "White"] as [string, string], points: (started ? (past ? [9, 6] : [5.5, 3.5]) : [0, 0]) as [number, number],
      record: started ? (past ? { won: 8, lost: 5, halved: 2 } : { won: 5, lost: 3, halved: 1 }) : { won: 0, lost: 0, halved: 0 }, chance: chance(0.61) } : null;

  const g = teamFormat && teamFormat !== "2 Teams" ? GROUP_NAMES[teamFormat] : null;
  const group = g && ready ? { names: lastNames(g.mine), place: started ? 2 : null, of: g.of, points: started ? (past ? 14 : 6.5) : null, chance: chance(0.27) } : null;

  const next = team && ready && !past
    ? teamFormat === "2 Teams"
      ? { label: `Next Match · R${started ? 3 : 1} · Dunes Club · Fourball`, format: mix.matchSides === "singles" ? "Singles" : "Fourball",
        mine: mix.matchSides === "singles" ? ["Cade Barone"] : ["Cade Barone", "Cam Latto"], theirs: mix.matchSides === "singles" ? ["Mike Chen"] : ["Mike Chen", "Jake Parker"], chance: chance(0.58),
        ...(mix.matchState && mix.matchState !== "vs" ? { teeTime: "8:10 AM" } : {}),
        ...(mix.matchState === "live" ? { score: "2 UP", leader: "mine" as const } : mix.matchState === "liveThem" ? { score: "1 UP", leader: "theirs" as const } : mix.matchState === "liveTied" ? { score: "AS", leader: null } : {}) }
      : { label: `Next Round · R${started ? 3 : 1} · Ocean Course${g!.theirs.length ? " · Fourball" : ""}`, mine: g!.mine, theirs: g!.theirs, chance: g!.theirs.length ? chance(0.52) : null }
    : null;

  return { trip, info: { competition, teamFormat, predict, teamColors: teamFormat === "2 Teams" ? ["maroon", "white"] : null, format, individual, twoTeams, group, next } };
}
