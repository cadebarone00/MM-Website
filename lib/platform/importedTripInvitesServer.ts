import { randomBytes } from "node:crypto";
import { createSupabaseServiceRoleClient } from "@/lib/supabase/server";
import { pushPastTripInvite } from "@/lib/notifications/tripPushes";

/**
 * Import a trip → send everyone their spot straight away (owner 2026-12-19): every player picked from search (has an
 * account) and not invited yet gets the same invite the Lobby's Send button sends (chat card + notification), so it
 * waits on their Trips page. A player that fails is skipped; the Lobby can still send them by hand.
 */
type LobbyPlayer = { id: string; status: "me" | "joined" | "sent" | "open"; profileId: string | null };

export async function sendImportedTripInvites(profileId: string, tripId: string): Promise<number> {
  const db = createSupabaseServiceRoleClient();
  const { data, error } = await db.rpc("imported_trip_lobby", { p_profile: profileId, p_trip: tripId });
  if (error || !data) { console.error("imported_trip_lobby failed:", error?.message ?? "no lobby"); return 0; }
  const lobby = data as { year: number; players: LobbyPlayer[] };
  let sent = 0;
  for (const player of lobby.players) {
    if (player.status !== "open" || !player.profileId || player.profileId === profileId) continue;
    const token = randomBytes(24).toString("base64url");
    const link = await db.rpc("link_imported_trip_player", { p_profile: profileId, p_trip: tripId, p_member: player.id, p_user: player.profileId, p_token: token });
    if (link.error) { console.error("link_imported_trip_player failed:", link.error.message); continue; }
    pushPastTripInvite(tripId, profileId, player.profileId, token, lobby.year);
    sent += 1;
  }
  return sent;
}
