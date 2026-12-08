import { eventInviteLink, eventName } from "@/lib/platform/qrInvitesServer";
import { qrWebUrl, type EventQrKind } from "@/lib/platform/qrLinks";
import { badRequest, json, reply, signedInProfile, signedOut } from "@/lib/platform/eventInvitesRequest";

const KINDS = new Set<EventQrKind>(["round", "trip", "tourney", "league"]);

/** GET: the link for this event's QR code + its name. Refused (403) when I'm not allowed to invite (QR Invites). */
export async function GET(request: Request, { params }: { params: Promise<{ kind: string; id: string }> }) {
  const me = await signedInProfile(request);
  if (!me) return signedOut();
  const { kind, id } = await params;
  if (!KINDS.has(kind as EventQrKind) || !/^[0-9a-f-]{36}$/i.test(id)) return badRequest();
  const link = await eventInviteLink(me, kind as EventQrKind, id);
  if (!link.ok && link.code === "refused") return json({ ok: false, code: "refused", error: link.message ?? "You can't invite to this." }, 403);
  if (!link.ok) return reply(link, () => ({}));
  return json({ ok: true, url: qrWebUrl(kind as EventQrKind, link.value), name: (await eventName(kind as EventQrKind, id)) ?? "" });
}
