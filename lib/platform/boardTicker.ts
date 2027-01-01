import type { PlayerRoundHole } from "./playerRounds.ts";
import { statsFor } from "./stats/count.ts";
import { cardFromHoles } from "./stats/readers.ts";

/**
 * The Play tab video board's ticker when there's no Trip / Tourney / League round going on (project_specs.md "Board
 * ticker = your golf + your friends' recent rounds", owner 2026-12-08): MY PREVIOUS ROUND, then a few friends' recent
 * rounds, picked at random but never too old, then it starts again with a fresh shuffle. No dots or symbols between
 * fields (owner). Pure: the app, the server and the simulator all use it.
 */

/** Your round only shows if it's this recent. */
export const MY_ROUND_DAYS = 60;
/** Friends only count if they played this recently (their newest round). */
export const FRIEND_ROUND_DAYS = 14;
/** Friends per loop, at most. */
export const FRIENDS_PER_LOOP = 5;
/** Between the fields of one item (owner: no dots). */
export const FIELD_GAP = "  ";

/** What one ticker item needs from a round (no hole-by-hole, no ids). */
export type TickerRound = {
  date: string; course: string; holes: 9 | 18; total: number;
  /** null = a total-only round (no card), so no to-par. */
  par: number | null;
  /** Hit / tracked; null = not tracked. */
  fwy: { hit: number; of: number } | null;
  grn: { hit: number; of: number } | null;
  /** Total putts, only when every hole has them. */
  putts: number | null;
};
/** `key` = who it is (dedupes a friend); `name` = how they're shown. */
export type TickerFriendRound = TickerRound & { key: string; name: string };
export type TickerFeed = { me: TickerRound | null; friends: TickerFriendRound[] };

export const EMPTY_TICKER_FEED: TickerFeed = { me: null, friends: [] };

/** A saved round → the ticker's view of it (stats only from what was tracked). */
export function tickerRound(round: { datePlayed: string; course: { name: string }; holesPlayed: 9 | 18; holes: PlayerRoundHole[]; total: number }): TickerRound {
  const holes = round.holes;
  const full = holes.length > 0 && holes.length === round.holesPlayed;
  // Fairways, greens and putts are the Stats truth's numbers for this one round (owner 2026-12-30).
  const stats = statsFor([cardFromHoles("ticker", "player", holes, true, { size: round.holesPlayed })]);
  return {
    date: round.datePlayed, course: round.course.name.trim(), holes: round.holesPlayed, total: round.total,
    par: full ? holes.reduce((sum, h) => sum + h.par, 0) : null,
    fwy: stats.fairways ? { hit: stats.fairways.hit, of: stats.fairways.holes } : null,
    grn: stats.greens ? { hit: stats.greens.hit, of: stats.greens.holes } : null,
    putts: full && stats.putts && stats.putts.holes === holes.length ? stats.putts.total : null,
  };
}

const MONTHS = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
/** "2026-12-08" → "DEC 8". */
export function tickerDate(day: string): string {
  const [, month, date] = day.split("-").map(Number);
  return month >= 1 && month <= 12 && date ? `${MONTHS[month - 1]} ${date}` : "";
}

/** 84 vs par 72 → "+12"; even → "E"; under → "−2". */
export function toParLabel(total: number, par: number): string {
  const diff = total - par;
  return diff === 0 ? "E" : diff > 0 ? `+${diff}` : `−${-diff}`;
}

const pct = (s: { hit: number; of: number }) => `${Math.round((s.hit / s.of) * 100)}%`;

/** One ticker item: `MY PREVIOUS ROUND  DEC 6  BALATA GC  84 (+12)  FWY 68%  GRN 45%  PUTTS 31`. */
export function tickerLine(label: string, r: TickerRound): string {
  return [
    label, tickerDate(r.date), r.course, r.holes === 9 ? "9 HOLES" : null,
    r.par === null ? String(r.total) : `${r.total} (${toParLabel(r.total, r.par)})`,
    r.fwy && `FWY ${pct(r.fwy)}`, r.grn && `GRN ${pct(r.grn)}`, r.putts !== null && `PUTTS ${r.putts}`,
  ].filter((part): part is string => !!part).join(FIELD_GAP).toUpperCase();
}

/** Whole days from `from` to `to` (both "YYYY-MM-DD"). */
export function daysBetween(from: string, to: string): number {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000);
}

/** Not older than `days`; a day ahead is let through (time zones). */
const recent = (date: string, today: string, days: number) => { const ago = daysBetween(date, today); return Number.isFinite(ago) && ago >= -1 && ago <= days; };

