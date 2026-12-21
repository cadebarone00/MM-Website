import "server-only";
import { createSupabaseServiceRoleClient } from "@/lib/supabase/server";
import { againstSummary } from "@/lib/platform/predictBetPushes";
import { sendPush } from "./pushServer.ts";
import { underCap } from "./predictCap.ts";
import { claim } from "./predictPushes.ts";

/**
 * Bets Against You, grouped (owner 2026-12-21, project_specs.md "Predict notifications, round 2" #4): on the 5-minute
 * reminders timer, claim every 15-minute window that has closed (supabase/golf_trip_predict_against_windows.sql) and send
 * each player ONE message covering every pick against them in it. The claim is atomic, so two timers can't both send one.
 * Never throws; 0 when the table isn't there yet.
 */
type WindowRow = { golf_trip_id: string; profile_id: string; trip_name: string; picks: unknown };
type Pick = { bettor: string; words: string; coins: number; bet?: string; outcome?: number };

const asPicks = (raw: unknown): Pick[] => (Array.isArray(raw) ? raw : []).flatMap((p) => {
  const r = p as Record<string, unknown> | null;
  if (!r || typeof r.bettor !== "string" || typeof r.words !== "string" || !Number.isFinite(Number(r.coins))) return [];
  return [{ bettor: r.bettor, words: r.words, coins: Number(r.coins), ...(typeof r.bet === "string" && Number.isInteger(r.outcome) ? { bet: r.bet, outcome: r.outcome as number } : {}) }];
});

export async function sendAgainstSummaries(now: Date): Promise<number> {
  try {
    const { data, error } = await createSupabaseServiceRoleClient().rpc("claim_predict_against_windows");
    if (error) {
      if (!["PGRST202", "42883", "42P01", "PGRST205"].includes(error.code ?? "")) console.error("predict against windows claim failed:", error.message);
      return 0;
    }
    let sent = 0;
    for (const row of (data ?? []) as WindowRow[]) {
      const picks = asPicks(row.picks);
      if (!picks.length) continue;
      const to = await underCap([row.profile_id], claim, now);
      if (!to.length) continue;
      const { title, body } = againstSummary(picks);
      // The tap opens the newest pick against them in Predict (owner 2026-12-21); a window from before picks carried their
      // bet opens the trip.
      const newest = [...picks].reverse().find((p) => p.bet);
      const result = await sendPush({ to, kind: "predictAgainst", groupId: row.golf_trip_id,
        values: { Title: title, Body: body, Trip: row.trip_name, "Trip ID": row.golf_trip_id, ...(newest ? { Bet: newest.bet!, Outcome: newest.outcome! } : {}) },
        ...(newest ? {} : { link: `/golf-trips/${row.golf_trip_id}` }) });
      if (result.status === "ok") sent += 1;
    }
    return sent;
  } catch (e) {
    console.error("predict against summaries failed:", e instanceof Error ? e.message : e);
    return 0;
  }
}
