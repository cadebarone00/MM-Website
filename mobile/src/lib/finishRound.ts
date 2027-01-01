import * as Crypto from "expo-crypto";
import { useEffect, useRef, useState } from "react";
import type { FinishItem } from "@/lib/platform/roundState/finished";
import type { CompState } from "@/lib/platform/tripCompetition";
import { apiRaw } from "~/lib/api.ts";

export { finishButtonLabel, finishHeadline, finishWarning } from "./finishRoundWords.ts";
export type { FinishItem, CompState };

/**
 * Finish Round (owner 2026-12-31): a round, a day and the trip are official when the ORGANIZER finishes them, not when
 * the last card goes in. Finishing locks the round's results and is what Predict pays on. One button, whose label grows
 * with what it finishes (finishRoundWords.ts). The rule itself lives on the server (lib/platform/roundState).
 */
const base = (tripId: string) => `/api/golf-trips/${encodeURIComponent(tripId)}`;

/** Saves this round's entries in Trip Settings' by-round records on the LATEST settings. Null = saved; else what to tell the person. */
export async function saveRoundFlags(tripId: string, slotKey: string, flags: Partial<Record<"roundsFinal" | "endedEarly", boolean>>): Promise<string | null> {
  const path = `${base(tripId)}/setup`;
  const latest = await apiRaw<{ values?: Record<string, unknown>; revision?: number }>(path);
  if (latest.status !== 200 || !latest.body?.values || !Number.isInteger(latest.body.revision)) return latest.status === 0 ? "You're offline. Nothing changed." : "Couldn't save that. Try again.";
  const values = { ...latest.body.values };
  for (const [field, on] of Object.entries(flags)) values[field] = { ...((values[field] as Record<string, boolean> | undefined) ?? {}), [slotKey]: on };
  const reply = await apiRaw<{ ok?: boolean; error?: string }>(path, { method: "PUT", body: { values, revision: latest.body.revision, writeId: Crypto.randomUUID() } });
  if (reply.status === 200 && reply.body?.ok) return null;
  return reply.status === 0 ? "You're offline. Nothing changed." : reply.body?.error || "Couldn't save that. Try again.";
}

/**
 * Finishes a round: marks it official in Trip Settings (and "ended early" when a card is still out, so unfinished
 * matches go to whoever is ahead), then the server closes any card still out, tells everyone, and pays Predict.
 * Safe to press again if the second step didn't land. Null = done; else what to tell the organizer.
 */
export async function finishRound(tripId: string, item: Pick<FinishItem, "roundNumber" | "slotKey" | "waiting">): Promise<string | null> {
  const saved = await saveRoundFlags(tripId, item.slotKey, { roundsFinal: true, ...(item.waiting.length ? { endedEarly: true } : {}) });
  if (saved) return saved;
  const reply = await apiRaw<{ ok?: boolean; error?: string }>(`${base(tripId)}/scoring/round-control`, { method: "POST", body: { roundNumber: item.roundNumber, action: "finish" } });
  if (reply.status >= 200 && reply.status < 300 && reply.body?.ok) return null;
  return reply.status === 0 ? "You're offline. Open the trip and press Finish again." : reply.body?.error || `Couldn't finish Round ${item.roundNumber}. Try again.`;
}

/** Reopens a finished round so the organizer can fix a score; they finish it again afterwards. Null = done. */
export const reopenRound = (tripId: string, slotKey: string) => saveRoundFlags(tripId, slotKey, { roundsFinal: false });

/**
 * The rounds waiting for the organizer's Finish Round. Only asked for by an organizer or co-organizer (`on`). It looks
 * again whenever `stamp` changes (a card went in, a round was finished or reopened) and otherwise at most once a
 * minute while the trip keeps refreshing (`tick`), so a card going in on another round is still noticed.
 */
export function useFinishQueue(tripId: string, on: boolean, stamp: string, tick: unknown): { rounds: FinishItem[]; /** Where the trip competition stands (Start / End Trip Comp); null until read. */ comp: CompState | null; refresh: () => void } {
  const [rounds, setRounds] = useState<FinishItem[]>([]);
  const [comp, setComp] = useState<CompState | null>(null);
  const [again, setAgain] = useState(0);
  const last = useRef({ stamp: "", at: 0, again: -1 });
  useEffect(() => {
    if (!on) { setRounds([]); setComp(null); return; }
    const now = Date.now();
    if (last.current.stamp === stamp && last.current.again === again && now - last.current.at < 60_000) return;
    last.current = { stamp, at: now, again };
    let active = true;
    void apiRaw<{ ok?: boolean; rounds?: FinishItem[]; comp?: CompState | null }>(`${base(tripId)}/scoring/round-control`).then((reply) => {
      if (active && reply.status === 200 && reply.body?.ok && Array.isArray(reply.body.rounds)) { setRounds(reply.body.rounds); setComp(reply.body.comp ?? null); }
    }).catch(() => {});
    return () => { active = false; };
  }, [tripId, on, stamp, tick, again]);
  return { rounds, comp, refresh: () => setAgain((n) => n + 1) };
}

/**
 * Start Trip Comp / End Trip Comp / Reopen (owner 2026-12-31, lib/platform/tripCompetition.ts). The server checks the
 * state and saves it in one go. Null = done; else what to tell the organizer.
 */
export async function tripCompAction(tripId: string, action: "start" | "end" | "reopen"): Promise<string | null> {
  const reply = await apiRaw<{ ok?: boolean; error?: string }>(`${base(tripId)}/competition`, { method: "POST", body: { action } });
  if (reply.status >= 200 && reply.status < 300 && reply.body?.ok) return null;
  return reply.status === 0 ? "You're offline. Nothing changed." : reply.body?.error || "Couldn't save that. Try again.";
}
