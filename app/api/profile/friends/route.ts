import { NextResponse } from "next/server";
import { getCurrentProfile } from "@/lib/profile/currentProfile";
import { friendRequestCount, myFriendRequests, removeFriend, respondFriendRequest, sendFriendRequest } from "@/lib/profile/friendRequestsServer";
import { pushFriendRequestAccepted, pushFriendRequestAcceptedFrom } from "@/lib/notifications/acceptPushes";

const uuid = (v: unknown): v is string => typeof v === "string" && /^[0-9a-f-]{36}$/i.test(v);

/** GET: how many friend requests are waiting on me (the red badge). 0 when signed out.
 *  GET ?requests=1: those requests themselves (the profile search bar shows them before you type). */
export async function GET(request: Request) {
  const current = await getCurrentProfile();
  if (new URL(request.url).searchParams.get("requests") === "1") {
    if (current.status !== "ok") return NextResponse.json({ ok: false, code: "signed_out" }, { status: 401 });
    const requests = await myFriendRequests(current.profile.profileId);
    return requests.ok ? NextResponse.json({ ok: true, incoming: requests.value.incoming }, { headers: { "Cache-Control": "private, no-store" } })
      : NextResponse.json({ ok: false, message: requests.message }, { status: requests.code === "not_installed" ? 503 : 500 });
  }
  const count = current.status === "ok" ? await friendRequestCount(current.profile.profileId) : 0;
  return NextResponse.json({ ok: true, count }, { headers: { "Cache-Control": "private, no-store" } });
}

/**
 * POST { to } asks that golfer to be friends · { request, accept } answers a request sent to me · { remove } stops being
 * friends with that golfer (request friends only). Signed-in profiles only.
 */
export async function POST(request: Request) {
  const current = await getCurrentProfile();
  if (current.status !== "ok") return NextResponse.json({ ok: false, code: "signed_out" }, { status: 401 });
  const body = await request.json().catch(() => null) as { to?: unknown; request?: unknown; accept?: unknown; remove?: unknown } | null;
  const me = current.profile.profileId;
  if (uuid(body?.remove)) {
    const removed = await removeFriend(me, body.remove);
    if (!removed.ok) return NextResponse.json(removed, { status: removed.code === "not_installed" ? 503 : 500 });
    return removed.value ? NextResponse.json({ ok: true, relation: "none" })
      : NextResponse.json({ ok: false, message: "You're friends from a golf trip together, so that friendship stays." }, { status: 400 });
  }
  const result = uuid(body?.to) ? await sendFriendRequest(me, body.to, new URL(request.url).origin)
    : uuid(body?.request) && typeof body.accept === "boolean" ? await respondFriendRequest(me, body.request, body.accept)
    : null;
  if (!result) return NextResponse.json({ ok: false, message: "Bad request." }, { status: 400 });
  // "Accepted" notification to whoever sent the request (an accept, or "Add friend" on someone who'd already asked).
  if (result.ok && uuid(body?.request) && body.accept === true) pushFriendRequestAccepted(me, body.request);
  if (result.ok && uuid(body?.to) && result.value === "friends") pushFriendRequestAcceptedFrom(me, body.to);
  return result.ok ? NextResponse.json({ ok: true, relation: result.value })
    : NextResponse.json(result, { status: result.code === "refused" ? 400 : result.code === "not_installed" ? 503 : 500 });
}
