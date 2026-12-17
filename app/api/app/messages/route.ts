import { boxFrom } from "@/lib/platform/directMessages";
import { listChats, messageCounts } from "@/lib/platform/directMessagesServer";
import { badRequest, reply, signedInProfile, signedOut } from "@/lib/platform/eventInvitesRequest";
import { inboxChannel } from "@/lib/platform/liveSignalServer";

/**
 * GET ?box=inbox|request: my chats (Messages or Message Requests), newest first, plus the unread / requests counts, and
 * `signalChannel`: my secret inbox channel, so the phone hears "dm" instead of checking on a timer (docs/architecture/scaling.md).
 */
export async function GET(request: Request) {
  const me = await signedInProfile(request);
  if (!me) return signedOut();
  const box = boxFrom(new URL(request.url).searchParams.get("box") ?? "inbox");
  if (!box) return badRequest();
  const [chats, counts] = await Promise.all([listChats(me, box), messageCounts(me)]);
  if (!chats.ok) return reply(chats, () => ({}));
  return reply(counts, (c) => ({ threads: chats.value, counts: c, signalChannel: inboxChannel(me) }));
}
