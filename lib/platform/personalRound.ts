import type { SideGames } from "./sideGames.ts";
import type { GolfCourse } from "./golfGps/domain";
import { buildPlayerRound, holesFromCard, playerRoundId, scoreTypeFrom, type PlayerRound, type PlayerRoundTee, type ScoredCard, type ScoreType } from "./playerRounds.ts";
import { gameDef, type GameConfig } from "./roundGames.ts";

/**
 * Play a round (personal rounds): the plain rules behind /rounds/new, kept here so they're easy to test.
 * A personal round is one player, stroke play, saved to their account with source "personal".
 */

export type HolesChoice = "18" | "front" | "back";

/** What the round screens need from a course: pars for holes 1–18 and the tees with rating + slope. */
export interface ScoringCourse {
  ref: string;
  name: string;
  place: string;
  par: number[];
  /** Hardest (1) to easiest (18) per hole, for net games; null when the course doesn't say. */
  strokeIndex?: (number | null)[];
  /** yards: the tee's total length, for the setup tee list only (not saved with the round).
   *  holeYards: the scorecard yardage for holes 1–18 from this tee (null where unknown); missing when the course has none. */
  tees: (PlayerRoundTee & { yards?: number; holeYards?: (number | null)[] })[];
  /** No scorecard on file: pars were set by the player as they played (start at 4). */
  custom?: boolean;
}

/** A scorecard to build while playing: 18 holes, par 4 unless pars were saved from an earlier round here. */
export function customCourse(ref: string, name: string, place: string, par?: number[]): ScoringCourse {
  const known = par?.length === 18 && par.every((p) => Number.isInteger(p) && p >= 3 && p <= 6) ? par : null;
  return { ref, name, place, par: known ?? Array.from({ length: 18 }, () => 4), tees: [], custom: true };
}

/** Someone invited to the round (a Maroon account). */
/** `tee`: the tee this player plays (owner 2026-11-30: tees per player); missing = the host's tee (setup.tee). */
export interface RoundPlayer { name: string; profileId: string | null; handicap: number | null; tee?: PlayerRoundTee | null }
/** Someone playing without the app: the host keeps their score; it stays on this round only (supabase/shared_round_scorekeeper.sql). */
export interface RoundGuest { id: string; name: string; handicap: number | null; tee?: PlayerRoundTee | null }

export interface PersonalRoundSetup {
  course: ScoringCourse;
  tee: PlayerRoundTee | null;
  holes: HolesChoice;
  stats: boolean;
  /** Off = practice round: saved, but never counts toward the handicap. */
  countForHandicap: boolean;
  /** Comments & reactions on this live round (owner 2026-12-07). Missing = on. */
  engagement?: boolean;
  /** YYYY-MM-DD */
  datePlayed: string;
  /** Players invited at setup (up to 4); empty / missing = just me (a round kept only on this phone). */
  players?: RoundPlayer[];
  /** My handicap index, for net games. */
  myHandicap?: number | null;
  /** The group's game, if any. */
  game?: GameConfig | null;
  /** Guests the host scores for (no app). Up to 5 in a round, guests included. */
  guests?: RoundGuest[];
  /** Round with friends: joined players may enter their own putts / fairway / green (strokes stay with the host). */
  playerStats?: boolean;
  /** Who enters scores: the host ("keeper", the default) or each player their own ("everyone"; shared_round_own_scores.sql). */
  scoring?: "keeper" | "everyone";
  /** Games played earlier in the round before a "Next hole" game change (owner 2026-11-30): each over hole indexes
   *  [from, to). The current `game` counts from the last one's `to`. Their money adds into the board's $. */
  gameSegments?: { game: GameConfig; from: number; to: number }[];
  /** Wolf / Sixes playing order (profile ids and guest ids), set or shuffled by the host in Round settings. */
  playerOrder?: string[];
  /** Side games, each with the $ its winner collects from every other player (lib/platform/sideGames.ts). */
  sideGames?: SideGames;
  /** 18 holes only: the hole the round starts on, 1 to 18, going around from there (10→18, then 1→9). Missing = hole 1 (older rounds). */
  startHole?: number;
  /** Home / Away / Competition (Round Setup, owner 2026-12-06): saved on every player's round. Missing = not picked (older rounds). */
  scoreType?: ScoreType;
  /** Attest pairs (profile ids): two people who attest each other; Everyone rounds only (lib/platform/playAttest.ts). */
  attestPairs?: [string, string][];
  /** Shared-ball games (Scramble, Alternate Shot, Chapman): who enters a side's score after Hand Over, by side id (lib/platform/playSharedBall.ts). */
  sideEditors?: Record<string, string>;
  /** With stats on: which ones this round asks for. Missing = all four (older rounds). */
  statsTracked?: TrackedStats;
  /** GPS Scoring (drop your shots) turned on for this round (round setup, owner 2026-12-29). Missing = off. */
  gpsScoring?: boolean;
}

/** The stats a round can track, one switch each (round setup + Golf Settings). */
export const STAT_TYPES = [
  { id: "putts", label: "Putts" }, { id: "fairways", label: "Fairways" }, { id: "greens", label: "Greens in regulation" }, { id: "penalties", label: "Penalties" },
] as const;
export type StatType = (typeof STAT_TYPES)[number]["id"];
export type TrackedStats = Record<StatType, boolean>;
export const ALL_STATS: TrackedStats = { putts: true, fairways: true, greens: true, penalties: true };
export const NO_STATS: TrackedStats = { putts: false, fairways: false, greens: false, penalties: false };

/** A stats switch as the scoring rules read it: true = all four, false = none, or the round's own picks. */
export function trackedStats(stats: boolean | TrackedStats): TrackedStats {
  return stats === true ? ALL_STATS : stats === false ? NO_STATS : stats;
}

