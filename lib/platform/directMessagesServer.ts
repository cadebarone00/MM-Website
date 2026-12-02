import "server-only";
import { createSupabaseServiceRoleClient } from "@/lib/supabase/server";
import { profilePhotoUrl } from "@/lib/profile/profilePhoto";
import type { DmBox, DmCounts, DmMessage, DmPerson, DmSummary, DmThread } from "./directMessages.ts";
import type { Result } from "./eventInvitesServer.ts";

/**
 * Messages (supabase/direct_messages.sql). `me` is always the signed-in profile id from the session; `other` is the
 * person the chat is with. "not_installed" = the SQL file hasn't been run in this database yet.
 */
async function rpc<T>(name: string, args: Record<string, unknown>): Promise<Result<T>> {
  const { data, error } = await createSupabaseServiceRoleClient().rpc(name, args);
  if (!error) return { ok: true, value: data as T };
  if (error.code === "PGRST202" || error.code === "42883" || error.code === "42P01" || error.code === "42703") return { ok: false, code: "not_installed" };
  if (error.code === "42501" || error.code === "22023") return { ok: false, code: "refused", message: error.message };
  console.error(`${name} failed:`, error.message);
  return { ok: false, code: "failed" };
}

type RawPerson = Omit<DmPerson, "photoUrl"> & { avatarPath?: string | null };
const person = ({ avatarPath, ...p }: RawPerson): DmPerson => ({ ...p, username: p.username ?? null, photoUrl: profilePhotoUrl(avatarPath ?? null) });
const map = <A, B>(result: Result<A>, f: (value: A) => B): Result<B> => result.ok ? { ok: true, value: f(result.value) } : result;

export async function listChats(me: string, box: DmBox): Promise<Result<DmSummary[]>> {
  const result = await rpc<(Omit<DmSummary, "other"> & { other: RawPerson })[]>("dm_list", { p_me: me, p_box: box });
  return map(result, (rows) => (rows ?? []).map((r) => ({ ...r, other: person(r.other) })));
}

export async function openChat(me: string, other: string, before: string | null): Promise<Result<DmThread | null>> {
  const result = await rpc<(Omit<DmThread, "other"> & { other: RawPerson }) | null>("dm_thread", { p_me: me, p_other: other, p_before: before });
  return map(result, (t) => t ? { ...t, other: person(t.other), messages: (t.messages ?? []) as DmMessage[] } : null);
}

export const sendMessage = (me: string, other: string, body: string) =>
  rpc<{ id: string; createdAt: string }>("dm_send", { p_me: me, p_to: other, p_body: body });
export const messageCounts = (me: string) => rpc<DmCounts>("dm_counts", { p_me: me });

const ACTION_RPC = { read: "dm_mark_read", accept: "dm_accept", delete: "dm_delete", block: "dm_block", unblock: "dm_unblock" } as const;
/** `upto` (read only): the newest message time the app showed, so later messages stay unread. */
export const chatAction = (me: string, other: string, action: keyof typeof ACTION_RPC, upto: string | null = null) =>
  rpc<null>(ACTION_RPC[action], action === "read" ? { p_me: me, p_other: other, p_upto: upto } : { p_me: me, p_other: other });

/** Settings → Blocked golfers. */
export async function blockedList(me: string): Promise<Result<DmPerson[]>> {
  return map(await rpc<RawPerson[]>("dm_blocked_list", { p_me: me }), (rows) => (rows ?? []).map(person));
}
export const reportMessage = (me: string, messageId: string, reason: string | null) =>
  rpc<null>("dm_report", { p_me: me, p_message: messageId, p_reason: reason });

/** /admin → Message reports (the database checks platform_role = 'admin'). */
export type DmReport = { id: string; text: string; reason: string | null; createdAt: string; resolvedAt: string | null; senderName: string; senderUsername: string | null; reporterName: string };
export const reportsList = (admin: string) => rpc<DmReport[]>("dm_reports_list", { p_admin: admin });
export const resolveReport = (admin: string, reportId: string) => rpc<null>("dm_report_resolve", { p_admin: admin, p_report: reportId });
