import type { TvBoardData, TvMatchRow } from "./liveTv.ts";
import { gpsStrokes, shotStart, type HoleShots } from "./golfGps/shots/model.ts";
import { sharedShot, type SharedShot } from "./golfGps/shots/share.ts";

/**
 * 3D shots on Balata Live (project_specs.md "GPS scoring on trips + 3D shots on Balata Live"). Pure: which of a round's
 * shots a watcher may see now, and in what order the TV plays them. No ids, times or live locations ever leave here.
 */

/** A shot waits this long after its last change, so a player can fix it before anyone sees it (owner 2026-12-30). */
export const HOLD_SECONDS = 30;
/** Older shots are skipped, except the one that finished a birdie or better. */
export const STALE_SECONDS = 600;
/** The board holds a new score at most this long while its shot plays. */
export const SPOILER_MS = 180_000;
export const SHOTS_PER_BREAK = 3;

export interface SavedShotHole { profileId: string; hole: HoleShots; /** Seconds since each shot last changed. */ ages: number[] }
export interface LiveShotHole {
  /** The player's stand-in on the watch page ("p3"). */
  player: string; name: string; hole: number; par: number;
  tee: HoleShots["tee"]; pin: HoleShots["pin"];
  shots: SharedShot[];
  /** Which shots (0-based) are new enough to play. */
  fresh: number[];
  /** 0 = the newest; higher = older. Not a time. */
  order: number;
}
export interface LiveShots { course: string; holes: LiveShotHole[]; /** A shot that ends a hole is still in its 30 second wait. */ holding: boolean }

/** What watchers may see now. */
export function visibleShots(saved: SavedShotHole[], course: string, pars: number[], who: (profileId: string) => { player: string; name: string } | null): LiveShots {
  let holding = false;
  const holes: (LiveShotHole & { newest: number })[] = [];
  for (const { profileId, hole, ages } of saved) {
    const person = who(profileId), par = pars[hole.hole - 1];
    // A hole whose score was typed over the dots is not a true picture of how it was played.
    if (!person || !par || hole.manual) continue;
    let count = 0;
    while (count < hole.shots.length && Number.isFinite(ages[count]) && ages[count] >= HOLD_SECONDS) count++;
    if (hole.shots.slice(count).some((s) => s.holed)) holding = true;
    const shown = hole.shots.slice(0, count);
    const toPar = shown.at(-1)?.holed ? gpsStrokes({ ...hole, shots: shown }) - par : null;
    const fresh = shown.flatMap((s, i) => (ages[i] <= STALE_SECONDS || (s.holed && toPar !== null && toPar < 0) ? [i] : []));
    if (!fresh.length) continue;
    holes.push({
      ...person, hole: hole.hole, par, tee: hole.tee, pin: hole.pin, fresh, order: 0, newest: Math.min(...fresh.map((i) => ages[i])),
      shots: shown.map(sharedShot),
    });
  }
  holes.sort((a, b) => a.newest - b.newest);
  return { course, holding, holes: holes.map(({ newest: _newest, ...hole }, order) => ({ ...hole, order })) };
}

/** What makes a shot worth showing first: the TV looks these up on its own leaderboard. */
export interface ShotContext { /** 1 = leading. */ place: number | null; /** Holes up in the match (0 = tied); null = no match or it's over. */ matchMargin: number | null }
export type LiveShotPick = { key: string; at: LiveShotHole; index: number };

export const shotKey = (hole: LiveShotHole, index: number) => `${hole.player}:${hole.hole}:${index}`;
export const asHoleShots = (hole: LiveShotHole): HoleShots => ({ hole: hole.hole, tee: hole.tee, pin: hole.pin, shots: hole.shots, ending: hole.shots.at(-1)?.holed ? "holed" : null });

/** Strokes taken once shot `index` is played. */
export const strokesAfter = (hole: LiveShotHole, index: number) => gpsStrokes({ ...asHoleShots(hole), shots: hole.shots.slice(0, index + 1), ending: null });

