import "server-only";
import { createSupabaseServiceRoleClient } from "@/lib/supabase/server";
import { buildDailyBoard, type DailyRow } from "./dailyBoard.ts";
import { friendRoundAudience } from "./liveRoundsServer.ts";
import { getMyPlayerRounds } from "./playerRoundsServer.ts";
import { profileHistoryFromJson } from "./playerRoundsRows.ts";

/**
 * The Play tab board's Daily Leaderboard (project_specs.md "Home board = Daily Leaderboard + Coming Up", owner 2026-12-13):
 * my rounds + my friends' rounds from `today`. Friends' rounds only come through list_profile_rounds with me as the viewer,
 * so their privacy setting is decided by the database (same as the ticker), and blocked people are never looked at.
 */
export async function dailyBoard(viewerId: string, today: string): Promise<DailyRow[]> {
  const db = createSupabaseServiceRoleClient();
  const names = async (ids: string[]) => {
    const { data, error } = await db.from("profiles").select("id, display_name, username").in("id", ids).is("deleted_at", null);
    if (error) return new Map<string, string>();
    return new Map(((data ?? []) as { id: string; display_name: string | null; username: string | null }[]).map((p) => [p.id, p.display_name?.trim() || p.username || "Golfer"]));
  };
  return buildDailyBoard({
    myRounds: async () => { const mine = await getMyPlayerRounds(viewerId); return mine.status === "ok" ? mine.rounds : []; },
    myName: async () => (await names([viewerId])).get(viewerId) ?? "You",
    friends: () => friendRoundAudience(viewerId),
    playedOn: async (ids, day) => {
      const { data, error } = await db.from("player_rounds").select("profile_id").in("profile_id", ids).eq("date_played", day).eq("removed_from_profile", false).limit(500);
      if (error) return [];
      return [...new Set(((data ?? []) as { profile_id: string }[]).map((row) => row.profile_id))];
    },
    names,
    roundsISee: async (friendId) => {
      const { data, error } = await db.rpc("list_profile_rounds", { p_viewer: viewerId, p_owner: friendId });
      return error ? [] : profileHistoryFromJson(data);
    },
  }, today);
}
