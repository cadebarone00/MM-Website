import type { ProfileHistoryRound } from "../platform/playerRoundsRows";

/** Most recent visible profile round; calculate to par only when its full saved scorecard has valid pars. */
export function friendRoundSummary(rounds: ProfileHistoryRound[]) {
  const round = [...rounds].sort((a, b) => b.datePlayed.localeCompare(a.datePlayed))[0];
  if (!round) return { lastPlayed: null, lastToPar: null, lastStrokes: null, lastCourse: null };
  const holes = round.holes;
  const valid = holes.length === round.holesPlayed && holes.every((h) => Number.isFinite(h.par) && h.par > 0 && Number.isFinite(h.strokes));
  return { lastPlayed: round.datePlayed, lastToPar: valid ? holes.reduce((total, hole) => total + hole.strokes - hole.par, 0) : null, lastStrokes: valid ? holes.reduce((total, hole) => total + hole.strokes, 0) : null, lastCourse: round.course?.name ?? null };
}
