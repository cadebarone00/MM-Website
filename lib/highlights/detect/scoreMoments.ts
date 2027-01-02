import type { HoleScoreEntry, TripRoundScoring } from "../../platform/tripScoring.ts";
import type { TemplateValues } from "../template.ts";
import { classifyHole, isBirdieOrBetter } from "../../golf/holeResult.ts";
import type { MatchFormat } from "../engine/evaluate.ts";
import type { MatchSetup } from "./matchMoments.ts";
import type { TeamDetectionInput } from "./teamMoments.ts";
import type { LeaderboardInput } from "./leaderboardMoments.ts";
import type { TripMomentsInput } from "./tripMoments.ts";

/**
 * H5B — the first automatic golf detectors, in TypeScript (spec: "Highlights Engine", decision 1: gradual move from SQL).
 * Pure: a round's scoring (the same TripRoundScoring the Scoring screen loads) + the round's hole pars in → moments out.
 *   HL-004 Hole-in-one · HL-003 Albatross (3 under par) · HL-002 Eagle (2 under par) · HL-001 Birdie streak (3–10 in a row).
 * In an Attesting round only ATTESTED scores count: the golfer's own entry and their attester's entry for the hole agree
 * (the current momentum triggers use the same rule). Owner 2027-01-02: in a round WITHOUT attesting (Scorekeeper,
 * Individual) there is nothing to confirm, so a score counts as soon as it goes in. Per entry, the newest version wins,
 * so replays and offline re-sends are harmless.
 * Shared ball (Alternate Shot, Scramble, Chapman; owner 2027-01-02): the side's one score is saved for every partner, so
 * the side earns ONE moment, credited to the pair ("Cade & Sam"), keyed by the side's first player. In an Attesting
 * shared-ball round the other side keeps the copy, so any matching entry by a player off the side confirms it.
 * Everything is recomputed from the whole round, in hole order — so entry order never matters, and a correction simply
 * produces a different set of moments (shadow.ts withdraws the ones that disappeared).
 * One hole earns one moment: a hole-in-one is never also an eagle / albatross. Birdie streaks count holes in a row that
 * are no worse than birdie (owner 2026-12-30: an eagle keeps the run going); a par or worse, or a missing / unconfirmed
 * hole, breaks it. Birdie, birdie, eagle, birdie = the eagle, then "4 in a row" on the last birdie.
 * Shotgun starts: each group plays from its starting hole (e.g. 7 → 18, then 1 → 6); streaks follow that playing order,
 * so a run can carry from 18 to 1 and never links the last hole played back to the first.
 * Pars must come from a CONFIRMED per-round snapshot (roundPars.ts) — never guessed; without one only aces are possible.
 */

export interface DetectionInput {
  tripId: string;
  scoring: TripRoundScoring;
  /** The round's 18 pars from the course scorecard; null when unknown (then only hole-in-ones can be detected). */
  pars: number[] | null;
  course: string | null;
  /** Shotgun: scoring group id → the hole that group starts on (1–18). Missing = hole 1. */
  startHoles?: Record<string, number>;
  /** The round's matches (match play only), for the match-play detectors (matchMoments.ts). */
  matches?: MatchSetup[];
  /** The trip's team competition (two teams + every match-play round's outcomes), for the team detectors (teamMoments.ts). */
  team?: TeamDetectionInput;
  /** The trip's individual leaderboard (every round), for the leaderboard detectors (leaderboardMoments.ts). */
  leaderboard?: LeaderboardInput;
  /** Every round of the trip, for the trip-wide detectors (tripMoments.ts): streaks, bogey-free, milestones, firsts. */
  trip?: TripMomentsInput;
  /** Shared-ball rounds: each side's players (the side's first player first). Missing = everyone plays their own ball. */
  ballSides?: string[][];
}

/** The order a group plays its holes: start → 18, then 1 → start − 1. */
export function playingOrder(startHole = 1): number[] {
  const start = Number.isInteger(startHole) && startHole >= 1 && startHole <= HOLES ? startHole : 1;
  return Array.from({ length: HOLES }, (_, i) => ((start - 1 + i) % HOLES) + 1);
}

export type DetectorRule = string;
export interface DetectedMoment {
  /** Stable identity: the same moment always has the same key (idempotency, corrections). */
  key: string;
  ruleId: DetectorRule;
  /** Birdie streak length (3–10); null for the others. */
  tier: number | null;
  profileId: string;
  playerName: string;
  /** The hole it happened on (for a streak: the hole that made it N in a row). */
  hole: number;
  /** When it happened: the later of the two agreeing entries for that hole. */
  at: string;
  values: TemplateValues;
  /** Match moments: the format (picks the singles / fourball wording) and golfers per side. */
  format?: MatchFormat | null;
  sides?: { a: number; b: number } | null;
}
export interface DetectionResult { moments: DetectedMoment[]; notes: string[] }

export const STREAK_MIN = 3;
export const STREAK_MAX = 10;
const HOLES = 18;

/** The newest entry per (golfer, who entered it, hole): highest version, then latest client time. */
function latestEntries(entries: HoleScoreEntry[]): Map<string, HoleScoreEntry> {
  const latest = new Map<string, HoleScoreEntry>();
  for (const entry of entries) {
    const key = `${entry.scoredProfileId}|${entry.enteredByProfileId}|${entry.hole}`;
    const seen = latest.get(key);
    if (!seen || entry.version > seen.version || (entry.version === seen.version && entry.clientUpdatedAt > seen.clientUpdatedAt)) latest.set(key, entry);
  }
  return latest;
}

