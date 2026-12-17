import "server-only";
import { createSupabaseServiceRoleClient } from "@/lib/supabase/server";
import { predictSignalMessage, roundChangedMessage, tripChannel, type TripChangeSignal } from "./tripLive.ts";
import { sendLiveSignal } from "./liveSignalServer.ts";

let warned = false;
const warnOnce = (what: unknown) => { if (!warned) { warned = true; console.error("Live signal failed:", what instanceof Error ? what.message : what); } };

/** Tells every open phone on the trip "round N changed" (Supabase Realtime broadcast). Fire-and-forget: never throws, never awaited. */
export function notifyRoundChanged(tripId: string, round: number): void {
  send(tripId, roundChangedMessage(round));
}

/** Tells every open Predict on the trip to look again: "odds" = new odds saved, "market" = a bet placed or sold. Fire-and-forget. */
export function notifyPredictChanged(tripId: string, event: "odds" | "market"): void {
  send(tripId, predictSignalMessage(event));
}

function send(tripId: string, m: { event: string; payload: object }): void {
  sendLiveSignal(tripChannel(tripId), m.event, m.payload);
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

/** Tells every open phone on the trip to look again at one part of it (see TripChangeSignal). Fire-and-forget. */
export function notifyTripChanged(tripId: string, event: TripChangeSignal): void {
  sendLiveSignal(tripChannel(tripId), event, {});
}

/**
 * Wraps a trip route's save handler (POST / PATCH / PUT / DELETE): after any successful reply, phones on the trip hear
 * `event` and look again (docs/architecture/scaling.md). A failed reply sends nothing.
 */
export function signalsTrip<R extends Request, C extends { params: Promise<{ tripId: string }> }, T extends Response | undefined>(event: TripChangeSignal, handler: (request: R, context: C) => Promise<T>) {
  return async (request: R, context: C): Promise<T> => {
    const response = await handler(request, context);
    if (response?.ok) {
      try { notifyTripChanged((await context.params).tripId, event); } catch { /* a signal never fails the save */ }
    }
    return response;
  };
}
