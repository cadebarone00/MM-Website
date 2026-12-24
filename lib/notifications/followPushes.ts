import "server-only";
import { createSupabaseServiceRoleClient } from "@/lib/supabase/server";
import { followPushPlan } from "@/lib/platform/liveFollows";
import { claimNotice, followerProfileIds } from "@/lib/platform/liveFollowsServer";
import { catalogEntry, type NotificationKind } from "./catalog.ts";
import { sendPush } from "./pushServer.ts";
import { inBackground } from "./background.ts";

/**
 * Balata Live followers' pushes (project_specs.md "Balata Live — Follow", owner 2026-12-16): a round started, a round final,
 * the trip final. Followers with an account only, never the trip's own members, never while the trip is Private, and
 * nothing at all until the owner approves the wording (catalog `approved`).
 */
const db = () => createSupabaseServiceRoleClient();
type FollowKind = Extract<NotificationKind, "followRoundStarted" | "followRoundFinal" | "followTripFinal">;

export async function notifyFollowers(tripId: string, kind: FollowKind, values: { Round?: number; Course?: string }, once: string) {
  const entry = catalogEntry(kind);
  if (!entry.approved) return;
  // Once per moment, whichever path gets there first (review fix 2026-12-16: Start all after a group's start, two groups at once).
  if (!await claimNotice({ kind: "trip", id: tripId }, once)) return;
  // The three look-ups run at the same time (owner 2026-12-24: follower pushes felt slow), not one after another.
  const [tripRow, followers, members] = await Promise.all([
    db().from("golf_trips").select("name, live_visibility").eq("id", tripId).maybeSingle(),
    followerProfileIds({ kind: "trip", id: tripId }),
    db().from("golf_trip_members").select("profile_id").eq("golf_trip_id", tripId).eq("invitation_status", "accepted"),
  ]);
  const t = tripRow.data as { name?: string; live_visibility?: string } | null;
  if (!t || t.live_visibility === "private") return;
  const memberIds = ((members.data ?? []) as { profile_id: string | null }[]).flatMap((m) => (m.profile_id ? [m.profile_id] : []));
  const to = followPushPlan(entry.approved, followers, memberIds);
  if (!to.length) return;
  await sendPush({ to, kind, values: { Trip: t.name ?? "A trip", "Trip ID": tripId, ...values }, groupId: tripId });
}

/** A round started (the organizer's Start all, or the first group): followers hear it once. */
export function pushFollowersRoundStarted(tripId: string, roundNumber: number) {
  inBackground(async () => {
    const { data } = await db().from("golf_trip_rounds").select("course_name").eq("golf_trip_id", tripId).eq("round_number", roundNumber).maybeSingle();
    await notifyFollowers(tripId, "followRoundStarted", { Round: roundNumber, Course: (data as { course_name?: string | null } | null)?.course_name ?? "the course" }, `round:${roundNumber}:started`);
  });
}

/** A group started: the round's first start (by any path) tells followers the round started; later ones change nothing. */
export function pushFollowersGroupStarted(tripId: string, groupId: string) {
  inBackground(async () => {
    // One read for the group and its round together (owner 2026-12-24: follower pushes felt slow).
    const { data: group } = await db().from("scoring_groups").select("started_at, golf_trip_rounds(round_number, course_name)").eq("id", groupId).maybeSingle();
    const g = group as { started_at: string | null; golf_trip_rounds: { round_number: number; course_name: string | null } | null } | null;
    if (!g?.started_at) return;
    const round = g.golf_trip_rounds;
    const r = round as { round_number: number; course_name: string | null } | null;
    if (r) await notifyFollowers(tripId, "followRoundStarted", { Round: r.round_number, Course: r.course_name ?? "the course" }, `round:${r.round_number}:started`);
  });
}

/** A round is final: followers hear it; the trip's last round also says the trip is final. */
export async function notifyFollowersRoundFinal(tripId: string, roundNumber: number, course: string) {
  await notifyFollowers(tripId, "followRoundFinal", { Round: roundNumber, Course: course }, `round:${roundNumber}:final`);
  const { data } = await db().from("golf_trip_rounds").select("round_number").eq("golf_trip_id", tripId).order("round_number", { ascending: false }).limit(1).maybeSingle();
  if ((data as { round_number?: number } | null)?.round_number === roundNumber) await notifyFollowers(tripId, "followTripFinal", {}, "trip:final");
}
