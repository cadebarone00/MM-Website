import { answerFromBody, isEventKind, isId } from "@/lib/platform/eventInvites";
import { answerEventInvite } from "@/lib/platform/eventInvitesServer";
import { badRequest, reply, signedInProfile, signedOut } from "@/lib/platform/eventInvitesRequest";
import { pushEventInviteAccepted } from "@/lib/notifications/acceptPushes";

/** POST { accept, handicap? }: answer one of my invites. Accept → { eventId } (the trip / tourney / league); decline → null. */
export async function POST(request: Request, { params }: { params: Promise<{ kind: string; id: string }> }) {
  const me = await signedInProfile(request);
  if (!me) return signedOut();
  const { kind, id } = await params;
  const answer = answerFromBody(await request.json().catch(() => null));
  if (!isEventKind(kind) || !isId(id) || !answer) return badRequest();
  const result = await answerEventInvite(me, kind, id, answer.accept, answer.handicap);
  if (result.ok && answer.accept) pushEventInviteAccepted(me, kind, id); // "accepted" notification to whoever invited me
  return reply(result, (eventId) => ({ eventId: eventId ?? null }));
}
