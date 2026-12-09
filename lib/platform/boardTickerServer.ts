import "server-only";
import { createSupabaseServiceRoleClient } from "@/lib/supabase/server";
import { buildTickerFeed, type TickerFeed } from "./boardTicker.ts";
import { friendRoundAudience } from "./liveRoundsServer.ts";
import { getMyPlayerRounds } from "./playerRoundsServer.ts";
import { profileHistoryFromJson } from "./playerRoundsRows.ts";

/**
 * The Play tab ticker's server read (project_specs.md "Board ticker"): my newest round + friends' newest round from the
 * last 15 days. Friends' rounds only come through list_profile_rounds with me as the viewer, so their privacy setting is
 * decided by the database, and blocked people (either way) are never looked at. Reads never throw.
 */
export async function boardTickerFeed(viewerId: string, today: string): Promise<TickerFeed> {
  const db = createSupabaseServiceRoleClient();
  return buildTickerFeed({
    myRounds: async () => { const mine = await getMyPlayerRounds(viewerId); return mine.status === "ok" ? mine.rounds : []; },
    friends: () => friendRoundAudience(viewerId),
    recentlyPlayed: async (ids, since) => {
      const { data, error } = await db.from("player_rounds").select("profile_id, date_played").in("profile_id", ids)
        .gte("date_played", since).eq("removed_from_profile", false).order("date_played", { ascending: false }).limit(500);
      if (error) return [];
      return [...new Set(((data ?? []) as { profile_id: string }[]).map((row) => row.profile_id))];
    },
    names: async (ids) => {
      const { data, error } = await db.from("profiles").select("id, display_name, username").in("id", ids).is("deleted_at", null);
      if (error) return new Map();
      return new Map(((data ?? []) as { id: string; display_name: string | null; username: string | null }[]).map((p) => [p.id, p.display_name?.trim() || p.username || "Golfer"]));
    },
    roundsISee: async (friendId) => {
      const { data, error } = await db.rpc("list_profile_rounds", { p_viewer: viewerId, p_owner: friendId });
      return error ? [] : profileHistoryFromJson(data);
    },
  }, today);
}
