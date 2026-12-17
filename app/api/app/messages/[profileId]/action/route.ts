import { actionFromBody, isProfileId, uptoFromBody } from "@/lib/platform/directMessages";
import { chatAction } from "@/lib/platform/directMessagesServer";
import { badRequest, reply, signedInProfile, signedOut } from "@/lib/platform/eventInvitesRequest";
import { notifyInbox } from "@/lib/platform/liveSignalServer";

/** POST { action, upto? }: "read" (I've seen it up to `upto`), "accept" / "delete" (a Message Request, or hide a chat), "block" / "unblock". */
export async function POST(request: Request, { params }: { params: Promise<{ profileId: string }> }) {
  const me = await signedInProfile(request);
  if (!me) return signedOut();
  const { profileId } = await params;
  const body = await request.json().catch(() => null);
  const action = actionFromBody(body);
  if (!isProfileId(profileId) || !action) return badRequest();
  const result = await chatAction(me, profileId, action, uptoFromBody(body));
  // The other golfer's open chat looks again: "Seen", an accepted request, a block. (A read only happens when something
  // new from them shows up, so this can't bounce back and forth.)
  if (result.ok) notifyInbox(profileId);
  return reply(result, () => ({}));
}
