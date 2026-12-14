import "server-only";
import { createSupabaseServiceRoleClient } from "@/lib/supabase/server";
import { roundChangedMessage, tripChannel } from "./tripLive.ts";

let warned = false;
const warnOnce = (what: unknown) => { if (!warned) { warned = true; console.error("Live signal failed:", what instanceof Error ? what.message : what); } };

/** Tells every open phone on the trip "round N changed" (Supabase Realtime broadcast). Fire-and-forget: never throws, never awaited. */
export function notifyRoundChanged(tripId: string, round: number): void {
  void (async () => {
    try {
      const client = createSupabaseServiceRoleClient();
      const channel = client.channel(tripChannel(tripId));
      const m = roundChangedMessage(round);
      try {
        const res = await channel.httpSend(m.event, m.payload);
        if (!res.success) warnOnce(`${res.status} ${res.error}`);
      } finally {
        await client.removeChannel(channel).catch(() => undefined);
      }
    } catch (error) { warnOnce(error); }
  })();
}

/** Same, when only the card's group is known (a submitted card): finds the group's round first. */
export function notifyGroupRoundChanged(tripId: string, groupId: string): void {
  void (async () => {
    try {
      const db = createSupabaseServiceRoleClient();
      const { data: group, error } = await db.from("scoring_groups").select("golf_trip_round_id").eq("id", groupId).maybeSingle();
      if (error) { warnOnce(error.message); return; }
      const roundId = (group as { golf_trip_round_id: string | null } | null)?.golf_trip_round_id;
      if (!roundId) return;
      const { data: round, error: roundError } = await db.from("golf_trip_rounds").select("round_number").eq("id", roundId).maybeSingle();
      if (roundError) { warnOnce(roundError.message); return; }
      const n = (round as { round_number: number } | null)?.round_number;
      if (n) notifyRoundChanged(tripId, n);
    } catch (error) { warnOnce(error); }
  })();
}