/** Birdie putts and hole-outs first, then close matches, then the leaders, then the newest. */
export function momentScore(hole: LiveShotHole, index: number, context: ShotContext): number {
  const shot = hole.shots[index], score = strokesAfter(hole, index) - hole.par;
  const onGreen = shotStart(asHoleShots(hole), index).lie === "green";
  let points = 0;
  if (shot.holed && score < 0) points += 100 - score * 10;
  else if (onGreen && strokesAfter(hole, index) <= hole.par - 1) points += 80;
  else if (shot.holed) points += 25;
  if (context.matchMargin !== null && context.matchMargin <= 1) points += 30;
  if (context.place !== null && context.place <= 3) points += 25 - context.place * 5;
  return points - Math.min(hole.order, 15);
}

/**
 * The next break's shots, in the order they play. `played` = keys already shown. A hole sent in one go (three or more
 * unplayed shots, finished) plays whole; otherwise up to three shots, biggest moments first, a player's own in order.
 */
export function nextShots(live: LiveShots, played: ReadonlySet<string>, context: (player: string) => ShotContext, limit = SHOTS_PER_BREAK): LiveShotPick[] {
  const picks = live.holes.flatMap((at) => at.fresh.map((index) => ({ key: shotKey(at, index), at, index }))).filter((p) => !played.has(p.key));
  if (!picks.length) return [];
  const score = new Map(picks.map((p) => [p.key, momentScore(p.at, p.index, context(p.at.player))]));
  const best = [...picks].sort((a, b) => score.get(b.key)! - score.get(a.key)!);
  const whole = picks.filter((p) => p.at === best[0].at);
  if (whole.length >= SHOTS_PER_BREAK && best[0].at.shots.at(-1)?.holed) return whole.sort((a, b) => a.index - b.index);
  const chosen = best.slice(0, limit), holes = [...new Set(chosen.map((p) => p.at))];
  return holes.flatMap((at) => chosen.filter((p) => p.at === at).sort((a, b) => a.index - b.index));
}

/** Shots that will never play now: older than one already shown on the same hole. */
export function passedShots(live: LiveShots, shown: LiveShotPick[]): string[] {
  return shown.flatMap((p) => p.at.fresh.filter((i) => i <= p.index).map((i) => shotKey(p.at, i)));
}

/** True while the TV should keep its old leaderboard: a finished hole is still waiting to play. */
export const spoils = (live: LiveShots | null, played: ReadonlySet<string>) =>
  !!live && (live.holding || live.holes.some((h) => { const last = h.shots.length - 1; return h.shots[last]?.holed === true && h.fresh.includes(last) && !played.has(shotKey(h, last)); }));

/** The match this player is in, on the board that's up. */
const matchOf = (board: TvBoardData | null, name: string) =>
  board?.match?.matches.find((m) => [m.left, m.right, m.leftPlayers ?? "", m.rightPlayers ?? ""].some((side) => side.split(/ \/ |, /).includes(name)));
/** Holes up (0 = tied); null = not started, or over. */
const marginOf = (row: TvMatchRow | undefined) => !row || !row.middle.startsWith("Thru") ? null : row.score === "AS" ? 0 : Number(/^(\d+) UP$/.exec(row.score)?.[1] ?? NaN);

/** The player's match while it's close (tied or 1 up): the shot shows its scoreboard instead of the small leaderboard. */
export function closeMatch(board: TvBoardData | null, name: string): TvMatchRow | null {
  const row = matchOf(board, name), margin = marginOf(row);
  return row && margin !== null && margin <= 1 ? row : null;
}

/** A player's place and match on the board that's up, for picking the biggest moments. */
export function boardContext(board: TvBoardData | null, name: string): ShotContext {
  const place = Number(board?.individual?.find((r) => r.name === name)?.position.replace(/^T/, "") || NaN);
  const margin = marginOf(matchOf(board, name));
  return { place: Number.isFinite(place) ? place : null, matchMargin: margin !== null && Number.isFinite(margin) ? margin : null };
}

/** The small leaderboard while a shot plays: the top 8, with the hitter as the last row when they aren't up there. */
export function miniBoard(board: TvBoardData | null, name: string, rows = 8) {
  const all = board?.individual ?? [], top = all.slice(0, rows), hitter = all.find((r) => r.name === name);
  return hitter && !top.includes(hitter) ? [...top.slice(0, rows - 1), hitter] : top;
}
