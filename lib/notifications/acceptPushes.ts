import "server-only";
import { createSupabaseServiceRoleClient } from "@/lib/supabase/server";
import type { EventKind } from "@/lib/platform/eventInvites";
import { sendPush } from "./pushServer.ts";
import { pushEventJoined } from "./eventPushes.ts";
import { inBackground } from "./background.ts";

/**
 * "Accepted" notifications (owner 2026-12-06): when someone accepts a friend request or an in-app invite (Trip, Tourney,
 * League, Play round), the person who sent it hears about it. Declines send nothing. Share-link joins send nothing (they go
 * through a separate messaging service). Fired without waiting: a failure never changes what the accepter sees.
 */
const db = () => createSupabaseServiceRoleClient();
const run = inBackground; // kept running until sent

type Who = { display_name?: string | null; username?: string | null };
async function profile(id: string): Promise<Who | null> {
  const { data } = await db().from("profiles").select("display_name, username").eq("id", id).maybeSingle();
  return data as Who | null;
}
const nameOf = (who: Who | null) => who?.display_name?.trim() || who?.username || "A golfer";

/** My friend request was accepted: the person who sent it. Opens the new friend's profile. */
export function pushFriendRequestAccepted(me: string, requestId: string) {
  run(async () => {
    const { data } = await db().from("profile_friend_requests").select("from_profile, to_profile, status").eq("id", requestId).maybeSingle();
    const row = data as { from_profile: string; to_profile: string; status: string } | null;
    if (!row || row.to_profile !== me || row.status !== "accepted") return;
    const who = await profile(me);
    await sendPush({ to: [row.from_profile], kind: "friendRequestAccepted", values: { Player: nameOf(who) },
      link: who?.username ? `/profile/${who.username}` : "/profile/friends" });
  });
}

/** I tapped "Add friend" on someone who'd already asked me, which accepts their request (send_friend_request returns
 *  "friends"). Only a request accepted just now notifies, so tapping on someone who's already a friend sends nothing. */
export function pushFriendRequestAcceptedFrom(me: string, requester: string) {
  run(async () => {
    const since = new Date(Date.now() - 60_000).toISOString();
    const { data } = await db().from("profile_friend_requests").select("id").eq("from_profile", requester).eq("to_profile", me).eq("status", "accepted").gte("responded_at", since).maybeSingle();
    if (data) pushFriendRequestAccepted(me, (data as { id: string }).id);
  });
}

/** One of my in-app invites was accepted (the Invites page / chat card): whoever sent it. */
export function pushEventInviteAccepted(me: string, kind: EventKind, inviteId: string) {
  run(async () => {
    if (kind === "trip") {
      const { data } = await db().from("golf_trip_members").select("golf_trip_id, invited_by").eq("id", inviteId).maybeSingle();
      const row = data as { golf_trip_id: string; invited_by: string | null } | null;
      if (row?.invited_by) await sendTripAccepted(me, row.invited_by, row.golf_trip_id);
      if (row) pushEventJoined("trip", row.golf_trip_id, me, row.invited_by); // the organizers, unless they sent it
      return;
    }
    const table = kind === "tourney" ? "code_tournament_invites" : "league_invites";
    const eventColumn = kind === "tourney" ? "tournament_id" : "league_id";
    const { data } = await db().from(table).select(`${eventColumn}, invited_by`).eq("id", inviteId).maybeSingle();
    const row = data as Record<string, string | null> | null;
    const eventId = row?.[eventColumn], inviter = row?.invited_by;
    if (eventId) pushEventJoined(kind, eventId, me, inviter ?? null); // the organizer, unless they sent it
    if (!eventId || !inviter || inviter === me) return;
    const [{ data: event }, who] = await Promise.all([
      db().from(kind === "tourney" ? "code_tournaments" : "leagues").select("name").eq("id", eventId).maybeSingle(),
      profile(me),
    ]);
    const name = (event as { name?: string } | null)?.name ?? (kind === "tourney" ? "your tourney" : "your league");
    await sendPush(kind === "tourney"
      ? { to: [inviter], kind: "tourneyInviteAccepted", values: { Player: nameOf(who), Tourney: name, "Tourney ID": eventId }, groupId: eventId }
      : { to: [inviter], kind: "leagueInviteAccepted", values: { Player: nameOf(who), League: name, "League ID": eventId }, groupId: eventId });
  });
}

/** A trip invite accepted from its invite screen (token link). "Accepted" only for a friend invite sent in the app (it
 *  names the person: invited_profile); a share-link or email invite doesn't. Either way the organizers hear "joined"
 *  (unless one of them already heard "accepted"). */
export function pushTripLinkInviteAccepted(me: string, tripId: string) {
  run(async () => {
    const { data } = await db().from("golf_trip_members").select("invited_by").eq("golf_trip_id", tripId).eq("profile_id", me).eq("invited_profile", me).maybeSingle();
    const inviter = (data as { invited_by: string | null } | null)?.invited_by ?? null;
    if (inviter) await sendTripAccepted(me, inviter, tripId);
    pushEventJoined("trip", tripId, me, inviter);
  });
}

async function sendTripAccepted(me: string, inviter: string, tripId: string) {
  if (inviter === me) return;
  const [{ data: trip }, who] = await Promise.all([db().from("golf_trips").select("name").eq("id", tripId).maybeSingle(), profile(me)]);
  await sendPush({ to: [inviter], kind: "tripInviteAccepted", values: { Player: nameOf(who), Trip: (trip as { name?: string } | null)?.name ?? "your trip", "Trip ID": tripId }, groupId: tripId });
}

/** I joined someone's Play round from their invite: the host. Opens the round. */
export function pushRoundInviteAccepted(me: string, roundId: string) {
  run(async () => {
    const { data } = await db().from("shared_rounds").select("host, setup").eq("id", roundId).maybeSingle();
    const row = data as { host: string; setup?: { course?: { name?: string } } } | null;
    if (!row || row.host === me) return;
    const who = await profile(me);
    await sendPush({ to: [row.host], kind: "roundInviteAccepted", values: { Player: nameOf(who), Course: row.setup?.course?.name || "your course", "Round ID": roundId } });
  });
}
