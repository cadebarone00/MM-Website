import "server-only";
import { createSupabaseServiceRoleClient } from "@/lib/supabase/server";
import { loadOddsSnapshot } from "@/lib/platform/predictOddsServer";
import { tripWallets } from "@/lib/platform/predictBookServer";
import { poolsFor } from "@/lib/platform/predictPools";
import { dayWinner, decidedFor, decidedPoolKey } from "@/lib/platform/predictResults";
import { DEFAULT_TRIP_TIME_ZONE, isTimeZone, localNow } from "./reminders.ts";
import { sendPush } from "./pushServer.ts";
import { underCap } from "./predictCap.ts";
import { claim } from "./predictPushes.ts";

/** At 9 PM "today" = decided in the last 21 hours (since midnight). */
const DAY_MS = 21 * 3_600_000;
const PREFIX = "predict-decided:";
const UUID = 36;

/**
 * #12 Biggest Winner of the Day (owner 2026-12-21, project_specs.md "Predict notifications, round 2"): on the 5-minute
 * reminders timer, at 9 PM trip time (21:00–21:14), once per trip per day, everyone hears who won the most coins on bets
 * decided today (won − lost; owner call: wallets don't keep a start-of-day balance). Reads only trips with a pool decided
 * in the last 21 hours (the `predict-decided` claims, lib/notifications/predictResultsServer.ts). Never throws; 0 when
 * nothing to do.
 */
export async function sendDayWinners(now: Date): Promise<number> {
  try {
    const db = createSupabaseServiceRoleClient(), since = now.getTime() - DAY_MS;
    const { data, error } = await db.from("push_reminders_sent").select("key").like("key", `${PREFIX}%`)
      .gte("sent_at", new Date(since).toISOString()).limit(5000);
    if (error || !data?.length) return 0;
    const decided = new Map<string, Set<string>>();
    for (const { key } of data as { key: string }[]) {
      const rest = key.slice(PREFIX.length), trip = rest.slice(0, UUID), pool = rest.slice(UUID + 1);
      if (rest[UUID] !== ":" || !pool) continue;
      decided.set(trip, (decided.get(trip) ?? new Set()).add(decidedPoolKey(pool)));
    }
    if (!decided.size) return 0;
    const trips = await db.from("golf_trips").select("id, name, time_zone").in("id", [...decided.keys()]);
    if (trips.error) return 0;
    let sent = 0;
    for (const trip of (trips.data ?? []) as { id: string; name: string; time_zone: string | null }[]) {
      const local = localNow(isTimeZone(trip.time_zone) ? trip.time_zone : DEFAULT_TRIP_TIME_ZONE, now), time = local.slice(11);
      if (time < "21:00" || time > "21:14") continue;
      if (!await claim(`predict-daywinner:${trip.id}:${local.slice(0, 10)}`)) continue;
      const [snapshot, wallets] = await Promise.all([loadOddsSnapshot(trip.id).catch(() => null), tripWallets(trip.id)]);
      if (!snapshot || !wallets?.length) continue;
      const pools = new Map(snapshot.markets.flatMap(poolsFor).map((p) => [p.key, p]));
      const keys = decided.get(trip.id)!;
      // A bet the phone paid out before today isn't today's (its pool was first claimed today only because Part 3 shipped).
      const members = await db.from("golf_trip_members").select("profile_id, display_name, invitation_status, role").eq("golf_trip_id", trip.id);
      if (members.error) continue;
      const joined = ((members.data ?? []) as { profile_id: string | null; display_name: string; invitation_status: string | null; role: string | null }[])
        .filter((m) => m.profile_id && (m.invitation_status === "accepted" || m.role === "organizer"));
      // Only people still on the trip can win the day (someone who left would leave the day with no message at all).
      const onTrip = new Set(joined.map((m) => m.profile_id));
      const rows = wallets.filter((w) => onTrip.has(w.profileId)).map((w) => ({ profileId: w.profileId, profit: decidedFor(w.book, keys, pools)
        .filter((i) => !i.position.settled || i.position.settled.at >= since).reduce((s, i) => s + i.profit, 0) }));
      const winner = dayWinner(rows);
      if (!winner) continue;
      const name = joined.find((m) => m.profile_id === winner.profileId)?.display_name;
      if (!name) continue;
      const to = await underCap(joined.map((m) => m.profile_id!), claim, now);
      if (!to.length) continue;
      const result = await sendPush({ to, kind: "predictDayWinner", groupId: trip.id,
        values: { Player: name, Profit: Math.round(winner.profit).toLocaleString("en-US"), Trip: trip.name, "Trip ID": trip.id } });
      if (result.status === "ok") sent += 1;
    }
    return sent;
  } catch (e) {
    console.error("predict day winners failed:", e instanceof Error ? e.message : e);
    return 0;
  }
}
