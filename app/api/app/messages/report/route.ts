import { reportFromBody } from "@/lib/platform/directMessages";
import { reportMessage } from "@/lib/platform/directMessagesServer";
import { badRequest, reply, signedInProfile, signedOut } from "@/lib/platform/eventInvitesRequest";
import { alertReportedMessage } from "@/lib/moderation/moderationServer";

/** POST { messageId, reason? }: report a message someone sent me. Admins see it on /admin → Message reports. */
export async function POST(request: Request) {
  const me = await signedInProfile(request);
  if (!me) return signedOut();
  const body = reportFromBody(await request.json().catch(() => null));
  if (!body) return badRequest();
  const result = await reportMessage(me, body.messageId, body.reason);
  if (result.ok) await alertReportedMessage(me, body.messageId).catch(() => undefined); // the team hears at once (Apple: 24 hours)
  return reply(result, () => ({}));
}
