import { useCallback, useRef, useState } from "react";
import { AppState } from "react-native";
import { useFocusEffect } from "expo-router";
import type { DmAction, DmBox, DmCounts, DmMessage, DmSummary, DmThread } from "@/lib/platform/directMessages";
import { apiJson } from "./api.ts";
import { mergeMessages } from "./messagesUi.ts";

/**
 * Messages (project_specs.md "Feature: Messages", 2026-12-01): loading chats and checking for new messages on a timer
 * (approach 1): every 15 s on the Messages page, every 3 s with a chat open. Checking stops when the screen isn't shown
 * or the app is in the background, like live scoring (useLiveRound.ts).
 */
export const INBOX_POLL_MS = 15000;
export const CHAT_POLL_MS = 3000;

type Load = "loading" | "ready" | "error";

/** Runs `load` now and every `ms` while this screen is focused and the app is open. */
function usePolling(load: () => Promise<void>, ms: number) {
  useFocusEffect(useCallback(() => {
    let timer: ReturnType<typeof setInterval> | null = null;
    const start = () => { if (!timer) { void load(); timer = setInterval(() => void load(), ms); } };
    const stop = () => { if (timer) { clearInterval(timer); timer = null; } };
    start();
    const sub = AppState.addEventListener("change", (next) => next === "active" ? start() : stop());
    return () => { stop(); sub.remove(); };
  }, [load, ms]));
}

export function useInbox(box: DmBox) {
  const [threads, setThreads] = useState<DmSummary[]>([]);
  const [counts, setCounts] = useState<DmCounts>({ unread: 0, requests: 0 });
  const [state, setState] = useState<Load>("loading");
  const [error, setError] = useState<string | null>(null);
  const load = useCallback(async () => {
    const reply = await apiJson<{ threads?: DmSummary[]; counts?: DmCounts }>(`/api/app/messages?box=${box}`);
    if (!reply.ok) { setError(reply.error); setState((s) => s === "loading" ? "error" : s); return; }
    setThreads(Array.isArray(reply.body.threads) ? reply.body.threads : []);
    if (reply.body.counts) setCounts(reply.body.counts);
    setError(null);
    setState("ready");
  }, [box]);
  usePolling(load, INBOX_POLL_MS);
  return { threads, counts, state, error, reload: load };
}

/** My chat with `otherId`: refreshes every 3 s, marks it read when something new from them arrives, keeps older pages. */
export function useChat(otherId: string) {
  const [thread, setThread] = useState<DmThread | null>(null);
  const [state, setState] = useState<Load>("loading");
  const [error, setError] = useState<string | null>(null);
  const lastSeenFromThem = useRef<string | null>(null);

  const load = useCallback(async () => {
    const reply = await apiJson<{ thread?: DmThread }>(`/api/app/messages/${encodeURIComponent(otherId)}`);
    if (!reply.ok || !reply.body.thread) { setError(reply.ok ? "That golfer isn't here." : reply.error); setState((s) => s === "loading" ? "error" : s); return; }
    const latest = reply.body.thread;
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
  usePolling(load, CHAT_POLL_MS);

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
