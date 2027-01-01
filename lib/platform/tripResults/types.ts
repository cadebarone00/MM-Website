import type { RoundFormat } from "../roundCompetition.ts";

/** 0 = side a (first team / player), 1 = side b. */
export type Side = 0 | 1;
export type Mode = "gross" | "net";

export const DEFAULT_PAR: number[] = [4, 5, 3, 4, 4, 4, 3, 5, 4, 4, 4, 3, 5, 4, 4, 3, 4, 5];

/** Every player plays their own ball from tee to hole. Shamble is not here (the drive is shared); matches still score it best-of-side. */
export const OWN_BALL_FORMATS: ReadonlySet<string> = new Set(["Singles", "Fourball", "Press Singles", "Press Fourball", "Best Ball", "Stroke Play", "Stableford", "Counting Scores"]);
/** One ball per side. */
export const SHARED_BALL_FORMATS: ReadonlySet<string> = new Set(["Scramble", "Alternate Shot", "Chapman"]);

export interface RoundRules {
  round: number; inCompetition: boolean; format: RoundFormat; matchType: "Match Play" | "Stroke Play";
  pointsPerMatch: number; nassau: boolean; scoring: "Gross" | "Net" | "Both"; count?: number; /** Counting Scores: strokes (default) or Stableford points (owner 2026-12-16). */ countBy?: "strokes" | "stableford"; par: number[];
  nassauPoints?: [number, number, number];
  /** Counts for the Individual competition (lib/platform/indiRounds.ts: in the competition, its switch on, an own-ball
   *  format). Unset (tests, older callers) = in the competition and an own-ball format. */
  inIndividual?: boolean;
  /** The round's points from its settings (roundPointsAvailable): TO WIN uses it while the round has no matches set yet. */
  pointsAvailable?: number;
  /** Round Moments Step 5b, "End round early -> Count it as is": every match counts as finished where it stands
   *  (whoever is ahead wins it, level = halved). */
  endedEarly?: boolean;
  /** false = a match-play round with no groups yet (owner 2027-01-01): its points are only a guess from the player count,
   *  so TO WIN shows blank until the groups are set. Unset = known. */
  groupsSet?: boolean;
  /** Each player's tee time in this round, "HH:MM" (their group's; the round's one tee time when it has only one). No entry = not set. */
  teeTimeOf?: Record<string, string>;
}

/** lead > 0 = side a ahead. */
export interface PartResult { lead: number; thru: number; finished: boolean }

/**
 * One hole of a match, in card order. `a` / `b` = each side's counted score (net strokes applied in a net result; the side's
 * best ball, or its one ball in shared-ball formats); null = no score yet. `won`: 1 = side a won it, -1 = side b, 0 = halved
 * (stroke play: the sign of the strokes saved); null = not counted (not played by everyone yet, or played after the match
 * was decided). `lead` = side a's lead after it (stroke play: strokes), null when not counted.
 */
export interface MatchHole { hole: number; par: number; a: number | null; b: number | null; won: -1 | 0 | 1 | null; lead: number | null }
/** A player in a match: their own gross score per hole (card order) and the strokes THIS result gave them (null = none: a gross result, or shared-ball net). */
export interface MatchPlayerRow { id: string; side: Side; gross: (number | null)[]; strokes: number[] | null }
/**
 * What the result rests on. "holes" / "endedEarly": the counted holes give the standing, thru and result. "forfeit" /
 * "nullified" (a withdrawal): the organizer's choice; the holes that were played are still listed. "press": press points.
 */
export type DecidedBy = "holes" | "endedEarly" | "forfeit" | "nullified" | "press";

export interface MatchResult {
  round: number; index: number; a: string[]; b: string[]; kind: "match" | "stroke"; mode: Mode;
  lead: number; thru: number; finished: boolean; text: string;
  /** Hole by hole (owner 2026-12-30, results truth): the holes as they were played, all of them, in card order. */
  holes: MatchHole[];
  /** The hole numbers in the order played (the group's start hole first). */
  order: number[];
  /** Side a's players, then side b's. */
  players: MatchPlayerRow[];
  decidedBy: DecidedBy;
  nassau: { front: PartResult; back: PartResult; overall: PartResult } | null;
  points: [number, number]; projected: [number, number];
  /** Balata Press rounds: each side's press points and the choice still to make (lib/platform/tripPress.ts). */
  press?: { a: number; b: number; awaiting: import("../tripPress.ts").PressAwaiting | null };
}
