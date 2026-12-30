import { useCallback, useEffect, useRef, useState } from "react";
import { AppState } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { outboxDefer, outboxDone, outboxFailure, outboxNext, outboxPut, outboxTrouble, type OutboxEntry } from "@/lib/platform/scoreOutbox";
import type { JsonResult } from "./jsonReply.ts";
import { scoreEditConfirmed } from "./scoreConfirmation.ts";
import { scoreOutboxStorage } from "./scoreOutboxStorage.ts";

/** How often scores waiting on this phone are tried again (the trip queue's number). */
const RETRY_MS = 10000;
/** How long a "the server said no" line stays up (it never locks Submit Round for good). */
const REFUSAL_MS = 8000;
/** The line shown while scores wait on this phone, by why they are waiting. */
export const WAITING_WORDS = {
  offline: "Saved on this phone. Sending when you're back online.",
  "signed-out": "Saved on this phone. Sign in again to send your scores.",
  server: "Saved on this phone. The server couldn't save a score just now. Still trying.",
} as const;
const outboxStore = scoreOutboxStorage(AsyncStorage);

/**
 * Scores never get lost (owner 2026-12-30, lib/platform/scoreOutbox.ts): the one sending hook behind Play rounds and
 * Tourneys. Every change is saved on this phone (per account and `storageId`) before it is sent. No signal, a timeout
 * or a server hiccup keeps it on screen and it is sent again by itself (after the next send that works, when the app
 * comes back to the front, every 10 seconds); closing the app keeps it too. Only a real "no" from the server takes a
 * change off, with the server's words.
 *   - `storageId`: what the scores belong to (a round id; a tournament id plus round number).
 *   - `post`: sends one change's body to that event's route.
 *   - `saved(key)`: what the freshly loaded data has for a key, so a change is "confirmed" once a refresh shows it.
 *     `undefined` = this kind of key has nothing to compare with: it is done once the server took it.
 *   - `data`: the loaded data; each new one re-runs the confirm check.
 *   - `onSent`: after a change reaches the server (reload the data, nudge the Live Activity).
 */
