import { isBirdieOrBetter } from "../golf/holeResult";
import { playerStats, type TripRound } from "./tripInsights";
import type { TvStat } from "./tvStats";

/**
 * Balata Live TV mode, stats side panel (owner 2026-12-14): little individual leaderboards, always the top 12 players,
 * shown two at a time (a "pair") that fade away for the next pair. Pure, no React. Each board is best first; a "Most ..."
 * board lists the players with the most of it.
 */
export type TvStatUnit = "toPar" | "pct" | "dec" | "count";
export interface TvStatBoard { id: string; title: string; unit: TvStatUnit; /** `value: null` = nothing to show yet (no rounds played): the name is listed with a dash. */
  rows: { name: string; value: number | null }[] }
export type TvStatPair = TvStatBoard[];

/** 12 = every player in the biggest event (The Maroon Masters); smaller events just leave blank room under the board. */
export const TV_STATS_TOP = 12;

/** "Cade Barone" -> "Cade B." so the names fit in a narrow panel. */
export function shortPlayerName(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return parts.length > 1 ? `${parts[0]} ${parts[parts.length - 1][0].toUpperCase()}.` : parts[0] ?? "Player";
}

/** Which board each pair shows, in the order they rotate. */
const PAIRS: { id: string; title: string; unit: TvStatUnit }[][] = [
  [{ id: "par3", title: "Par 3 scoring", unit: "toPar" }, { id: "par4", title: "Par 4 scoring", unit: "toPar" }],
  [{ id: "par5", title: "Par 5 scoring", unit: "toPar" }, { id: "birdies", title: "Birdies per round", unit: "dec" }],
  [{ id: "birdieTotal", title: "Birdie or better", unit: "count" }, { id: "parTotal", title: "Pars", unit: "count" }],
  [{ id: "scrambling", title: "Scrambling %", unit: "pct" }, { id: "doubleTotal", title: "Most double bogeys or worse", unit: "count" }],
  [{ id: "puttsPerGreen", title: "Putts per green", unit: "dec" }, { id: "threePuttTotal", title: "Most 3-putts or worse", unit: "count" }],
  [{ id: "fairways", title: "Fairways hit %", unit: "pct" }, { id: "gir", title: "Greens in regulation %", unit: "pct" }],
  [{ id: "bounceBack", title: "Bounce back %", unit: "pct" }, { id: "fallOff", title: "Fall off %", unit: "pct" }],
];

/**
 * All the pairs, always (owner 2026-12-14): before any round is played the boards still run, listing the event's `roster`
 * (the top 12 names) with a dash for each stat. Once players have numbers, they rank first and the roster fills any spots left (up to 12).
 */
export function tvStatPairs(rounds: TripRound[], nameOf: (id: string) => string, roster: string[] = []): TvStatPair[] {
  const boards = new Map<string, { name: string; value: number }[]>();
  // Ranked boards the Stats tab already computes (best first, with its minimum-sample rules).
  for (const stat of playerStats(rounds, nameOf)) boards.set(stat.id, stat.ranking);

  // New boards: counts across every saved round, and putts per green.
  const byPlayer = new Map<string, TripRound[]>();
  for (const round of rounds) byPlayer.set(round.profileId, [...(byPlayer.get(round.profileId) ?? []), round]);
  const counts: Record<"birdieTotal" | "parTotal" | "doubleTotal" | "threePuttTotal", { name: string; value: number }[]> = { birdieTotal: [], parTotal: [], doubleTotal: [], threePuttTotal: [] };
  const puttsPerGreen: { name: string; value: number }[] = [];
  for (const [profileId, list] of byPlayer) {
    const name = nameOf(profileId);
    const holes = list.flatMap((round) => round.holes);
    if (!holes.length) continue;
    const over = (hole: (typeof holes)[number]) => hole.strokes - hole.par;
    counts.birdieTotal.push({ name, value: holes.filter((h) => isBirdieOrBetter(over(h))).length });
    counts.parTotal.push({ name, value: holes.filter((h) => over(h) === 0).length });
    counts.doubleTotal.push({ name, value: holes.filter((h) => over(h) >= 2).length });
    const puttHoles = holes.filter((h) => h.putts !== null);
    if (puttHoles.length) {
      counts.threePuttTotal.push({ name, value: puttHoles.filter((h) => (h.putts ?? 0) >= 3).length });
      if (puttHoles.length >= 9) puttsPerGreen.push({ name, value: Math.round(puttHoles.reduce((sum, h) => sum + (h.putts ?? 0), 0) / puttHoles.length * 100) / 100 });
    }
  }
  const byName = (a: { name: string }, b: { name: string }) => a.name.localeCompare(b.name);
  boards.set("birdieTotal", counts.birdieTotal.sort((a, b) => b.value - a.value || byName(a, b)));
  boards.set("parTotal", counts.parTotal.sort((a, b) => b.value - a.value || byName(a, b)));
  boards.set("doubleTotal", counts.doubleTotal.sort((a, b) => b.value - a.value || byName(a, b)));
  boards.set("threePuttTotal", counts.threePuttTotal.sort((a, b) => b.value - a.value || byName(a, b)));
  boards.set("puttsPerGreen", puttsPerGreen.sort((a, b) => a.value - b.value || byName(a, b)));

  const rosterNames = roster.map(shortPlayerName);
  return PAIRS.map((pair) => pair.map((def): TvStatBoard => {
    const rows: { name: string; value: number | null }[] = (boards.get(def.id) ?? []).slice(0, TV_STATS_TOP);
    for (const name of rosterNames) if (rows.length < TV_STATS_TOP && !rows.some((row) => row.name === name)) rows.push({ name, value: null });
    return { ...def, rows };
  }));
}

/** How a board's number reads: +0.42 / 38% / 1.7 / 5. */
export function formatTvStat(unit: TvStatUnit, value: number | null): string {
  if (value === null) return "–";
  if (unit === "pct") return `${value}%`;
  if (unit === "count") return String(value);
  if (unit === "toPar") { const v = Math.round(value * 100) / 100; return v === 0 ? "E" : v > 0 ? `+${v.toFixed(2)}` : v.toFixed(2); }
  return value.toFixed(value >= 10 ? 1 : 2);
}

/** The same boards as single stats for the broadcast, each under its own title: only ones with at least two players' numbers. */
export function boardStats(stats: { players: { profileId: string; name: string }[]; rounds?: (TripRound & { roundNumber?: number })[] }): TvStat[] {
  const names = new Map(stats.players.map((p) => [p.profileId, p.name])), rounds = stats.rounds ?? [], number = rounds[0]?.roundNumber;
  return tvStatPairs(rounds, (id) => names.get(id) ?? "Player").flat().flatMap((b): TvStat[] => {
    const rows = b.rows.filter((r) => r.value !== null).slice(0, 8);
    return rows.length < 2 ? [] : [{ key: b.id, title: b.title.replace(/(^|[\s-])[a-z]/g, (c) => c.toUpperCase()), sub: number ? `Round ${number}` : "", rows: rows.map((r) => ({ name: r.name, value: formatTvStat(b.unit, r.value) })) }];
  });
}
