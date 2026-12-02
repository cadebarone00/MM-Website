import { blockedList } from "@/lib/platform/directMessagesServer";
import { reply, signedInProfile, signedOut } from "@/lib/platform/eventInvitesRequest";

/** GET: golfers I've blocked (Settings → Blocked golfers). Unblock is POST /api/app/messages/<id>/action { action: "unblock" }. */
export async function GET(request: Request) {
  const me = await signedInProfile(request);
  if (!me) return signedOut();
  return reply(await blockedList(me), (blocked) => ({ blocked }));
}
