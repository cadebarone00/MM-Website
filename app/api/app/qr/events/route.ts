import { myInvitableEvents } from "@/lib/platform/qrInvitesServer";
import { reply, signedInProfile, signedOut } from "@/lib/platform/eventInvitesRequest";

/** GET: every unfinished round / trip / tourney / league I'm in, with canInvite + why not (the Join card, QR Invites). */
export async function GET(request: Request) {
  const me = await signedInProfile(request);
  if (!me) return signedOut();
  return reply(await myInvitableEvents(me), (events) => ({ events: events ?? [] }));
}
