import "server-only";
import { createSupabaseServiceRoleClient } from "@/lib/supabase/server";
import { loadOddsSnapshot } from "@/lib/platform/predictOddsServer";
import { tripWallets } from "@/lib/platform/predictBookServer";
import { poolsFor } from "@/lib/platform/predictPools";
import { dayWinner, decidedFor, decidedPoolKey, msSinceMidnight } from "@/lib/platform/predictResults";
import { DEFAULT_TRIP_TIME_ZONE, isTimeZone, localNow } from "./reminders.ts";
import { sendPush } from "./pushServer.ts";
import { underCap } from "./predictCap.ts";
import { claim } from "./predictPushes.ts";

const PREFIX = "predict-decided:";

/**
 * #12 Biggest Winner of the Day (owner 2026-12-21, project_specs.md "Predict notifications, round 2"). Sent when the day
 * settles, not on a timer (owner 2026-12-24): the odds run that finds every round dated today finished calls this right
 * after it has claimed the day's decided bets (lib/notifications/predictResultsServer.ts), so a day whose last round ends
 * at 11 AM hears at about 11 AM. Once per trip per day: everyone hears who won the most coins on bets decided since the
 * trip's midnight (won - lost; owner call: wallets don't keep a start-of-day balance). Reads the `predict-decided` claims.
 * A day that never settles (a card never finished) sends nothing. Never throws; false when nothing was sent.
 */
export async function sendDayWinner(tripId: string, now = new Date()): Promise<boolean> {
  try {
    const db = createSupabaseServiceRoleClient();
    const found = await db.from("golf_trips").select("id, name, time_zone").eq("id", tripId).maybeSingle();
    if (found.error || !found.data) return false;
    const trip = found.data as { id: string; name: string; time_zone: string | null };
    const local = localNow(isTimeZone(trip.time_zone) ? trip.time_zone : DEFAULT_TRIP_TIME_ZONE, now);
    const since = now.getTime() - msSinceMidnight(local);
    if (!await claim(`predict-daywinner:${trip.id}:${local.slice(0, 10)}`)) return false;
    const prefix = `${PREFIX}${trip.id}:`;
    const { data, error } = await db.from("push_reminders_sent").select("key").like("key", `${prefix}%`)
      .gte("sent_at", new Date(since).toISOString()).limit(5000);
    if (error || !data?.length) return false;
    const keys = new Set((data as { key: string }[]).map(({ key }) => decidedPoolKey(key.slice(prefix.length))));
    const [snapshot, wallets] = await Promise.all([loadOddsSnapshot(trip.id).catch(() => null), tripWallets(trip.id)]);
    if (!snapshot || !wallets?.length) return false;
    const pools = new Map(snapshot.markets.flatMap(poolsFor).map((p) => [p.key, p]));
    const members = await db.from("golf_trip_members").select("profile_id, display_name, invitation_status, role").eq("golf_trip_id", trip.id);
    if (members.error) return false;
    const joined = ((members.data ?? []) as { profile_id: string | null; display_name: string; invitation_status: string | null; role: string | null }[])
      .filter((m) => m.profile_id && (m.invitation_status === "accepted" || m.role === "organizer"));
    // Only people still on the trip can win the day (someone who left would leave the day with no message at all).
    const onTrip = new Set(joined.map((m) => m.profile_id));
    // A bet the phone paid out before today isn't today's.
    const rows = wallets.filter((w) => onTrip.has(w.profileId)).map((w) => ({ profileId: w.profileId, profit: decidedFor(w.book, keys, pools)
      .filter((i) => !i.position.settled || i.position.settled.at >= since).reduce((s, i) => s + i.profit, 0) }));
    const winner = dayWinner(rows);
    if (!winner) return false;
    const name = joined.find((m) => m.profile_id === winner.profileId)?.display_name;
    if (!name) return false;
    const to = await underCap(joined.map((m) => m.profile_id!), claim, now);
    if (!to.length) return false;
    const result = await sendPush({ to, kind: "predictDayWinner", groupId: trip.id,
      values: { Player: name, Profit: Math.round(winner.profit).toLocaleString("en-US"), Trip: trip.name, "Trip ID": trip.id } });
    return result.status === "ok";
  } catch (e) {
    console.error("predict day winner failed:", e instanceof Error ? e.message : e);
    return false;
  }
}
