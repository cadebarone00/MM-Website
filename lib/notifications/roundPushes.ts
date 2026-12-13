import "server-only";
import { createSupabaseServiceRoleClient } from "@/lib/supabase/server";
import { sendPush } from "./pushServer.ts";
import { inBackground } from "./background.ts";

/**
 * Play round invite notification (owner 2026-11-30: invites sent no notification). Sent after the invite saved, without
 * waiting (a failure never changes what the host sees), to each invited account (never the host). Tapping it opens
 * the Invites page (Join / Decline).
 */
const db = () => createSupabaseServiceRoleClient();

export function pushRoundInvites(hostId: string, inviteeIds: string[], courseName: string) {
  inBackground(() => sendRoundInvites(hostId, inviteeIds, courseName));
}

/** The same, waited on (for a caller already running in the background). */
export async function sendRoundInvites(hostId: string, inviteeIds: string[], courseName: string): Promise<void> {
  const to = [...new Set(inviteeIds)].filter((id) => id && id !== hostId);
  if (!to.length) return;
  const { data } = await db().from("profiles").select("display_name").eq("id", hostId).maybeSingle();
  const player = (data as { display_name?: string | null } | null)?.display_name?.trim() || "A golfer";
  await sendPush({ to, kind: "roundInvite", values: { Player: player, Course: courseName || "their course" }, link: "/invites" });
}

/** The round's course name, for an invite sent after the round started. */
export async function roundCourseName(roundId: string): Promise<string> {
  const { data } = await db().from("shared_rounds").select("setup").eq("id", roundId).maybeSingle();
  return ((data as { setup?: { course?: { name?: string } } } | null)?.setup?.course?.name) ?? "";
}

/** A successful pre-start acceptance informs only the lobby host. */
export function pushLobbyAccepted(lobbyId: string, playerId: string) {
  inBackground(async () => {
    const [lobby, player] = await Promise.all([
      db().from("play_round_lobbies").select("host,setup").eq("id", lobbyId).maybeSingle(),
      db().from("profiles").select("display_name").eq("id", playerId).maybeSingle(),
    ]);
    if (lobby.error || player.error || !lobby.data?.host || lobby.data.host === playerId) return;
    const setup = lobby.data.setup as { form?: { course?: { name?: string } } } | null;
    await sendPush({ to: [lobby.data.host], kind: "roundInviteAccepted", values: { Player: player.data?.display_name?.trim() || "A golfer", Course: setup?.form?.course?.name || "your course" }, link: `/rounds/new?lobbyId=${lobbyId}` });
  });
}
