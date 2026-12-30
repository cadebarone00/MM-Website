import type { Market } from "./predictBets";
import { poolsFor } from "./predictPools";

/**
 * Win % under each name on the Indi leaderboard (owner 2026-12-21, project_specs.md "Indi leaderboard: win % under each
 * name"): each player's chance to win the trip's individual prize, from the server's saved odds. Pure (the phone reads it).
 * `want` = the board's Gross / Net: the market made that way ("@net" / "@gross") when the trip has both, else the trip's own.
 * Only the whole-trip bet (no Day / Session version). Empty when the trip has no such odds.
 */
export function winOddsByName(markets: Market[], want: "gross" | "net"): Map<string, number> {
  return new Map([...winLinesByName(markets, want)].map(([name, line]) => [name, line.chance] as const));
}

/**
 * The same win %, as a Predict line (owner 2026-12-24: "that needs to be a predict line"): the chance plus which Predict
 * pick it is (`key` = the Individual Winner pool, `outcome` = that player in it), so tapping it opens that pick.
 */
export interface WinLine { chance: number; key: string; outcome: number }
export function winLinesByName(markets: Market[], want: "gross" | "net"): Map<string, WinLine> {
  const trip = markets.filter((m) => m.bet === "individualWinner" && !m.span);
  const market = trip.find((m) => m.variant === want) ?? trip.find((m) => !m.variant);
  const pool = market ? poolsFor(market).find((p) => p.key.split(":")[0].split("@")[0] === "individualWinner") : undefined;
  return new Map(pool ? pool.outcomes.map((name, i) => [name, { chance: pool.chances[i] ?? 0, key: pool.key, outcome: i }] as const) : []);
}

/** The line's words in Predict's own price style: "24% to win", or as a payout multiple "4.1× to win" (one decimal, like Predict). */
export function winLineLabel(chance: number, money: "price" | "multiple"): string {
  if (!(chance > 0)) return "";
  return money === "multiple" ? `${(1 / chance).toFixed(1)}× to win` : winOddsLabel(chance);
}

/**
 * The number alone, for the leaderboard's Predict line (owner 2026-12-30): "24%" (under 1% reads "<1%"), or "4.1×" as a
 * payout multiple. "" when there is no chance to show.
 */
export function winLineValue(chance: number, money: "price" | "multiple"): string {
  return winLineLabel(chance, money).replace(/ to win$/, "");
}

/** "24% to win"; under 1% reads "<1% to win" (never "0%" for someone still in it). */
export function winOddsLabel(chance: number): string {
  if (!(chance > 0)) return "";
  return chance < 0.005 ? "<1% to win" : `${Math.round(chance * 100)}% to win`;
}

/**
 * The team box's PROJECTED (owner 2026-12-21): each team's points when the whole competition is over, on average over the
 * server's simulated trips (Team Winner's `expected`, whole trip only), rounded to the nearest half point. Null without it
 * (Predict off, a strokes trip, or odds saved before model 9).
 */
/** `total` = the competition's total points (the box's TO WIN maths): the two numbers always add up to it (owner 2026-12-21:
 *  "19 and 14½ can't be right"), the first rounded to the half point and the second the rest. */
export function teamProjected(markets: Market[], total?: number | null): [number, number] | null {
  const team = markets.find((m) => m.bet === "teamWinner" && !m.span && m.kind === "outcomes");
  const expected = team && team.kind === "outcomes" ? team.expected : undefined;
  return expected ? roundProjection(expected, total) : null;
}

/** Two average point totals shown to the half point that still add up (to `total` when given, else to their own sum). */
export function roundProjection(expected: [number, number], total?: number | null): [number, number] {
  const sum = expected[0] + expected[1];
  const all = typeof total === "number" && total > 0 ? total : Math.round(sum * 2) / 2;
  const left = Math.round((sum > 0 ? expected[0] / sum : 0.5) * all * 2) / 2;
  return [left, all - left];
}
