import { isProfileId, messageFromBody } from "@/lib/platform/directMessages";
import { openChat, sendMessage } from "@/lib/platform/directMessagesServer";
import { badRequest, json, reply, signedInProfile, signedOut } from "@/lib/platform/eventInvitesRequest";
import { pushDirectMessage } from "@/lib/notifications/messagePushes";
import { inboxChannel, notifyInbox } from "@/lib/platform/liveSignalServer";
import { blockedWordsProblem } from "@/lib/moderation/wordFilter";
import { postingBanProblem } from "@/lib/moderation/moderationServer";

/** GET ?before=<time>: my chat with that golfer (50 messages, oldest first; `before` loads older ones). */
export async function GET(request: Request, { params }: { params: Promise<{ profileId: string }> }) {
  const me = await signedInProfile(request);
  if (!me) return signedOut();
  const { profileId } = await params;
  const before = new URL(request.url).searchParams.get("before");
  if (!isProfileId(profileId) || (before !== null && Number.isNaN(Date.parse(before)))) return badRequest();
  const result = await openChat(me, profileId, before);
  if (result.ok && !result.value) return json({ ok: false, error: "That golfer isn't here." }, 404);
  // signalChannel: my secret inbox channel; a "dm" there means look again (docs/architecture/scaling.md).
  return reply(result, (thread) => ({ thread, signalChannel: inboxChannel(me) }));
}

/** POST { body }: send a message. A friend gets it in Messages (with a notification); anyone else in Message Requests. */
export async function POST(request: Request, { params }: { params: Promise<{ profileId: string }> }) {
  const me = await signedInProfile(request);
  if (!me) return signedOut();
  const { profileId } = await params;
  const body = messageFromBody(await request.json().catch(() => null));
  if (!isProfileId(profileId)) return badRequest();
  if (!body) return json({ ok: false, error: "Write a message (up to 2,000 characters)." }, 400);
  // The word filter + bans (owner 2026-12-21; Apple Guideline 1.2).
  const stopped = blockedWordsProblem(body) ?? await postingBanProblem(me);
  if (stopped) return json({ ok: false, error: stopped }, 422);
  const result = await sendMessage(me, profileId, body);
  if (result.ok) { pushDirectMessage(me, profileId, body); notifyInbox(profileId); notifyInbox(me); } // their phone + my other screens look again
  return reply(result, (sent) => ({ message: { id: sent.id, fromMe: true, text: body, invite: null, createdAt: sent.createdAt } }), 201);
}
