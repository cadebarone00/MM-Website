/**
 * Balata Live TV as a golf broadcast (project_specs.md, owner 2026-12-31): what is on when. 70% shots, 20% leaderboards,
 * 10% stats, in one loop of a little over three minutes (slowed down by the owner the same day). Shots are never cut off, so a long stretch is paid back in the next one.
 * Pure: the page says what is ready and how long each part really took.
 */
export type TvPart = "shots" | "board" | "stat";
const LOOP: readonly TvPart[] = ["shots", "board", "shots", "board", "stat"];
export const PART_SECONDS: Record<TvPart, number> = { shots: 68, board: 19, stat: 19 };
const SHOTS_SHARE = 0.7;
/** About how long one shot takes, camera and all: how many to ask for. */
const SHOT_SECONDS = 15.5;

export interface TvDirector { slot: number; /** Seconds the current part of the loop has had. */ had: number; /** Seconds of shots this stretch should get. */ target: number; spent: Record<TvPart, number> }
/** It opens on a leaderboard, while the 3D course loads. */
export const startDirector = (): TvDirector => ({ slot: 1, had: 0, target: PART_SECONDS.shots, spent: { shots: 0, board: 0, stat: 0 } });

/** A part has just been on for this long. */
export const partDone = (d: TvDirector, part: TvPart, seconds: number): TvDirector => ({ ...d, had: d.had + seconds, spent: { ...d.spent, [part]: d.spent[part] + seconds } });

function nextSlot(d: TvDirector): TvDirector {
  const slot = (d.slot + 1) % LOOP.length;
  // Older loops count for less, so a quiet hour isn't paid back with an hour of shots.
  const fade = slot === 0 ? 0.6 : 1, spent = { shots: d.spent.shots * fade, board: d.spent.board * fade, stat: d.spent.stat * fade };
  if (LOOP[slot] !== "shots") return { slot, had: 0, target: d.target, spent };
  if (slot !== 0) return { slot, had: 0, target: d.target, spent };
  const owed = SHOTS_SHARE * (spent.shots + spent.board + spent.stat) - spent.shots;
  return { slot, had: 0, target: PART_SECONDS.shots + Math.max(-20, Math.min(20, owed / 2)), spent };
}

/** What is on next. `limit` = how many shots to play at most. Without shots or a stat ready, that part is passed over. */
export function nextPart(d: TvDirector, ready: { shots: boolean; stat: boolean }): { director: TvDirector; part: TvPart; limit: number } {
  let now = d;
  for (let i = 0; i <= LOOP.length; i++) {
    const part = LOOP[now.slot], left = now.target - now.had;
    if (part === "shots" ? ready.shots && (now.had === 0 || left > SHOT_SECONDS) : now.had === 0 && (part === "board" || ready.stat)) {
      return { director: now, part, limit: Math.max(1, Math.min(3, Math.round(left / SHOT_SECONDS))) };
    }
    now = nextSlot(now);
  }
  return { director: now, part: "board", limit: 1 };
}
