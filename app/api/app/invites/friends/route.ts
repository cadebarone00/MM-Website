import { inviteFromBody, isEventKind, isId } from "@/lib/platform/eventInvites";
import { friendInviteList, inviteFriend } from "@/lib/platform/eventInvitesServer";
import { badRequest, json, reply, signedInProfile, signedOut } from "@/lib/platform/eventInvitesRequest";

/** GET ?kind&id: my friends for the Invite friends sheet, each none / invited / joined, and whether I may invite. */
export async function GET(request: Request) {
  const me = await signedInProfile(request);
  if (!me) return signedOut();
  const search = new URL(request.url).searchParams;
  const kind = search.get("kind"), id = search.get("id");
  if (!isEventKind(kind) || !isId(id)) return badRequest();
  const result = await friendInviteList(me, kind, id);
  if (result.ok && !result.value) return json({ ok: false, error: "Not found." }, 404);
  return reply(result, (list) => ({ list }));
}

/** POST { kind, id, friend }: invite (or resend to) that friend: a new chat card + notification. Max 5 per friend in 30 min; replies { retryAt }. */
export async function POST(request: Request) {
  const me = await signedInProfile(request);
  if (!me) return signedOut();
  const body = inviteFromBody(await request.json().catch(() => null));
  if (!body) return badRequest();
  return reply(await inviteFriend(me, body.kind, body.id, body.friend), (sent) => ({ retryAt: sent?.retryAt ?? null }), 201);
}
