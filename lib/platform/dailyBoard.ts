import { tickerRound, toParLabel } from "./boardTicker.ts";
import { isBoardDay, type BoardEventChoice } from "./boardEvent.ts";
import type { PlayerRoundHole } from "./playerRounds.ts";

/**
 * The Play tab video board's Daily Leaderboard + Coming Up pages (project_specs.md "Home board = Daily Leaderboard +
 * Coming Up", owner 2026-12-13). Pure: the server, the app and the simulator all use it.
 */

/** One round posted today, as the board shows it. `par` null = a total-only round (no card), so no +/-. */
export type DailyRound = { key: string; name: string; me: boolean; total: number; par: number | null };
/** One row: `1  Collin Ross  76  +4`. */
export type DailyRow = { place: string; name: string; total: number; toPar: string; me: boolean };

/**
 * Ranked by +/- (lowest on top, owner: 9-hole rounds count too), ties share a place ("T2"). Total-only rounds have no +/-,
 * so they go at the bottom, by total, with "—".
 */
export function dailyRows(rounds: DailyRound[]): DailyRow[] {
  const diff = (r: DailyRound) => (r.par === null ? null : r.total - r.par);
  const sorted = [...rounds].sort((a, b) => {
    const da = diff(a), db = diff(b);
    if (da === null || db === null) return da === null && db === null ? a.total - b.total : da === null ? 1 : -1;
    return da - db || a.name.localeCompare(b.name);
  });
  return sorted.map((round) => {
    const d = diff(round);
    const same = sorted.filter((r) => diff(r) === d && (d !== null || r.total === round.total));
    const position = sorted.findIndex((r) => diff(r) === d && (d !== null || r.total === round.total)) + 1;
    return {
      place: `${same.length > 1 ? "T" : ""}${position}`, name: round.name, total: round.total,
      toPar: round.par === null ? "—" : toParLabel(round.total, round.par), me: round.me,
    };
  });
}

type SavedRound = { datePlayed: string; course: { name: string }; holesPlayed: 9 | 18; holes: PlayerRoundHole[]; total: number; removedFromProfile?: boolean };

/** Reads the server gives buildDailyBoard (each may fail: a failed read just leaves those rounds out). */
export type DailyLoaders = {
  myRounds: () => Promise<SavedRound[]>;
  myName: () => Promise<string>;
  friends: () => Promise<string[]>;
  /** Which of these people saved a round on `day` (their privacy is checked after, by roundsISee). */
  playedOn: (ids: string[], day: string) => Promise<string[]>;
  names: (ids: string[]) => Promise<Map<string, string>>;
  /** The friend's rounds I'm allowed to see (their privacy setting decides). */
  roundsISee: (friendId: string) => Promise<SavedRound[]>;
};

/** At most this many friends are looked up per day (one database read each). */
export const MAX_DAILY_FRIENDS = 40;

/** Today's rounds by me + my friends. Every round counts (someone who played twice shows twice). */
export async function buildDailyBoard(loaders: DailyLoaders, today: string): Promise<DailyRow[]> {
  if (!isBoardDay(today)) return [];
  const toDaily = (r: SavedRound, key: string, name: string, me: boolean): DailyRound => {
    const t = tickerRound(r);
    return { key, name, me, total: t.total, par: t.par };
  };
  const [mine, friendIds] = await Promise.all([loaders.myRounds().catch(() => []), loaders.friends().catch(() => [])]);
  const myToday = mine.filter((r) => r.datePlayed === today && !r.removedFromProfile);
  const myName = myToday.length ? await loaders.myName().catch(() => "You") : "You";
  const rounds: DailyRound[] = myToday.map((r) => toDaily(r, "me", myName, true));
  const allowed = new Set(friendIds);
  const played = friendIds.length ? (await loaders.playedOn(friendIds, today).catch(() => [])).filter((id) => allowed.has(id)).slice(0, MAX_DAILY_FRIENDS) : [];
  if (played.length) {
    const names = await loaders.names(played).catch(() => new Map<string, string>());
    const seen = await Promise.all(played.map(async (id) => (await loaders.roundsISee(id).catch(() => [])).filter((r) => r.datePlayed === today).map((r) => toDaily(r, id, names.get(id) ?? "Golfer", false))));
    rounds.push(...seen.flat());
  }
  return dailyRows(rounds);
}

/** How many days before it starts an event joins the board's rotation (owner 2026-12-13). */
export const COMING_UP_DAYS: Record<BoardEventChoice["kind"], number> = { league: 2, tourney: 4, trip: 7, legacy: 7 };

/** The Coming Up page for the board's event: only an upcoming one inside its window. "Starts tomorrow" / "Starts in 5 days". */
export function comingUp(event: BoardEventChoice | null, today: string): { name: string; when: string } | null {
  if (!event || event.phase !== "upcoming" || !isBoardDay(today) || !isBoardDay(event.start)) return null;
  const days = Math.round((Date.parse(`${event.start}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`)) / 86400000);
  if (days < 0 || days > COMING_UP_DAYS[event.kind]) return null;
  return { name: event.name, when: days === 0 ? "Starts today" : days === 1 ? "Starts tomorrow" : `Starts in ${days} days` };
}

/**
 * The Daily Leaderboard's slow scroll (owner 2026-12-13): rows that don't fit → hold 5 s at the top, scroll slowly to the
 * bottom, hold 5 s, then the board moves on. Fits → the normal page time. The page and the board's page timer both read this.
 */
export const DAILY_ROW_H = 22;
/** Rows that fit under the title + column names on the 128-pt screen. */
export const DAILY_VISIBLE_ROWS = 4;
export const DAILY_HOLD_MS = 5000;
/** Points per second: slow enough to read each name. */
export const DAILY_SCROLL_SPEED = 11;
export function dailyScroll(rowCount: number, pageMs: number): { distance: number; scrollMs: number; totalMs: number } {
  const distance = Math.max(0, rowCount - DAILY_VISIBLE_ROWS) * DAILY_ROW_H;
  if (!distance) return { distance: 0, scrollMs: 0, totalMs: pageMs };
  const scrollMs = Math.round((distance / DAILY_SCROLL_SPEED) * 1000);
  return { distance, scrollMs, totalMs: DAILY_HOLD_MS + scrollMs + DAILY_HOLD_MS };
}
