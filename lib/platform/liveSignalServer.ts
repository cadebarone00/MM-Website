import "server-only";
import { createHmac } from "node:crypto";
import { createSupabaseServiceRoleClient } from "@/lib/supabase/server";
import { liveTalkChannel, playRoundChannel } from "./liveSignals.ts";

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

/** Everyone looking at this golfer's live round reactions + comments: look again. */
export function notifyLiveTalk(profileId: string): void {
  sendLiveSignal(liveTalkChannel(profileId), "talk");
}