/**
 * One pass of the ticker: my previous round (if within 60 days), then up to 5 friends who played in the last 14 days,
 * newer rounds more likely to be picked, no friend twice. `today` = the phone's local "YYYY-MM-DD"; `rand` in [0, 1).
 */
export function tickerLoop(feed: TickerFeed, today: string, rand: () => number): string[] {
  const items: string[] = [];
  if (feed.me && recent(feed.me.date, today, MY_ROUND_DAYS)) items.push(tickerLine("My Previous Round", feed.me));
  // Newest round per friend, recent ones only.
  const newest = new Map<string, TickerFriendRound>();
  for (const f of feed.friends) {
    if (!recent(f.date, today, FRIEND_ROUND_DAYS)) continue;
    const had = newest.get(f.key);
    if (!had || f.date > had.date) newest.set(f.key, f);
  }
  // Weighted pick without repeats: a round from today weighs 15, one from 14 days ago weighs 1.
  const pool = [...newest.values()].map((f) => ({ f, weight: FRIEND_ROUND_DAYS + 1 - Math.max(0, daysBetween(f.date, today)) }));
  for (let n = 0; n < FRIENDS_PER_LOOP && pool.length; n++) {
    let roll = rand() * pool.reduce((sum, p) => sum + p.weight, 0);
    let index = pool.findIndex((p) => (roll -= p.weight) < 0);
    if (index < 0) index = pool.length - 1;
    const [picked] = pool.splice(index, 1);
    items.push(tickerLine(picked.f.name, picked.f));
  }
  return items;
}

/** A repeatable random number source (each loop gets its own seed, so a new shuffle). */
export function seededRandom(seed: number): () => number {
  let s = (seed * 2654435761 + 1) >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** What the server read needs, passed in (so the privacy rule can be tested without a database). */
export type TickerLoaders = {
  /** My rounds, newest first or not; removed ones are skipped. */
  myRounds: () => Promise<{ datePlayed: string; course: { name: string }; holesPlayed: 9 | 18; holes: PlayerRoundHole[]; total: number; removedFromProfile?: boolean }[]>;
  /** My friends, minus anyone blocked either way. */
  friends: () => Promise<string[]>;
  /** Of these friends, who has any round since `since` (newest first) — a cheap first cut, not the privacy check. */
  recentlyPlayed: (friendIds: string[], since: string) => Promise<string[]>;
  /** Display names. */
  names: (ids: string[]) => Promise<Map<string, string>>;
  /** A friend's rounds AS I MAY SEE THEM (the database's privacy check, list_profile_rounds). */
  roundsISee: (friendId: string) => Promise<{ datePlayed: string; course: { name: string }; holesPlayed: 9 | 18; holes: PlayerRoundHole[]; total: number }[]>;
};

/** At most this many friends get looked up per read. */
export const MAX_FRIENDS_LOOKED_UP = 20;

/** The server read's reply: my newest round + friends' newest visible round from the last 15 days (the phone trims to 14). */
export async function buildTickerFeed(loaders: TickerLoaders, today: string): Promise<TickerFeed> {
  const since = new Date(Date.parse(`${today}T00:00:00Z`) - (FRIEND_ROUND_DAYS + 1) * 86_400_000).toISOString().slice(0, 10);
  const [mine, friendIds] = await Promise.all([loaders.myRounds().catch(() => []), loaders.friends().catch(() => [])]);
  const myNewest = mine.filter((r) => !r.removedFromProfile).sort((a, b) => b.datePlayed.localeCompare(a.datePlayed))[0];
  if (!friendIds.length) return { me: myNewest ? tickerRound(myNewest) : null, friends: [] };
  const allowed = new Set(friendIds);
  const candidates = (await loaders.recentlyPlayed(friendIds, since).catch(() => [])).filter((id) => allowed.has(id)).slice(0, MAX_FRIENDS_LOOKED_UP);
  const names = candidates.length ? await loaders.names(candidates).catch(() => new Map<string, string>()) : new Map<string, string>();
  const friends = (await Promise.all(candidates.map(async (id): Promise<TickerFriendRound | null> => {
    const seen = (await loaders.roundsISee(id).catch(() => [])).filter((r) => r.datePlayed >= since).sort((a, b) => b.datePlayed.localeCompare(a.datePlayed))[0];
    return seen ? { ...tickerRound(seen), key: id, name: names.get(id) || "Golfer" } : null;
  }))).filter((f): f is TickerFriendRound => !!f);
  return { me: myNewest ? tickerRound(myNewest) : null, friends };
}
