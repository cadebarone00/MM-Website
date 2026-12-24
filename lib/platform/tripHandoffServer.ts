import "server-only";
import { createSupabaseServiceRoleClient } from "@/lib/supabase/server";
import { pushTripHandoff } from "@/lib/notifications/tripPushes";
import { handoffFailure, type TripHandoff } from "./tripHandoff";

/**
 * Penalty Area hand-off on the server (supabase/trip_handoff.sql, owner 2026-12-24). Who is acting always comes from the
 * session; the database checks every rule (organizer only, joined players only, still open).
 */
type Result = { ok: true; body: Record<string, unknown> } | { ok: false; status: number; error: string };
const fail = (error: { code?: string; message: string }): Result => ({ ok: false, ...handoffFailure(error) });

/**
 * The trip's request while it is still open (the asker still runs the trip, the player asked is still on it); null = none,
 * stale (so a box never sticks), or the SQL file not run yet.
 */
export async function readTripHandoff(tripId: string): Promise<TripHandoff | null> {
  const { data, error } = await createSupabaseServiceRoleClient().rpc("trip_handoff_open", { p_trip: tripId });
  if (error || !data) return null;
  const row = data as { fromProfile: string; fromName: string | null; toProfile: string; toName: string | null; leave: boolean };
  return { fromProfile: row.fromProfile, fromName: row.fromName ?? "A player", toProfile: row.toProfile, toName: row.toName ?? "A player", leave: row.leave };
}

export async function askTripHandoff(profileId: string, tripId: string, memberId: string, leave: boolean): Promise<Result> {
  const { data, error } = await createSupabaseServiceRoleClient().rpc("ask_trip_handoff", { p_profile: profileId, p_trip: tripId, p_member: memberId, p_leave: leave });
  if (error) return fail(error);
  const asked = data as { toProfile: string; toName: string };
  pushTripHandoff(tripId, profileId, asked.toProfile, "tripHandoffAsked");
  return { ok: true, body: { toName: asked.toName } };
}

export async function withdrawTripHandoff(profileId: string, tripId: string): Promise<Result> {
  const { error } = await createSupabaseServiceRoleClient().rpc("withdraw_trip_handoff", { p_profile: profileId, p_trip: tripId });
  return error ? fail(error) : { ok: true, body: {} };
}

export async function answerTripHandoff(profileId: string, tripId: string, accept: boolean): Promise<Result> {
  const { data, error } = await createSupabaseServiceRoleClient().rpc("answer_trip_handoff", { p_profile: profileId, p_trip: tripId, p_accept: accept });
  if (error) return fail(error);
  const answer = data as { fromProfile: string; leave: boolean; accepted: boolean; stale?: boolean };
  // Gone stale (they left, or the organizer changed): the database cleared it; nobody is told anything changed.
  if (answer.stale) return { ok: false, status: 409, error: "This request is no longer open." };
  pushTripHandoff(tripId, answer.fromProfile, profileId, answer.accepted ? "tripHandoffAccepted" : "tripHandoffDeclined");
  return { ok: true, body: { accepted: answer.accepted } };
}
