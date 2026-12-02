import { messageCounts } from "@/lib/platform/directMessagesServer";
import { reply, signedInProfile, signedOut } from "@/lib/platform/eventInvitesRequest";

/** GET: { counts: { unread, requests } } for the Profile paper-plane badge. */
export async function GET(request: Request) {
  const me = await signedInProfile(request);
  if (!me) return signedOut();
  return reply(await messageCounts(me), (counts) => ({ counts }));
}
