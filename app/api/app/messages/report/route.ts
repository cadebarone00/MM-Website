import { reportFromBody } from "@/lib/platform/directMessages";
import { reportMessage } from "@/lib/platform/directMessagesServer";
import { badRequest, reply, signedInProfile, signedOut } from "@/lib/platform/eventInvitesRequest";

/** POST { messageId, reason? }: report a message someone sent me. Admins see it on /admin → Message reports. */
export async function POST(request: Request) {
  const me = await signedInProfile(request);
  if (!me) return signedOut();
  const body = reportFromBody(await request.json().catch(() => null));
  if (!body) return badRequest();
  return reply(await reportMessage(me, body.messageId, body.reason), () => ({}));
}
