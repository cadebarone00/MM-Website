import type { HoleBet, HoleBetRow } from "@/lib/platform/predictBets";

/** A player's next hole on the Hole Bets card. */
export interface NextHole { hole: HoleBet; row: HoleBetRow }

/** The card's three separate bets (owner 2026-12-29). */
export type HoleTab = "Fairway" | "Green" | "Score";
/** The holes a bet is on: Green the par 3s, Fairway the other ones, Score all of them. */
export const holesFor = (holes: HoleBet[], tab: HoleTab) => (tab === "Score" ? holes : holes.filter((h) => (h.par === 3) === (tab === "Green")));

const closed = (r: HoleBetRow) => !!r.locked || !!r.hitsDone || !!r.scoreDone;

/**
 * Hole Bets shows each player's next hole only (owner 2026-12-29): the first one coming up that's still open for betting.
 * Holes close in the order they're played, so it's the open hole right after a closed one, going round from 18 to 1 (a back
 * nine start). Nothing closed yet = the lowest hole. A player with no open hole left isn't listed.
 */
export function nextHoles(holes: HoleBet[]): NextHole[] {
  const list = holes.filter((h) => !h.held).sort((a, b) => a.hole - b.hole);
  const players = [...new Set(list.flatMap((h) => h.rows.map((r) => r.id)))];
  return players.flatMap((id) => {
    const mine = list.flatMap((hole) => { const row = hole.rows.find((r) => r.id === id); return row ? [{ hole, row }] : []; });
    const next = mine.find((x, i) => !closed(x.row) && closed(mine[(i + mine.length - 1) % mine.length].row)) ?? mine.find((x) => !closed(x.row));
    return next ? [next] : [];
  });
}

/** Every hole on offer, player by player, for the chart page. */
export function holesByPlayer(holes: HoleBet[]): { id: string; name: string; holes: NextHole[] }[] {
  const list = holes.filter((h) => !h.held).sort((a, b) => a.hole - b.hole), players = new Map<string, { id: string; name: string; holes: NextHole[] }>();
  for (const hole of list) for (const row of hole.rows) {
    const p = players.get(row.id) ?? { id: row.id, name: row.name, holes: [] };
    p.holes.push({ hole, row }); players.set(row.id, p);
  }
  return [...players.values()];
}

/** The card's rows: players grouped by their next hole, the hole most of them are on first, best chance first in each. */
export function nextByHole(next: NextHole[], chanceOf: (x: NextHole) => number): { hole: HoleBet; players: NextHole[] }[] {
  const groups = new Map<number, { hole: HoleBet; players: NextHole[] }>();
  for (const x of next) { const g = groups.get(x.hole.hole) ?? { hole: x.hole, players: [] }; g.players.push(x); groups.set(x.hole.hole, g); }
  return [...groups.values()].map((g) => ({ ...g, players: [...g.players].sort((a, b) => chanceOf(b) - chanceOf(a)) }))
    .sort((a, b) => b.players.length - a.players.length || a.hole.hole - b.hole.hole);
}