/** Per golfer: hole → confirmed strokes and when, or null. Attesting round: both entries agree. Not attesting: the own entry. */
export function attestedScores(scoring: TripRoundScoring, ballSides: string[][] = []): Map<string, ({ strokes: number; at: string } | null)[]> {
  const latest = latestEntries(scoring.entries);
  const attesting = scoring.attestationRequired !== false;
  const sideOf = new Map(ballSides.flatMap((side) => side.map((id) => [id, side] as const)));
  const result = new Map<string, ({ strokes: number; at: string } | null)[]>();
  for (const group of scoring.groups) for (const player of group.players) {
    const side = sideOf.get(player.profileId);
    const holes = Array.from({ length: HOLES }, (_, i) => {
      const own = latest.get(`${player.profileId}|${player.profileId}|${i + 1}`);
      if (!own || own.strokes === null) return null;
      if (!attesting) return { strokes: own.strokes, at: own.clientUpdatedAt };
      // Shared ball: the copy kept by anyone off the side; otherwise the player's own attester.
      const copies = side
        ? scoring.entries.filter((e) => e.scoredProfileId === player.profileId && e.hole === i + 1 && !side.includes(e.enteredByProfileId)).map((e) => latest.get(`${e.scoredProfileId}|${e.enteredByProfileId}|${e.hole}`)!)
        : player.attesterProfileId ? [latest.get(`${player.profileId}|${player.attesterProfileId}|${i + 1}`)].filter((e): e is HoleScoreEntry => !!e) : [];
      const attest = copies.find((e) => e.strokes === own.strokes);
      if (!attest) return null; // nobody has confirmed it (yet)
      return { strokes: own.strokes, at: own.clientUpdatedAt > attest.clientUpdatedAt ? own.clientUpdatedAt : attest.clientUpdatedAt };
    });
    result.set(player.profileId, holes);
  }
  return result;
}

export function detectRoundMoments(input: DetectionInput): DetectionResult {
  const { scoring, pars } = input;
  const notes: string[] = [];
  const parsOk = Array.isArray(pars) && pars.length === HOLES && pars.every((p) => Number.isInteger(p) && p >= 3 && p <= 6);
  if (!parsOk) notes.push("No valid pars for this round: only hole-in-ones can be detected (birdies, eagles and albatrosses need the course's pars).");
  const names = new Map(scoring.groups.flatMap((g) => g.players.map((p) => [p.profileId, p.displayName] as const)));
  // A shared ball: the side's first player stands for the side, named as the pair; the partners earn nothing twice.
  const sides = (input.ballSides ?? []).filter((side) => side.length > 0);
  const partnerOf = new Set(sides.flatMap((side) => side.slice(1)));
  const sideNames = new Map(sides.map((side) => [side[0], side.map((id) => names.get(id) ?? "A golfer").join(" & ")] as const));
  for (const [id, name] of sideNames) names.set(id, name);
  const base = (profileId: string) => ({ Player: names.get(profileId) ?? "A golfer", Round: String(scoring.roundNumber), ...(input.course ? { Course: input.course } : {}) });
  const moments: DetectedMoment[] = [];
  const keyOf = (rule: string, profileId: string, hole: number, extra = "") => `${input.tripId}:${scoring.roundId}:${rule}:${profileId}:${hole}${extra}`;

  const startOf = new Map(scoring.groups.flatMap((g) => g.players.map((p) => [p.profileId, input.startHoles?.[g.id] ?? 1] as const)));
  for (const [profileId, holes] of attestedScores(scoring, sides)) {
    if (partnerOf.has(profileId)) continue;
    let run = 0;
    for (const hole of playingOrder(startOf.get(profileId))) {
      const i = hole - 1;
      const score = holes[i];
      // The shared hole classifier (lib/golf/holeResult.ts) — the same one scorecards, stats and skins use. An ace needs
      // no par; everything else needs the round's confirmed par, or it's unknown.
      const result = score ? classifyHole(score.strokes, parsOk ? pars![i] : null).result : null;
      const single = { ace: "HL-004", albatross: "HL-003", eagle: "HL-002" } as const;
      if (score && (result === "ace" || result === "albatross" || result === "eagle")) {
        const ruleId = single[result];
        moments.push({ key: keyOf(ruleId, profileId, hole), ruleId, tier: null, profileId, playerName: names.get(profileId) ?? "", hole, at: score.at, values: { ...base(profileId), Hole: String(hole) } });
      }
      // Birdie streak (owner 2026-12-30, lib/platform/stats/definitions.ts): holes in a row no worse than birdie. An eagle
      // (or better) is an upgrade on a birdie, so it keeps the run going; only a par or worse, or a missing hole, ends it.
      // The eagle hole itself announces the eagle (one hole, one moment); the streak is announced on its birdies.
      const birdie = result === "birdie";
      const under = !!score && parsOk && isBirdieOrBetter(score.strokes - pars![i]);
      run = under ? run + 1 : 0;
      if (birdie && run >= STREAK_MIN && run <= STREAK_MAX) {
        moments.push({ key: keyOf("HL-001", profileId, hole, `:${run}`), ruleId: "HL-001", tier: run, profileId, playerName: names.get(profileId) ?? "", hole, at: score!.at,
          values: { ...base(profileId), Hole: String(hole), Count: String(run) } });
      }
    }
  }
  moments.sort((a, b) => a.at.localeCompare(b.at) || a.key.localeCompare(b.key));
  return { moments, notes };
}
