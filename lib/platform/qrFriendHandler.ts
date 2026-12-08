import { verifyFriendToken } from "../profile/friendQrToken.ts";

/** What add_friend_by_qr (supabase/qr_invites.sql) says. */
export type AddByQr = "friends" | "self" | "blocked" | "missing";
type Result<T> = { ok: true; value: T } | { ok: false; code: "not_installed" | "refused" | "failed"; message?: string };

export interface FriendQrDeps {
  secret: string | undefined;
  now: number;
  alreadyFriends: (me: string, other: string) => Promise<boolean>;
  add: (scanner: string, owner: string) => Promise<Result<AddByQr>>;
}

export const FRIEND_QR_MESSAGES = {
  expired: "This code expired. Ask them to show it again.",
  invalid: "That isn't a Balata code.",
  self: "That's your own code.",
  blocked: "You can't add this golfer.",
  missing: "That golfer isn't on Balata anymore.",
} as const;

type Reply = { status: number; body: Record<string, unknown>; newFriendOf?: string };
const fail = (status: number, code: string, error: string): Reply => ({ status, body: { ok: false, code, error } });

/** POST /api/app/qr/friend { token }: scanning someone's friend QR → friends right away (spec 2026-12-08 QR Invites). */
export async function handleFriendQrPost(deps: FriendQrDeps, me: string, body: unknown): Promise<Reply> {
  if (!deps.secret) return fail(503, "not_configured", "Friend QR codes aren't switched on yet.");
  const token = typeof (body as { token?: unknown } | null)?.token === "string" ? (body as { token: string }).token : null;
  if (!token) return fail(400, "invalid", FRIEND_QR_MESSAGES.invalid);
  const checked = verifyFriendToken(token, deps.now, deps.secret);
  if (!checked.ok) return fail(400, checked.reason, FRIEND_QR_MESSAGES[checked.reason]);
  const owner = checked.profileId;
  const wasFriends = owner !== me && await deps.alreadyFriends(me, owner);
  const added = await deps.add(me, owner);
  if (!added.ok) return added.code === "not_installed" ? fail(503, "not_installed", "Friend QR codes aren't switched on yet.") : fail(500, "failed", "Something went wrong. Try again.");
  if (added.value !== "friends") return fail(400, added.value, FRIEND_QR_MESSAGES[added.value]);
  return { status: 200, body: { ok: true, relation: "friends", profileId: owner }, ...(wasFriends ? {} : { newFriendOf: owner }) };
}
