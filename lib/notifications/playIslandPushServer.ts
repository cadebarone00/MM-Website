import "server-only";
import { createSupabaseServiceRoleClient } from "@/lib/supabase/server";
import { getSharedRound } from "@/lib/platform/sharedRoundsServer";
import { inBackground } from "./background";
import { isBundleId } from "./apnsLiveActivity";
import { apnsReady, sendIslandPushes } from "./apnsServer";
import { liveActivityState, type LiveActivityState } from "./liveActivityState";
import { playLiveRound } from "./playLiveRound";

const db = () => createSupabaseServiceRoleClient();
type Row = { token: string; profile_id: string; round_id: string; bundle_id: string; last_state: LiveActivityState; ended: boolean };

/** Refresh after an authorized save; failures never affect scoring. Cron retries outstanding updates. */
export function pushPlayIslands(roundId: string, force = false) {
  if (apnsReady()) inBackground(() => sendPlayIslands(roundId, new Date(), force));
}
export async function sendPlayIslands(roundId: string, now = new Date(), force = false): Promise<number> {
  if (!apnsReady()) return 0;
  const result = await db().from("play_live_activity_tokens").select("token, profile_id, round_id, bundle_id, last_state, ended").eq("round_id", roundId).eq("ended", false);
  if (result.error) { console.error("Play Live Activity tokens:", result.error.message); return 0; }
  let sent = 0;
  for (const row of (result.data ?? []) as Row[]) {
    if (!isBundleId(row.bundle_id)) continue;
    const shared = await getSharedRound(row.profile_id, roundId);
    if (!shared.ok) continue; // A database failure must not end a still-live activity.
    const mine = shared.value ? playLiveRound(shared.value, row.profile_id, now, true) : null;
    const state = mine ? liveActivityState(mine.activity, mine.nowLocal) : row.last_state;
    const ended = !mine || mine.activity.state === "final";
    if (!state || (!ended && !force && JSON.stringify(state) === JSON.stringify(row.last_state))) continue;
    const message = ended ? { event: "end" as const, state, dismissAt: new Date(now.getTime() + 60 * 60000) } : { event: "update" as const, state };
    const [answer] = await sendIslandPushes([{ token: row.token, bundleId: row.bundle_id, message, bigMoment: ended }], now);
    if (answer?.outcome === "forget") await db().from("play_live_activity_tokens").delete().eq("token", row.token);
    else if (answer?.outcome === "sent") { await db().from("play_live_activity_tokens").update({ last_state: state, ended }).eq("token", row.token); sent++; }
  }
  return sent;
}

/** Retry active activities and remove stale update addresses. */
export async function refreshPlayIslands(now = new Date()): Promise<number> {
  if (!apnsReady()) return 0;
  await db().from("play_live_activity_tokens").delete().lt("last_seen_at", new Date(now.getTime() - 3 * 86400000).toISOString());
  const { data, error } = await db().from("play_live_activity_tokens").select("round_id").eq("ended", false);
  if (error) return 0;
  let sent = 0;
  for (const id of new Set(((data ?? []) as { round_id: string }[]).map(r => r.round_id))) sent += await sendPlayIslands(id, now);
  return sent;
}
