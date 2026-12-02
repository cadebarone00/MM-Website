import { actionFromBody, isProfileId, uptoFromBody } from "@/lib/platform/directMessages";
import { chatAction } from "@/lib/platform/directMessagesServer";
import { badRequest, reply, signedInProfile, signedOut } from "@/lib/platform/eventInvitesRequest";

/** POST { action, upto? }: "read" (I've seen it up to `upto`), "accept" / "delete" (a Message Request, or hide a chat), "block" / "unblock". */
export async function POST(request: Request, { params }: { params: Promise<{ profileId: string }> }) {
  const me = await signedInProfile(request);
  if (!me) return signedOut();
  const { profileId } = await params;
  const body = await request.json().catch(() => null);
  const action = actionFromBody(body);
  if (!isProfileId(profileId) || !action) return badRequest();
  return reply(await chatAction(me, profileId, action, uptoFromBody(body)), () => ({}));
}
