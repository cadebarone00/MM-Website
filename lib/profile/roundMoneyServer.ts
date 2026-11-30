import "server-only";
import { createSupabaseServiceRoleClient } from "@/lib/supabase/server";

/** One round's game $ for Profile → Stats P&L (supabase/round_game_money.sql). Only ever sent to its owner. */
export type RoundMoney = { roundKey: string; datePlayed: string; game: string; money: number };

/** My game $ by round, newest first. Empty when the table isn't there yet or the lookup fails (never throws). */
export async function myRoundMoney(profileId: string): Promise<RoundMoney[]> {
  try {
    const { data, error } = await createSupabaseServiceRoleClient().from("round_game_money")
      .select("round_key, date_played, game, money").eq("profile_id", profileId).order("date_played", { ascending: false }).limit(500);
    if (error) return [];
    return ((data ?? []) as { round_key: string; date_played: string; game: string; money: number | string }[])
      .map((r) => ({ roundKey: r.round_key, datePlayed: r.date_played, game: r.game, money: Number(r.money) }));
  } catch { return []; }
}
