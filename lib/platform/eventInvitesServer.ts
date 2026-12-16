import "server-only";
import { randomBytes } from "node:crypto";
import { createSupabaseServiceRoleClient } from "@/lib/supabase/server";
import { pushEventInvite } from "@/lib/notifications/eventInvitePushes";
import { profilePhotoUrl } from "@/lib/profile/profilePhoto";
import type { EventInvite, EventKind, FriendInviteList, InviteFriend } from "./eventInvites.ts";

/**
 * Friend invites (supabase/event_friend_invites.sql). `me` is always the signed-in profile id from the session, never a
 * value from the request body. "not_installed" = the SQL file hasn't been run in this database yet.
 */
export type Result<T> = { ok: true; value: T } | { ok: false; code: "not_installed" | "refused" | "failed"; message?: string };

async function rpc<T>(name: string, args: Record<string, unknown>): Promise<Result<T>> {
  const { data, error } = await createSupabaseServiceRoleClient().rpc(name, args);
  if (!error) return { ok: true, value: data as T };
  if (error.code === "PGRST202" || error.code === "42883" || error.code === "42P01" || error.code === "42703") return { ok: false, code: "not_installed" };
  // 42501 = not allowed, 22023 = bad request: the message is written for players.
  if (error.code === "42501" || error.code === "22023") return { ok: false, code: "refused", message: error.message };
  console.error(`${name} failed:`, error.message);
  return { ok: false, code: "failed" };
}

type ListRow = Omit<FriendInviteList, "friends"> & { friends: (Omit<InviteFriend, "photoUrl"> & { avatarPath: string | null })[] };

/** The picker list, with each friend's photo as a URL (the database keeps the storage path). */
export async function friendInviteList(me: string, kind: EventKind, id: string): Promise<Result<FriendInviteList | null>> {
  const result = await rpc<ListRow | null>("friend_invite_list", { p_profile: me, p_kind: kind, p_id: id });
  if (!result.ok || !result.value) return result as Result<null>;
  const { friends, ...rest } = result.value;
  return { ok: true, value: { ...rest, friends: (friends ?? []).map(({ avatarPath, ...f }) => ({ ...f, photoUrl: profilePhotoUrl(avatarPath) })) } };
}
export const setPlayersCanInvite = (me: string, kind: EventKind, id: string, on: boolean) =>
  rpc<boolean>("set_players_can_invite", { p_profile: me, p_kind: kind, p_id: id, p_on: on });
export const tripPlayersCanInvite = (me: string, id: string) =>
  rpc<boolean>("trip_players_can_invite", { p_profile: me, p_trip: id });
export const myEventInvites = (me: string) => rpc<EventInvite[]>("my_event_invites", { p_profile: me });
export const answerEventInvite = (me: string, kind: EventKind, inviteId: string, accept: boolean, handicap: number | null) =>
  rpc<string | null>("answer_event_invite", { p_profile: me, p_kind: kind, p_invite: inviteId, p_accept: accept, p_handicap: handicap });

/** Sends the invite, then the friend's notification. Trips get an invite-link secret, like every trip invite. */
/** Sending again resends the same invite as a new chat card; at most 5 sends to one friend in 30 minutes (supabase/invites_cleanup.sql). */
export async function inviteFriend(me: string, kind: EventKind, id: string, friend: string): Promise<Result<{ inviteId: string; retryAt?: string | null }>> {
  const token = kind === "trip" ? randomBytes(24).toString("base64url") : null;
  const result = await rpc<{ inviteId: string; retryAt?: string | null }>("invite_friend", { p_profile: me, p_kind: kind, p_id: id, p_friend: friend, p_token: token });
  if (result.ok) pushEventInvite(kind, id, me, friend, token);
  return result;
}
