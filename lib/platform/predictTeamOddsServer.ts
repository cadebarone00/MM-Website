import "server-only";
import { createSupabaseServiceRoleClient } from "@/lib/supabase/server";
import { tripFlow } from "./predictBookServer";
import { liquidity, marketPrices } from "./predictMarket";
import { poolsFor } from "./predictPools";
import type { Market } from "./predictBets";

/**
 * Predict's Team Winner odds for the whole trip (owner 2026-12-08: "put the odds of the team winning from Predict onto
 * that percent bar", on My Trips and the trip board): the model's saved team odds moved by everyone's bets — the same
 * price Predict's Team Winner card shows. [team 1, tie, team 2]; null when there are none yet (or the column isn't added).
 * `players` = the trip's member places (the market's size, as the bets use).
 */
export async function predictTeamChances(tripId: string, players: number): Promise<[number, number, number] | null> {
  return (await predictTeamSaved(tripId, players))?.chances ?? null;
}

/** The same, plus `expected` (owner 2026-12-21): each team's average final points [team 1, team 2] (null = odds saved before it). */
export async function predictTeamSaved(tripId: string, players: number): Promise<{ chances: [number, number, number]; expected: [number, number] | null } | null> {
  const db = createSupabaseServiceRoleClient();
  const { data, error } = await db.from("golf_trip_predict_odds").select("team").eq("golf_trip_id", tripId).maybeSingle();
  let team = !error ? (data as { team?: { outcomes?: unknown; chances?: unknown; expected?: unknown } | null } | null)?.team : null;
  // Saved before Team Winner was kept on its own (owner 2026-12-09: "no change in the app"): take it from the saved odds
  // once and keep it, so the bars don't wait for someone to open Predict.
  if (!error && data && !team) {
    const { data: full } = await db.from("golf_trip_predict_odds").select("markets").eq("golf_trip_id", tripId).maybeSingle();
    const markets = ((full as { markets?: unknown } | null)?.markets ?? []) as Market[];
    const market = Array.isArray(markets) ? markets.find((m) => m.bet === "teamWinner" && !m.span && !m.variant) : undefined;
    const pool = market ? poolsFor(market)[0] : undefined;
    if (pool) {
      team = { outcomes: pool.outcomes, chances: pool.chances, ...(market?.kind === "outcomes" && market.expected ? { expected: market.expected } : {}) };
      await db.from("golf_trip_predict_odds").update({ team }).eq("golf_trip_id", tripId);
    }
  }
  if (!team || !Array.isArray(team.chances) || !Array.isArray(team.outcomes) || team.chances.length < 2) return null;
  const outcomes = team.outcomes as string[];
  const prices = marketPrices(team.chances as number[], (await tripFlow(tripId))["teamWinner"] ?? [], liquidity(Math.max(2, players)));
  const tie = outcomes.indexOf("Tie");
  const e = team.expected;
  const expected = Array.isArray(e) && e.length === 2 && e.every((n) => typeof n === "number" && Number.isFinite(n)) ? [e[0], e[1]] as [number, number] : null;
  return { chances: [prices[0] ?? 0, tie >= 0 ? prices[tie] ?? 0 : 0, prices[1] ?? 0], expected };
}
