import "server-only";
import { createSupabaseServiceRoleClient } from "@/lib/supabase/server";
import { scheduledPlayReminders, type ScheduledPlayMember } from "./scheduledPlayReminders.ts";
import { sendPush } from "./pushServer.ts";

/** Five-minute scheduler: only open scheduled lobbies and active members, one claim per person and tee time. */
export async function sendScheduledPlayReminders(now: Date): Promise<number> {
  const db = createSupabaseServiceRoleClient();
  const end = new Date(now.getTime() + 35 * 60_000).toISOString();
  let sent = 0;
  for (let from = 0; ; from += 200) {
    const result = await db.from("play_round_lobbies").select("id,host,scheduled_at,setup,status").eq("status", "open").gt("scheduled_at", now.toISOString()).lte("scheduled_at", end).order("scheduled_at").order("id").range(from, from + 199);
    if (result.error) throw new Error(`Scheduled Play reminders: ${result.error.code ?? "database error"}`);
    const lobbies = result.data ?? [];
    for (const lobby of lobbies) {
      if (!lobby.scheduled_at) continue;
      const participants = await db.from("play_round_lobby_players").select("profile_id,status").eq("lobby_id", lobby.id).in("status", ["invited", "joined"]);
      if (participants.error) continue;
      const members = (participants.data ?? []).map(p => ({ profileId: p.profile_id, status: p.status })) as ScheduledPlayMember[];
      const due = scheduledPlayReminders(lobby.id, lobby.host, lobby.scheduled_at, members, now);
      const form = (lobby.setup as { form?: { course?: { name?: string } } } | null)?.form;
      for (const item of due) {
        const claim = await db.from("push_reminders_sent").insert({ key: item.key });
        if (claim.error) continue;
        // Recheck the current tee time and membership before sending after a competing update.
        const current = await db.from("play_round_lobbies").select("status,scheduled_at").eq("id", lobby.id).maybeSingle();
        if (current.error || current.data?.status !== "open" || current.data.scheduled_at !== lobby.scheduled_at) { await db.from("push_reminders_sent").delete().eq("key", item.key); continue; }
        if (item.profileId !== lobby.host) {
          const membership = await db.from("play_round_lobby_players").select("status").eq("lobby_id", lobby.id).eq("profile_id", item.profileId).maybeSingle();
          if (membership.error || membership.data?.status !== (item.kind === "invite" ? "invited" : "joined")) { await db.from("push_reminders_sent").delete().eq("key", item.key); continue; }
        }
        const push = await sendPush({ to: [item.profileId], kind: item.kind === "invite" ? "playInviteReminder" : "playTeeReminder", values: { Course: form?.course?.name || "your course", Minutes: item.minutes }, link: item.profileId === lobby.host ? `/rounds/new?lobbyId=${lobby.id}` : "/invites" });
        if (push.status === "ok") sent += push.sent;
        else await db.from("push_reminders_sent").delete().eq("key", item.key);
      }
    }
    if (lobbies.length < 200) break;
  }
  return sent;
}