/** The stats a round tracks (Track stats off = none; on with no picks saved = all four, like older rounds). */
export function roundStats(setup: Pick<PersonalRoundSetup, "stats" | "statsTracked">): TrackedStats {
  return setup.stats ? setup.statsTracked ?? ALL_STATS : NO_STATS;
}

/** A starting hole a round can tee off on: a whole number 1 to 18 (1, 10, or a shotgun hole; owner 2026-12-30). */
export const validStartHole = (value: unknown): value is number => typeof value === "number" && Number.isInteger(value) && value >= 1 && value <= 18;

/**
 * Hole indexes in the order they're played. 18 holes from hole N = N→18, then 1→N-1 (10 = the back nine first; any
 * other hole = a shotgun start). A 9-hole round, or a start hole that isn't 1 to 18, plays in number order.
 */
export function playOrder(range: [number, number], startHole: number | undefined): number[] {
  const holes = Array.from({ length: range[1] - range[0] }, (_, i) => range[0] + i);
  if (!validStartHole(startHole) || range[0] !== 0 || range[1] !== 18) return holes;
  return [...holes.slice(startHole - 1), ...holes.slice(0, startHole - 1)];
}

/** A 9-hole course: only "front" (holes 1–9) can be played on it. */
export const nineHoleCourse = (course: { par: number[] } | null | undefined) => course?.par.length === 9;

/** Hole indexes (0-based, end exclusive) for the holes choice. */
export function holeRange(holes: HolesChoice): [number, number] {
  return holes === "front" ? [0, 9] : holes === "back" ? [9, 18] : [0, 18];
}

/**
 * Pars and tees from a course. Null when the course doesn't have 9 or 18 holes with pars (it can't be scored here yet).
 * A 9-hole course (owner 2026-12-09: The Cradle) is played as a 9-hole round, holes 1–9 (`holes: "front"`).
 */
export function scoringCourse(ref: string, course: GolfCourse): ScoringCourse | null {
  const holes = [...course.holes].sort((a, b) => a.number - b.number);
  if ((holes.length !== 18 && holes.length !== 9) || holes.some((hole) => !Number.isInteger(hole.par) || hole.par < 3 || hole.par > 6)) return null;
  const tees = (course.teeSets ?? []).map((tee) => {
    // Men's rating first (most common scorecard row), else whatever the tee has.
    const rating = tee.ratings?.find((r) => r.gender === "men") ?? tee.ratings?.find((r) => r.gender === "unspecified") ?? tee.ratings?.[0];
    // Each hole's tee box for this set: linked by tee set id, else by name.
    const holeYards = holes.map((hole) => (hole.tees ?? []).find((t) => t.teeSetId ? t.teeSetId === tee.id : t.name === tee.name)?.yardage ?? null);
    return {
      name: tee.name, rating: rating?.courseRating ?? null, slope: rating?.slopeRating ?? null, ...(tee.totalYards ? { yards: tee.totalYards } : {}),
      ...(holeYards.some((y) => y != null) ? { holeYards } : {}),
    };
  });
  const place = [course.address?.city, course.address?.state].filter(Boolean).join(", ");
  return { ref, name: course.name, place, par: holes.map((hole) => hole.par), strokeIndex: holes.map((hole) => hole.strokeIndex ?? null), tees };
}

/**
 * Yards per hole (1–18) for one person on the board (owner 2026-12-02): from their own tee (tees per player), else the
 * host's tee. Null when that tee has no hole yardages (custom course, older rounds). `key`: a profile id or guest id.
 */
export function holeYardsFor(setup: PersonalRoundSetup, key: string | null): (number | null)[] | null {
  const own = key ? setup.players?.find((p) => p.profileId === key)?.tee ?? setup.guests?.find((g) => g.id === key)?.tee : null;
  const tee = own ?? setup.tee;
  if (!tee) return null;
  return setup.course.tees.find((t) => t.name === tee.name)?.holeYards ?? null;
}

/** The saved round for a finished card. Same handicap rules as trip rounds; a practice round never counts. */
export function personalRound(profileId: string, setup: PersonalRoundSetup, card: ScoredCard, startedAt: string): PlayerRound {
  const [start, end] = holeRange(setup.holes);
  const slice = <T,>(values: T[]) => values.slice(start, end);
  const tracked = roundStats(setup);
  const holes = holesFromCard({
    strokes: slice(card.strokes), putts: tracked.putts ? slice(card.putts) : slice(card.putts).map(() => null),
    fairways: tracked.fairways ? slice(card.fairways) : slice(card.fairways).map(() => null),
    greens: tracked.greens ? slice(card.greens) : slice(card.greens).map(() => null),
    ...(tracked.penalties && card.penalties ? { penalties: slice(card.penalties) } : {}),
  }, slice(setup.course.par)).map((hole, i) => ({ ...hole, number: start + i + 1 }));
  const round = buildPlayerRound({
    id: playerRoundId("personal", profileId, startedAt),
    profileId, source: "personal", datePlayed: setup.datePlayed,
    course: { ref: setup.course.ref, name: setup.course.name, place: setup.course.place },
    tee: setup.tee, holesPlayed: end - start === 9 ? 9 : 18, format: setup.game ? gameDef(setup.game.id).name : "Stroke Play", holes, enteredBy: "player",
  });
  const scoreType = scoreTypeFrom(setup.scoreType);
  const typed = scoreType ? { ...round, scoreType } : round;
  return setup.countForHandicap ? typed : { ...typed, countsForHandicap: false, differential: null, notCountedReason: "Practice round" };
}

