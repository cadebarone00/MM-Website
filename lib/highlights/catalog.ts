import type { TemplateVariable } from "./template.ts";

/**
 * What each TypeScript detector can do. The sheet may change copy and choose tiers, but only within these limits —
 * a tier or variable a detector can't produce is a validation error, not a silent no-op.
 * A rule ID missing from here has no detector yet: it can be stored and published but never fires.
 * Add an entry only together with (or right before) its detector.
 */

export type TierSupport =
  | { kind: "none" }
  | { kind: "integer"; min: number; max: number }
  /** Match-play rules: blank, or a match format (Single / Singles, Fourball / Team of 2 / Pairs, Team of 3+). */
  | { kind: "format" };

export interface DetectorCapability {
  ruleId: string;
  name: string;
  tiers: TierSupport;
  /** Variables the detector fills in for every event. */
  variables: TemplateVariable[];
}

const MATCH_VARIABLES: TemplateVariable[] = ["Player 1, Team A", "Player 2, Team A", "Player 1, Team B", "Player 2, Team B", "Team A", "Team B", "Opponent", "Player", "Count", "Margin", "Hole", "Round", "Course"];

const TEAM_VARIABLES: TemplateVariable[] = ["Team", "Team A", "Team B", "Opponent", "Player", "Count", "Round"];

export const DETECTOR_CATALOG: readonly DetectorCapability[] = [
  // Owner decision 2026-10-16: birdie streaks fire from 3 in a row, tiers 3–10.
  { ruleId: "HL-001", name: "Birdie streak", tiers: { kind: "integer", min: 3, max: 10 }, variables: ["Player", "Count", "Hole", "Round", "Course"] },
  // H5B (2026-10-20): TypeScript detectors in lib/highlights/detect/scoreMoments.ts (shadow mode only).
  { ruleId: "HL-002", name: "Eagle", tiers: { kind: "none" }, variables: ["Player", "Hole", "Round", "Course"] },
  { ruleId: "HL-003", name: "Albatross", tiers: { kind: "none" }, variables: ["Player", "Hole", "Round", "Course"] },
  { ruleId: "HL-004", name: "Hole-in-one", tiers: { kind: "none" }, variables: ["Player", "Hole", "Round", "Course"] },
  // 2026-11-27: match play (lib/highlights/detect/matchMoments.ts), gross only. HL-020 (upset) waits for player rankings.
  ...([
    ["HL-011", "Back to all square"], ["HL-012", "3 holes in a row"], ["HL-013", "Comeback from 3+ down"], ["HL-014", "Lead change"],
    ["HL-015", "Dormie"], ["HL-016", "Match goes to the last hole"], ["HL-017", "Won on the last hole"], ["HL-018", "Match halved"],
    ["HL-019", "Match clinched"], ["HL-021", "Big win (4&3 or better)"],
  ] as const).map(([ruleId, name]): DetectorCapability => ({ ruleId, name, tiers: { kind: "format" }, variables: MATCH_VARIABLES })),
  // 2026-11-27: team competition (lib/highlights/detect/teamMoments.ts), from every match-play round's results.
  ...([
    ["HL-022", "Team takes the lead"], ["HL-023", "Teams tied"], ["HL-024", "3 match wins in a row"], ["HL-025", "Team comeback"], ["HL-026", "Match point"],
    ["HL-027", "Title clinched"], ["HL-028", "Last match decides it"], ["HL-029", "Session sweep"], ["HL-030", "Leads every match after 9"],
  ] as const).map(([ruleId, name]): DetectorCapability => ({ ruleId, name, tiers: { kind: "none" }, variables: TEAM_VARIABLES })),
  // 2026-11-27: individual leaderboard, stroke play (lib/highlights/detect/leaderboardMoments.ts). HL-037 (record) waits for past records.
  ...([
    ["HL-031", "New solo leader"], ["HL-032", "Ties the lead"], ["HL-033", "Breakaway"], ["HL-034", "Leaderboard shakeup"],
    ["HL-035", "Big climb"], ["HL-036", "Lead change on 18"], ["HL-038", "Playoff needed"], ["HL-039", "Individual champion"],
  ] as const).map(([ruleId, name]): DetectorCapability => ({ ruleId, name, tiers: { kind: "none" }, variables: ["Player", "Players", "Count", "Hole", "Round"] })),
  // 2026-11-28: trip-wide (lib/highlights/detect/tripMoments.ts). HL-009 / HL-050 wait for stored history; HL-042 = the "Round N is final" push.
  ...([
    ["HL-005", "4 bogeys or worse in a row"], ["HL-006", "9 pars in a row"], ["HL-007", "Bogey-free nine"], ["HL-008", "Bogey-free round"],
    ["HL-010", "Bounce-back birdie"], ["HL-040", "Trip begins"], ["HL-041", "First card submitted"], ["HL-043", "Final round begins"],
    ["HL-044", "Final group on 18"], ["HL-045", "Trip finished"], ["HL-046", "First birdie of the trip"], ["HL-047", "First eagle of the trip"],
    ["HL-048", "Birdie streak ends"], ["HL-049", "Shared birdies, same group"], ["HL-051", "18 pars in a row"], ["HL-052", "Most birdies in the round"],
    ["HL-053", "Shared birdies, different groups"],
  ] as const).map(([ruleId, name]): DetectorCapability => ({ ruleId, name, tiers: { kind: "none" }, variables: ["Player", "Players", "Player 1", "Player 2", "Player 3", "Count", "Hole", "Round", "Score"] })),
];

export function detectorFor(ruleId: string): DetectorCapability | null {
  return DETECTOR_CATALOG.find((entry) => entry.ruleId === ruleId) ?? null;
}
