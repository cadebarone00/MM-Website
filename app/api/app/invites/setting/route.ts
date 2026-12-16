import { isId, settingFromBody } from "@/lib/platform/eventInvites";
import { setPlayersCanInvite, tripPlayersCanInvite } from "@/lib/platform/eventInvitesServer";
import { badRequest, reply, signedInProfile, signedOut } from "@/lib/platform/eventInvitesRequest";

/** GET ?kind=trip&id: member-authorized, compact read of the organizer's invite-link permission. */
export async function GET(request: Request) {
  const me = await signedInProfile(request);
  if (!me) return signedOut();
  const search = new URL(request.url).searchParams;
  const kind = search.get("kind"), id = search.get("id");
  if (kind !== "trip" || !isId(id)) return badRequest();
  return reply(await tripPlayersCanInvite(me, id), (on) => ({ on }));
}

/** POST { kind, id, on }: "Players can invite friends" (organizer only). Saves straight away. */
export async function POST(request: Request) {
  const me = await signedInProfile(request);
  if (!me) return signedOut();
  const body = settingFromBody(await request.json().catch(() => null));
  if (!body) return badRequest();
  return reply(await setPlayersCanInvite(me, body.kind, body.id, body.on), () => ({}));
}
