import "server-only";
import { createSupabaseServiceRoleClient } from "@/lib/supabase/server";
import { scheduledPlayReminders, type ScheduledPlayMember } from "./scheduledPlayReminders.ts";
import { sendPush } from "./pushServer.ts";
import { isBundleId } from "./apnsLiveActivity.ts";
import { apnsReady, sendIslandPushes } from "./apnsServer.ts";
import { liveActivityAttributes, liveActivityState } from "./liveActivityState.ts";
import { scheduledPlayActivity } from "./playLiveRound.ts";
import { DEFAULT_TRIP_TIME_ZONE, isTimeZone } from "./reminders.ts";

/** Five-minute scheduler: only open scheduled lobbies and active members, one claim per person and tee time. */
export async function sendScheduledPlayReminders(now: Date): Promise<number> {
  const db = createSupabaseServiceRoleClient();
  const end = new Date(now.getTime() + 35 * 60_000).toISOString();
  let sent = 0;
  for (let from = 0; ; from += 200) {
    const result = await db.from("play_round_lobbies").select("id,host,scheduled_at,setup,status,time_zone").eq("status", "open").gt("scheduled_at", now.toISOString()).lte("scheduled_at", end).order("scheduled_at").order("id").range(from, from + 199);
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
        // Play's Starting Round (Round Moments Step 3): the 30-minute reminder also pops the Live Activity up, app closed.
        if (item.kind === "player" && item.minutes === 30) await popUpStarting(item.profileId, { id: lobby.id, course: form?.course?.name ?? "", scheduledAt: lobby.scheduled_at, timeZone: (lobby as { time_zone?: string | null }).time_zone ?? null }, now);
        if (push.status === "ok") sent += push.sent;
        else await db.from("push_reminders_sent").delete().eq("key", item.key);
      }
    }
    if (lobbies.length < 200) break;
  }
  return sent;
}

/** Pop up the scheduled Play round's Starting Round card on the player's phones (their "start" push addresses). Never throws. */
async function popUpStarting(profileId: string, lobby: { id: string; course: string; scheduledAt: string; timeZone: string | null }, now: Date): Promise<void> {
  try {
    if (!apnsReady()) return;
    const zone = isTimeZone(lobby.timeZone) ? lobby.timeZone : DEFAULT_TRIP_TIME_ZONE;
    const mine = scheduledPlayActivity({ ...lobby, timeZone: zone }, "", now);
    if (!mine) return;
    const tokens = await createSupabaseServiceRoleClient().from("live_activity_tokens").select("token, bundle_id").eq("profile_id", profileId).eq("kind", "start");
    if (tokens.error) return;
    const state = liveActivityState(mine.activity, mine.nowLocal);
    const attributes = liveActivityAttributes(mine.activity);
    const alert = { title: "Play Round", body: `${mine.activity.course || "Your round"} tees off soon` };
    await sendIslandPushes(((tokens.data ?? []) as { token: string; bundle_id: string }[]).filter((t) => isBundleId(t.bundle_id))
      .map((t) => ({ token: t.token, bundleId: t.bundle_id as never, bigMoment: true, message: { event: "start" as const, state, attributes, alert } })), now);
  } catch (error) {
    console.error("Play Live Activity pop-up failed:", error instanceof Error ? error.message : error);
  }
}
