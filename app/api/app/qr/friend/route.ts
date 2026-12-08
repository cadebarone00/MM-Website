import { addFriendByQr, friendQrGolfer } from "@/lib/platform/qrInvitesServer";
import { FRIEND_QR_MESSAGES, handleFriendQrPost } from "@/lib/platform/qrFriendHandler";
import { qrWebUrl } from "@/lib/platform/qrLinks";
import { FRIEND_QR_TTL_MS, signFriendToken, verifyFriendToken } from "@/lib/profile/friendQrToken";
import { friendshipWith } from "@/lib/profile/friendRequestsServer";
import { json, signedInProfile, signedOut } from "@/lib/platform/eventInvitesRequest";
import { pushFriendRequestAcceptedFrom } from "@/lib/notifications/acceptPushes";

const secret = () => process.env.FRIEND_QR_SECRET || undefined;
const notConfigured = () => json({ ok: false, code: "not_configured", error: "Friend QR codes aren't switched on yet." }, 503);

/**
 * GET: my friend QR link (good for 5 minutes) + when it expires + my name (shown under the code).
 * GET ?token=: who that code belongs to (the card the scanner sees before Add friend) + where we stand.
 */
export async function GET(request: Request) {
  const me = await signedInProfile(request);
  if (!me) return signedOut();
  const key = secret();
  if (!key) return notConfigured();
  const token = new URL(request.url).searchParams.get("token");
  const now = Date.now();
  if (!token) {
    const mine = await friendQrGolfer(me);
    return json({ ok: true, url: qrWebUrl("friend", signFriendToken(me, now, key)), expiresAt: new Date(now + FRIEND_QR_TTL_MS).toISOString(), name: mine?.name ?? "" });
  }
  const checked = verifyFriendToken(token, now, key);
  if (!checked.ok) return json({ ok: false, code: checked.reason, error: FRIEND_QR_MESSAGES[checked.reason] }, 400);
  if (checked.profileId === me) return json({ ok: false, code: "self", error: FRIEND_QR_MESSAGES.self }, 400);
  const golfer = await friendQrGolfer(checked.profileId);
  if (!golfer) return json({ ok: false, code: "missing", error: FRIEND_QR_MESSAGES.missing }, 400);
  const { relation } = await friendshipWith(me, golfer.id);
  return json({ ok: true, golfer, relation });
}

/** POST { token }: friends right away (no request; showing the code is the yes). */
export async function POST(request: Request) {
  const me = await signedInProfile(request);
  if (!me) return signedOut();
  const result = await handleFriendQrPost({
    secret: secret(), now: Date.now(),
    alreadyFriends: async (a, b) => (await friendshipWith(a, b)).relation === "friends",
    add: addFriendByQr,
  }, me, await request.json().catch(() => null));
  if (result.newFriendOf) pushFriendRequestAcceptedFrom(me, result.newFriendOf);
  return json(result.body, result.status);
}
