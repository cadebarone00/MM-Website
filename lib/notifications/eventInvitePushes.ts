import "server-only";
import { createSupabaseServiceRoleClient } from "@/lib/supabase/server";
import type { EventKind } from "@/lib/platform/eventInvites";
import { pushTripInviteTo } from "./tripPushes.ts";
import { sendPush } from "./pushServer.ts";
import { inBackground } from "./background.ts";

/**
 * Friend invites (project_specs.md "Invite friends …", approved 2026-12-01): the friend gets a phone notification right
 * after the invite saved. Fired without waiting; a failure never changes what the inviter sees. Trips use the trip
 * invite they already had (opens Accept / Decline); Tourneys and Leagues open the chat with the inviter (the card).
 */
export function pushEventInvite(kind: EventKind, eventId: string, inviterId: string, inviteeId: string, tripToken: string | null) {
  if (kind === "trip") {
    if (tripToken) pushTripInviteTo(eventId, inviterId, inviteeId, tripToken);
    return;
  }
  inBackground(async () => {
    const db = createSupabaseServiceRoleClient();
    const [{ data: who }, { data: event }] = await Promise.all([
      db.from("profiles").select("display_name").eq("id", inviterId).maybeSingle(),
      db.from(kind === "tourney" ? "code_tournaments" : "leagues").select("name").eq("id", eventId).maybeSingle(),
    ]);
    const player = (who as { display_name?: string | null } | null)?.display_name?.trim() || "Someone";
    const name = (event as { name?: string } | null)?.name ?? (kind === "tourney" ? "a tourney" : "a league");
    await sendPush(kind === "tourney"
      ? { to: [inviteeId], kind: "tourneyInvited", values: { Player: player, Tourney: name, "Profile ID": inviterId }, groupId: eventId }
      : { to: [inviteeId], kind: "leagueInvited", values: { Player: player, League: name, "Profile ID": inviterId }, groupId: eventId });
  });
}