export function useScoreOutbox({ storageId, me, post, saved, data, onSent }: {
  storageId: string; me: string | null; post: (body: unknown) => Promise<JsonResult<unknown>>;
  saved: (key: string) => unknown; data: unknown; onSent?: () => void;
}) {
  const [pending, setPending] = useState<Record<string, unknown>>({});
  const [problem, setProblem] = useState<string | null>(null);
  const [inFlight, setInFlight] = useState(0);
  // Something is saved on this phone and couldn't be sent on the last try, and why (null = nothing is stuck).
  const [waiting, setWaiting] = useState<keyof typeof WAITING_WORDS | null>(null);
  const sequence = useRef(0);
  const latestByKey = useRef<Record<string, number>>({});
  const acknowledgedByKey = useRef<Record<string, number>>({});
  const failedByKey = useRef<Record<string, string>>({});
  const outbox = useRef<OutboxEntry[]>([]);
  const pumping = useRef(false);
  const alive = useRef(true);
  // Scores left on this phone are read before anything is sent, so an old saved value can never go out over a new one.
  const loaded = useRef<Promise<void>>(Promise.resolve());
  const refusalTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  // The newest callbacks, so the sender and the timers never hold stale ones.
  const now = useRef({ me, post, saved, onSent, storageId });
  now.current = { me, post, saved, onSent, storageId };
  // Writes go one after another, so a slow write can never land after (and undo) a newer one.
  const writing = useRef<Promise<void>>(Promise.resolve());
  // Always under the round and account showing NOW: a send still in the air from a round this screen has moved on from
  // can never write this round's scores under the old round's record.
  const persist = useCallback(() => {
    const who = now.current.me, where = now.current.storageId, snapshot = outbox.current;
    if (!who) return;
    writing.current = writing.current.then(() => outboxStore.save(who, where, snapshot)).catch(() => {
      if (alive.current) setProblem("Couldn't keep a score on this phone. Stay on this page until it sends.");
    });
  }, []);

  // A refresh that has a pending change confirms it.
  useEffect(() => {
    if (!data) return;
    setPending((all) => {
      let changed = false;
      const next = { ...all };
      for (const [key, value] of Object.entries(all)) {
        const server = now.current.saved(key);
        const taken = latestByKey.current[key] !== undefined && latestByKey.current[key] === acknowledgedByKey.current[key];
        if (server === undefined ? taken : scoreEditConfirmed(latestByKey.current[key], acknowledgedByKey.current[key], value, server)) { delete next[key]; changed = true; }
      }
      return changed ? next : all;
    });
  }, [data]);

  /** Send what is waiting, oldest first, one at a time. Stops at the first change that gets no real answer. */
  const pump = useCallback(async () => {
    if (pumping.current) return;
    pumping.current = true;
    try {
      await loaded.current;
      for (let entry = outboxNext(outbox.current); entry && alive.current; entry = outboxNext(outbox.current)) {
        const { key, seq, body } = entry;
        setInFlight((count) => count + 1);
        const reply = await now.current.post(body).catch(() => ({ ok: false as const, code: null, error: "No connection." }));
        setInFlight((count) => count - 1);
        if (!alive.current) return;
        if (!reply.ok && outboxFailure(reply.code) === "keep") {
          const why = outboxTrouble(reply.code);
          // The server answered but couldn't save this one: it goes to the back, so the scores behind it still send next time.
          if (why === "server") { outbox.current = outboxDefer(outbox.current, key, seq); persist(); }
          setWaiting(why);
          return;
        }
        outbox.current = outboxDone(outbox.current, key, seq);
        persist();
        if (reply.ok) {
          if (latestByKey.current[key] === seq) acknowledgedByKey.current[key] = seq;
          delete failedByKey.current[key];
          now.current.onSent?.();
        } else if (latestByKey.current[key] === seq) {
          // The server said no for good: the change comes off the screen, with its words.
          setPending((all) => { const next = { ...all }; delete next[key]; return next; });
          failedByKey.current[key] = reply.error || "That didn't work. Re-enter it.";
          // Shown for a few seconds, then cleared: a refused score for someone who has left must not keep Submit Round
          // locked (there may be no row left to re-enter it on).
          if (refusalTimer.current) clearTimeout(refusalTimer.current);
          refusalTimer.current = setTimeout(() => { failedByKey.current = {}; if (alive.current) setProblem(null); }, REFUSAL_MS);
        }
        setProblem(Object.values(failedByKey.current)[0] ?? null);
      }
      if (alive.current) setWaiting(null);
    } finally { pumping.current = false; }
  }, [persist]);

  // Opening: scores left on this phone from before (no signal, app closed) show again and are sent.
  useEffect(() => {
    alive.current = true;
    // A different round or account on this same screen starts clean: nothing of the last one is shown or sent here.
    outbox.current = []; latestByKey.current = {}; acknowledgedByKey.current = {}; failedByKey.current = {};
    setPending({}); setProblem(null); setWaiting(null);
    if (!me) return () => { alive.current = false; };
    let cancelled = false;
    loaded.current = outboxStore.load(me, storageId, sequence.current + 1).then((stored) => {
      if (cancelled || !stored.length) return;
      sequence.current += stored.length;
      // Anything entered since the page opened is newer than what was saved.
      const fresh = stored.filter((e) => !outbox.current.some((held) => held.key === e.key));
      for (const e of fresh) latestByKey.current[e.key] = e.seq;
      outbox.current = [...fresh, ...outbox.current];
      setPending((all) => ({ ...Object.fromEntries(fresh.map((e) => [e.key, e.value])), ...all }));
    });
    void loaded.current.then(() => { if (!cancelled && outbox.current.length) void pump(); });
    return () => { cancelled = true; alive.current = false; if (refusalTimer.current) clearTimeout(refusalTimer.current); };
  }, [storageId, me, pump]);

  // Try again by itself: when the app comes back to the front, and every 10 seconds while something is waiting.
  useEffect(() => {
    const listener = AppState.addEventListener("change", (state) => { if (state === "active" && outbox.current.length) void pump(); });
    const timer = setInterval(() => { if (AppState.currentState === "active" && outbox.current.length) void pump(); }, RETRY_MS);
    return () => { listener.remove(); clearInterval(timer); };
  }, [pump]);

  /** Queue one change: shown straight away, saved on the phone, then sent. */
  const send = useCallback(async (key: string, value: unknown, body: object) => {
    const seq = ++sequence.current;
    latestByKey.current[key] = seq;
    // A new score clears an old "the server said no" line.
    failedByKey.current = {};
    setProblem(null);
    outbox.current = outboxPut(outbox.current, { key, value, body, seq });
    persist();
    setPending((all) => ({ ...all, [key]: value }));
    await pump();
  }, [persist, pump]);

  /** Hole numbers (1 to 18) of a row whose score the server doesn't have yet. Keys are "<kind>:<who>:<hole index>". */
  const unsent = useCallback((kind: string, who: string) =>
    Object.keys(pending).flatMap((key) => { const [k, w, hole] = key.split(":"); return k === kind && w === who ? [Number(hole) + 1] : []; }), [pending]);

  return { pending, send, unsent, problem, setProblem, waitingToSend: waiting ? WAITING_WORDS[waiting] : null,
    hasPending: inFlight > 0 || Object.keys(pending).length > 0 };
}
