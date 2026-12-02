import { answerFromBody, isEventKind, isId } from "@/lib/platform/eventInvites";
import { answerEventInvite } from "@/lib/platform/eventInvitesServer";
import { badRequest, reply, signedInProfile, signedOut } from "@/lib/platform/eventInvitesRequest";

/** POST { accept, handicap? }: answer one of my invites. Accept → { eventId } (the trip / tourney / league); decline → null. */
export async function POST(request: Request, { params }: { params: Promise<{ kind: string; id: string }> }) {
  const me = await signedInProfile(request);
  if (!me) return signedOut();
  const { kind, id } = await params;
  const answer = answerFromBody(await request.json().catch(() => null));
  if (!isEventKind(kind) || !isId(id) || !answer) return badRequest();
  return reply(await answerEventInvite(me, kind, id, answer.accept, answer.handicap), (eventId) => ({ eventId: eventId ?? null }));
}
