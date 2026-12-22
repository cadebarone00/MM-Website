import type { Market } from "./predictBets";
import { poolsFor } from "./predictPools";

/**
 * Win % under each name on the Indi leaderboard (owner 2026-12-21, project_specs.md "Indi leaderboard: win % under each
 * name"): each player's chance to win the trip's individual prize, from the server's saved odds. Pure (the phone reads it).
 * `want` = the board's Gross / Net: the market made that way ("@net" / "@gross") when the trip has both, else the trip's own.
 * Only the whole-trip bet (no Day / Session version). Empty when the trip has no such odds.
 */
export function winOddsByName(markets: Market[], want: "gross" | "net"): Map<string, number> {
  const trip = markets.filter((m) => m.bet === "individualWinner" && !m.span);
  const market = trip.find((m) => m.variant === want) ?? trip.find((m) => !m.variant);
  const pool = market ? poolsFor(market).find((p) => p.key.split(":")[0].split("@")[0] === "individualWinner") : undefined;
  return new Map(pool ? pool.outcomes.map((name, i) => [name, pool.chances[i] ?? 0] as const) : []);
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
export function teamProjected(markets: Market[]): [number, number] | null {
  const team = markets.find((m) => m.bet === "teamWinner" && !m.span && m.kind === "outcomes");
  const expected = team && team.kind === "outcomes" ? team.expected : undefined;
  return expected ? [Math.round(expected[0] * 2) / 2, Math.round(expected[1] * 2) / 2] : null;
}
