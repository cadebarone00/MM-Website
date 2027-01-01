import type { TvBoardData } from "./liveTv.ts";
import { ranked } from "./liveTvFromWatch.ts";
import { shotKey, type LiveShots } from "./liveShots.ts";

/**
 * The putt drops, then the leaderboard moves (owner 2026-12-31). While finished holes wait to be shown the TV keeps its
 * old board; as each one is seen, that player alone gets their newest score and place. Everyone whose hole hasn't been
 * shown keeps the old one, so nothing is given away. Pure.
 */
export function stillHidden(shots: LiveShots | null, played: ReadonlySet<string>, seen: ReadonlySet<string>): Set<string> {
  return new Set((shots?.holes ?? []).filter((h) => { const last = h.shots.length - 1, key = shotKey(h, last); return h.shots[last]?.holed === true && h.fresh.includes(last) && !played.has(key) && !seen.has(key); }).map((h) => h.name));
}

const playersOf = (m: { left: string; right: string; leftPlayers?: string; rightPlayers?: string }) => [m.leftPlayers ?? m.left, m.rightPlayers ?? m.right].flatMap((side) => side.split(/ \/ |, /));

/** `old` = the board on screen, `newest` = the real scores now, `names` = whose finished hole has just been seen. */
export function revealed(old: TvBoardData, newest: TvBoardData, names: ReadonlySet<string>, hidden: ReadonlySet<string>): TvBoardData {
  const show = new Set([...names].filter((n) => !hidden.has(n)));
  if (!show.size || old.roundLabel !== newest.roundLabel) return old;
  const rows = old.individual?.map((r) => (show.has(r.name) ? newest.individual?.find((n) => n.name === r.name) ?? r : r));
  const matches = old.match?.matches.map((m) => {
    const players = playersOf(m), now = newest.match?.matches.find((n) => n.number === m.number && n.left === m.left && n.right === m.right);
    return now && players.some((p) => show.has(p)) && !players.some((p) => hidden.has(p)) ? now : m;
  });
  return { ...old, individual: rows ? ranked(rows, old.phase === "before", old.stableford) : old.individual, match: old.match && matches ? { ...old.match, matches } : old.match };
}
