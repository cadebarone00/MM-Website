import { myEventInvites } from "@/lib/platform/eventInvitesServer";
import { reply, signedInProfile, signedOut } from "@/lib/platform/eventInvitesRequest";

/** GET: my waiting Trip / Tourney / League invites from friends, newest first (the app's Invites page). */
export async function GET(request: Request) {
  const me = await signedInProfile(request);
  if (!me) return signedOut();
  return reply(await myEventInvites(me), (invites) => ({ invites: Array.isArray(invites) ? invites : [] }));
}
