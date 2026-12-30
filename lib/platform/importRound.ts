import { holeRange, type HolesChoice, type ScoringCourse } from "./personalRound.ts";
import { holeStop, puttsMisfitMessage } from "./stats/hole.ts";
import { buildPlayerRound, playerRoundId, scoreTypeFrom, type HolePenalties, type PlayerRound, type PlayerRoundTee, type ScoreType, type ShotResult } from "./playerRounds.ts";

/**
 * Profile → Rounds → Import Round (owner 2026-11-30): a round already played, posted in one step. Scores are either
 * hole by hole (`strokes`, one per hole played) or totals (`nines`: front + back for 18, one number for a 9).
 * Saved like a played round (source "personal", Stroke Play, entered by the player), so it counts for handicap
 * under the same rules; a totals round counts too (playerRounds handicapEligibility).
 */
export interface ImportRoundInput {
  /** Made on the phone once per Import screen, so a double tap saves once. */
  importId: string;
  datePlayed: string;
  course: Pick<ScoringCourse, "ref" | "name" | "place" | "par">;
  tee: PlayerRoundTee | null;
  holes: HolesChoice;
  strokes?: number[];
  nines?: number[];
  /**
   * Hole by hole with the Stats switch on (owner 2026-12-03): one entry per hole played, like a live round's card.
   * null = not recorded for that hole. No fairway on a par 3; putts must be lower than the hole's strokes (stats/hole.ts puttsFit).
   */
  stats?: { putts: (number | null)[]; fairways: (ShotResult | null)[]; greens: (ShotResult | null)[]; penalties?: (HolePenalties | null)[] };
  /** Home / Away / Competition (Round Setup, owner 2026-12-06). Anything else is dropped. */
  scoreType?: ScoreType;
}

const SHOTS: ShotResult[] = ["up", "left", "center", "right", "down"];
const shot = (v: unknown): ShotResult | null => SHOTS.includes(v as ShotResult) ? v as ShotResult : null;

/** The database only keeps a real rating (20–90) and slope (55–155); anything else (e.g. 0 from course data) is dropped. */
function cleanTee(tee: PlayerRoundTee | null | undefined): PlayerRoundTee | null {
  const name = typeof tee?.name === "string" ? tee.name.trim().slice(0, 60) : "";
  if (!name) return null;
  const rating = typeof tee!.rating === "number" && tee!.rating >= 20 && tee!.rating <= 90 ? tee!.rating : null;
  const slope = Number.isInteger(tee!.slope) && (tee!.slope as number) >= 55 && (tee!.slope as number) <= 155 ? tee!.slope : null;
  return { name, rating, slope };
}

const isScore = (n: unknown, min: number, max: number): n is number => Number.isInteger(n) && (n as number) >= min && (n as number) <= max;

/** Throws a short message when something's missing or out of range. `today` = YYYY-MM-DD (no future rounds). */
export function importedRound(profileId: string, input: ImportRoundInput, today: string): PlayerRound {
  if (typeof input?.importId !== "string" || !/^[\w-]{6,64}$/.test(input.importId)) throw new Error("Missing round id.");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.datePlayed ?? "")) throw new Error("Pick a date.");
  if (input.datePlayed > today) throw new Error("That date hasn't happened yet.");
  if (!input.course?.name || !Array.isArray(input.course.par) || (input.course.par.length !== 18 && input.course.par.length !== 9)) throw new Error("Pick a course.");
  if (input.holes !== "18" && input.holes !== "front" && input.holes !== "back") throw new Error("Pick 18, Front 9 or Back 9.");
  if (input.course.par.length === 9 && input.holes !== "front") throw new Error("That course has 9 holes.");
  const [start, end] = holeRange(input.holes);
  const count = end - start;
  let holes: PlayerRound["holes"] = [];
  let total: number | undefined;
  if (input.strokes) {
    if (input.strokes.length !== count || !input.strokes.every((s) => isScore(s, 1, 20))) throw new Error("Enter a score (1–20) for every hole.");
    const stats = input.stats;
    if (stats && [stats.putts, stats.fairways, stats.greens].some((list) => !Array.isArray(list) || list.length !== count)) throw new Error("Stats don't match the holes played.");
    holes = input.strokes.map((strokes, i) => {
      const par = input.course.par[start + i];
      if (!stats) return { number: start + i + 1, par, strokes, putts: null, fairway: null, green: null };
      const putts = stats.putts[i];
      if (putts != null && !isScore(putts, 0, 10)) throw new Error(`Hole ${start + i + 1}: ${puttsMisfitMessage()}.`);
      const green = shot(stats.greens[i]);
      const stop = holeStop({ par, strokes, putts: putts ?? null, greenHit: green === null ? null : green === "center" });
      if (stop) throw new Error(`Hole ${start + i + 1}: ${stop}.`);
      const pen = stats.penalties?.[i];
      return { number: start + i + 1, par, strokes, putts: putts ?? null, fairway: par === 3 ? null : shot(stats.fairways[i]), green: shot(stats.greens[i]),
        ...(stats.penalties ? { penalties: { fairway: par !== 3 && pen?.fairway === true, green: pen?.green === true } } : {}) };
    });
  } else {
    const nines = input.nines ?? [];
    if (nines.length !== count / 9 || !nines.every((n) => isScore(n, 9, 100))) throw new Error(count === 18 ? "Enter your front and back 9." : "Enter your 9-hole score.");
    total = nines.reduce((a, b) => a + b, 0);
  }
  const scoreType = scoreTypeFrom(input.scoreType);
  const round = buildPlayerRound({
    id: playerRoundId("personal", profileId, "import", input.importId),
    profileId, source: "personal", datePlayed: input.datePlayed,
    course: { ref: input.course.ref ?? null, name: input.course.name, place: input.course.place ?? "" },
    tee: cleanTee(input.tee), holesPlayed: count === 9 ? 9 : 18, format: "Stroke Play", holes, total, enteredBy: "player",
  });
  return scoreType ? { ...round, scoreType } : round;
}
