import "server-only";
import { createSupabaseServiceRoleClient } from "@/lib/supabase/server";
import { profilePhotoUrl } from "@/lib/profile/profilePhoto";
import { newJoinCode } from "./golfTripJoinLinks.ts";
import type { Result } from "./eventInvitesServer.ts";
import type { AddByQr } from "./qrFriendHandler.ts";
import type { EventQrKind, InvitableEvent } from "./qrLinks.ts";

/** QR Invites (supabase/qr_invites.sql). `me` is always the signed-in profile id from the session. */
async function rpc<T>(name: string, args: Record<string, unknown>): Promise<Result<T>> {
  const { data, error } = await createSupabaseServiceRoleClient().rpc(name, args);
  if (!error) return { ok: true, value: data as T };
  if (error.code === "PGRST202" || error.code === "42883" || error.code === "42P01" || error.code === "42703") return { ok: false, code: "not_installed" };
  if (error.code === "42501" || error.code === "22023") return { ok: false, code: "refused", message: error.message };
  console.error(`${name} failed:`, error.message);
  return { ok: false, code: "failed" };
}

export const myInvitableEvents = (me: string) => rpc<InvitableEvent[]>("my_invitable_events", { p_profile: me });
export const eventInviteLink = (me: string, kind: EventQrKind, id: string) =>
  rpc<string>("event_invite_link", { p_profile: me, p_kind: kind, p_id: id, p_new_key: newJoinCode() });
export const addFriendByQr = (scanner: string, owner: string) => rpc<AddByQr>("add_friend_by_qr", { p_scanner: scanner, p_owner: owner });

/** Name of the event the QR is for (shown under the code). */
export async function eventName(kind: EventQrKind, id: string): Promise<string | null> {
  const db = createSupabaseServiceRoleClient();
  if (kind === "round") {
    const { data } = await db.from("shared_rounds").select("setup").eq("id", id).maybeSingle();
    return ((data?.setup as { course?: { name?: string } } | null)?.course?.name ?? "").trim() || "Play round";
  }
  const table = kind === "trip" ? "golf_trips" : kind === "tourney" ? "code_tournaments" : "leagues";
  const { data } = await db.from(table).select("name").eq("id", id).maybeSingle();
  return (data?.name as string | undefined) ?? null;
}

/** The card a scanner sees before Add friend. */
export async function friendQrGolfer(id: string): Promise<{ id: string; name: string; username: string | null; photoUrl: string | null } | null> {
  const db = createSupabaseServiceRoleClient();
  let row = await db.from("profiles").select("id, display_name, username, avatar_path, deleted_at").eq("id", id).maybeSingle();
  if (row.error) row = await db.from("profiles").select("id, display_name, username, deleted_at").eq("id", id).maybeSingle() as typeof row;
  const r = row.data as { id: string; display_name: string | null; username: string | null; avatar_path?: string | null; deleted_at?: string | null } | null;
  if (!r || r.deleted_at || !r.display_name) return null;
  return { id: r.id, name: r.display_name, username: r.username, photoUrl: profilePhotoUrl(r.avatar_path ?? null) };
}
