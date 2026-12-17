import "server-only";
import { createHmac } from "node:crypto";
import { createSupabaseServiceRoleClient } from "@/lib/supabase/server";
import { leagueChannel, liveTalkChannel, playRoundChannel, tourneyChannel } from "./liveSignals.ts";

let warned = false;
const warnOnce = (what: unknown) => { if (!warned) { warned = true; console.error("Live signal failed:", what instanceof Error ? what.message : what); } };

/**
 * Sends one "look again" signal (docs/architecture/scaling.md) on a Supabase Realtime channel. Fire-and-forget: never
 * throws, never awaited, so a failed signal can't fail the save that caused it. The payload never carries private data.
 */
export function sendLiveSignal(channelName: string, event: string, payload: object = {}): void {
  void (async () => {
    try {
      const client = createSupabaseServiceRoleClient();
      const channel = client.channel(channelName);
      try {
        const res = await channel.httpSend(event, payload);
        if (!res.success) warnOnce(`${res.status} ${res.error}`);
      } finally {
        await client.removeChannel(channel).catch(() => undefined);
      }
    } catch (error) { warnOnce(error); }
  })();
}

/** Everyone in this Play round (and friends watching it): look again. */
export function notifyPlayRoundChanged(roundId: string): void {
  sendLiveSignal(playRoundChannel(roundId), "round");
}

/**
 * One golfer's own inbox channel. The name is a secret code made from their id on the server (the server hands it to
 * their phone with the inbox), so nobody else can listen and learn when they get messages. Key: LIVE_SIGNAL_SECRET, or
 * the service key when that isn't set (one-way, so the key itself never shows).
 */
export function inboxChannel(profileId: string): string {
  const key = process.env.LIVE_SIGNAL_SECRET || process.env.SUPABASE_SERVICE_ROLE_KEY || "";
  return `inbox:${createHmac("sha256", key).update(`inbox:${profileId}`).digest("hex").slice(0, 32)}`;
}

/** This golfer's Messages and open chats: look again (a message arrived, or a chat they're in changed). */
export function notifyInbox(profileId: string): void {
  sendLiveSignal(inboxChannel(profileId), "dm");
}

/** This golfer's Play page invite cards / round lobby: look again (on their secret channel). */
export function notifyInvites(profileId: string): void {
  sendLiveSignal(inboxChannel(profileId), "invites");
}

/** Everyone looking at this tourney / league: look again. */
export function notifyTourney(id: string): void { sendLiveSignal(tourneyChannel(id), "tourney"); }
export function notifyLeague(id: string): void { sendLiveSignal(leagueChannel(id), "league"); }

/**
 * Wraps an event route's save handler: after any successful reply, `onOk(params)` sends its signal
 * (docs/architecture/scaling.md). A failed reply sends nothing; a failed signal never fails the save.
 */
export function signalsAfter<R extends Request, P, T extends Response | undefined>(onOk: (params: P) => void, handler: (request: R, context: { params: Promise<P> }) => Promise<T>) {
  return async (request: R, context: { params: Promise<P> }): Promise<T> => {
    const response = await handler(request, context);
    if (response?.ok) {
      try { onOk(await context.params); } catch { /* a signal never fails the save */ }
    }
    return response;
  };
}

/** Everyone looking at this golfer's live round reactions + comments: look again. */
export function notifyLiveTalk(profileId: string): void {
  sendLiveSignal(liveTalkChannel(profileId), "talk");
}
