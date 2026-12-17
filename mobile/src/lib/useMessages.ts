import { useCallback, useMemo, useRef, useState } from "react";
import { useFocusEffect } from "expo-router";
import type { DmAction, DmBox, DmCounts, DmMessage, DmSummary, DmThread } from "@/lib/platform/directMessages";
import { checkEveryMs } from "@/lib/platform/liveSignals";
import { apiJson } from "./api.ts";
import { useCheckWhileOpen, useLiveSignal } from "./liveSignal.ts";
import { mergeMessages } from "./messagesUi.ts";

/**
 * Messages (project_specs.md "Feature: Messages", 2026-12-01). The server hands the phone its secret inbox channel
 * with the inbox / chat, and says "dm" there when a message arrives or a chat changes (docs/architecture/scaling.md);
 * the screen then looks again. Backup check every minute; every 15 s (Messages page) / 3 s (open chat) only while the
 * signal isn't connected (or an older server sends no channel). Nothing runs when the screen isn't shown or the app is
 * in the background.
 */
export const INBOX_POLL_MS = 15000;
export const CHAT_POLL_MS = 3000;

type Load = "loading" | "ready" | "error";

/** The inbox channel name the server sent, only if it looks like one. */
const INBOX_CHANNEL = /^inbox:[0-9a-f]{32}$/;
export const inboxChannelFrom = (value: unknown): string | null => typeof value === "string" && INBOX_CHANNEL.test(value) ? value : null;

/** Runs `load` now, whenever "dm" arrives on `channel`, and on a timer (slow while the signal works) while shown. */
function useInboxLive(channel: string | null, load: () => Promise<void>, liveMs: number) {
  const signalled = useLiveSignal(useMemo(() => channel ? { channel, event: "dm" as const } : null, [channel]), () => void load());
  useCheckWhileOpen(load, checkEveryMs(signalled, liveMs));
}

export function useInbox(box: DmBox) {
  const [threads, setThreads] = useState<DmSummary[]>([]);
  const [counts, setCounts] = useState<DmCounts>({ unread: 0, requests: 0 });
  const [state, setState] = useState<Load>("loading");
  const [error, setError] = useState<string | null>(null);
  const [channel, setChannel] = useState<string | null>(null);
  const load = useCallback(async () => {
    const reply = await apiJson<{ threads?: DmSummary[]; counts?: DmCounts; signalChannel?: unknown }>(`/api/app/messages?box=${box}`);
    if (!reply.ok) { setError(reply.error); setState((s) => s === "loading" ? "error" : s); return; }
    setThreads(Array.isArray(reply.body.threads) ? reply.body.threads : []);
    if (reply.body.counts) setCounts(reply.body.counts);
    setChannel(inboxChannelFrom(reply.body.signalChannel));
    setError(null);
    setState("ready");
  }, [box]);
  useInboxLive(channel, load, INBOX_POLL_MS);
  return { threads, counts, state, error, reload: load };
}

/** My chat with `otherId`: refreshes on "dm" (every 3 s without a signal), marks it read when something new from them arrives, keeps older pages. */
export function useChat(otherId: string) {
  const [thread, setThread] = useState<DmThread | null>(null);
  const [state, setState] = useState<Load>("loading");
  const [error, setError] = useState<string | null>(null);
  const lastSeenFromThem = useRef<string | null>(null);
  const [channel, setChannel] = useState<string | null>(null);

  const load = useCallback(async () => {
    const reply = await apiJson<{ thread?: DmThread; signalChannel?: unknown }>(`/api/app/messages/${encodeURIComponent(otherId)}`);
    if (!reply.ok || !reply.body.thread) { setError(reply.ok ? "That golfer isn't here." : reply.error); setState((s) => s === "loading" ? "error" : s); return; }
    const latest = reply.body.thread;
    setChannel(inboxChannelFrom(reply.body.signalChannel));
    // Keep everything already shown (older pages, and anything that slid out of the newest-50 window).
    setThread((prev) => ({ ...latest, hasMore: prev ? prev.hasMore && latest.hasMore : latest.hasMore, messages: prev ? mergeMessages(prev.messages, latest.messages) : latest.messages }));
    setError(null);
    setState("ready");
    // Read only up to the newest message from them that's now on screen; remember it only once the server has it.
    const newest = [...latest.messages].reverse().find((m) => !m.fromMe);
    if (newest && newest.id !== lastSeenFromThem.current) {
      const read = await apiJson(`/api/app/messages/${encodeURIComponent(otherId)}/action`, { method: "POST", body: { action: "read", upto: newest.createdAt } });
      if (read.ok) lastSeenFromThem.current = newest.id;
    }
  }, [otherId]);
  useInboxLive(channel, load, CHAT_POLL_MS);

  /** Sends; returns an error message, or null when it went. */
  const send = useCallback(async (text: string): Promise<string | null> => {
    const reply = await apiJson<{ message?: DmMessage }>(`/api/app/messages/${encodeURIComponent(otherId)}`, { method: "POST", body: { body: text } });
    if (!reply.ok) return reply.error || "Couldn't send. Try again.";
    await load();
    return null;
  }, [otherId, load]);

  const loadOlder = useCallback(async () => {
    const first = thread?.messages[0];
    if (!thread?.hasMore || !first) return;
    const reply = await apiJson<{ thread?: DmThread }>(`/api/app/messages/${encodeURIComponent(otherId)}?before=${encodeURIComponent(first.createdAt)}`);
    if (!reply.ok || !reply.body.thread) return;
    const page = reply.body.thread;
    setThread((t) => t && { ...t, hasMore: page.hasMore, messages: mergeMessages(t.messages, page.messages) });
  }, [thread, otherId]);

  /** Accept / Delete / Block / Unblock; returns an error message, or null. */
  const act = useCallback(async (action: Exclude<DmAction, "read">): Promise<string | null> => {
    const reply = await apiJson(`/api/app/messages/${encodeURIComponent(otherId)}/action`, { method: "POST", body: { action } });
    if (!reply.ok) return reply.error || "Couldn't do that. Try again.";
    if (action !== "delete") await load();
    return null;
  }, [otherId, load]);

  return { thread, state, error, send, loadOlder, act, reload: load };
}

/** Profile paper-plane badge: unread chats + waiting requests. Refreshes whenever Profile is shown. */
export function useMessageBadge(): number {
  const [n, setN] = useState(0);
  useFocusEffect(useCallback(() => {
    let live = true;
    apiJson<{ counts?: DmCounts }>("/api/app/messages/counts").then((reply) => {
      if (live && reply.ok && reply.body.counts) setN(reply.body.counts.unread + reply.body.counts.requests);
    });
    return () => { live = false; };
  }, []));
  return n;
}
