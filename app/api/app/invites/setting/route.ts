import { settingFromBody } from "@/lib/platform/eventInvites";
import { setPlayersCanInvite } from "@/lib/platform/eventInvitesServer";
import { badRequest, reply, signedInProfile, signedOut } from "@/lib/platform/eventInvitesRequest";

/** POST { kind, id, on }: "Players can invite friends" (organizer only). Saves straight away. */
export async function POST(request: Request) {
  const me = await signedInProfile(request);
  if (!me) return signedOut();
  const body = settingFromBody(await request.json().catch(() => null));
  if (!body) return badRequest();
  return reply(await setPlayersCanInvite(me, body.kind, body.id, body.on), () => ({}));
}
